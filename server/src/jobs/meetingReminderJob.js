import mongoose from "mongoose"; // NEW: to check DB connection state
import Meeting from "../models/meetingModel.js";
import User from "../models/userModel.js";
import { sendMeetingEmail as sendEmail } from "../utils/mailer.js";

const minutes = (n) => n * 60 * 1000;
const hours = (n) => n * 60 * 60 * 1000;

const getOffsetMs = (reminderOption) => {
  const testMode = String(process.env.REMINDER_TEST_MODE || "false") === "true";

  //  test mode: fast testing
  if (testMode) {
    if (reminderOption === "BEFORE_1H") return minutes(1);
    if (reminderOption === "BEFORE_24H") return minutes(2);
  }

  //  real logic
  if (reminderOption === "BEFORE_1H") return hours(1);
  if (reminderOption === "BEFORE_24H") return hours(24);

  return null;
};

export const runMeetingReminderOnce = async () => {
  //  skip silently if MongoDB not connected
  if (mongoose.connection.readyState !== 1) return;

  const now = new Date();

  //  Find meetings that still need reminders (UPCOMING by time)
  const meetings = await Meeting.find({
    reminderOption: { $in: ["BEFORE_1H", "BEFORE_24H"] },
    reminderSent: false,
    startAt: { $gt: now },
    endAt: { $gt: now },
  }).lean();

  for (const m of meetings) {
    const offsetMs = getOffsetMs(m.reminderOption);
    if (!offsetMs) continue;

    const reminderTime = new Date(new Date(m.startAt).getTime() - offsetMs);

    //  1-minute window so cron can catch it
    const windowStart = reminderTime;
    const windowEnd = new Date(reminderTime.getTime() + minutes(1));

    if (!(now >= windowStart && now < windowEnd)) continue;

    //  ATOMIC LOCK (prevents duplicates)
    // Only one process/run will succeed; others will skip
    const lock = await Meeting.updateOne(
      { _id: m._id, reminderSent: false },
      { $set: { reminderSent: true, reminderSentAt: new Date() } }
    );

    if (lock.modifiedCount !== 1) {
      // someone else already sent it
      continue;
    }

    // Load parent emails
    const parents = await User.find({ _id: { $in: m.parentUsers } })
      .select("email fullName")
      .lean();

    const toEmails = parents.map((p) => p.email).filter(Boolean);

    if (toEmails.length === 0) {
      console.log("⚠️ No parent emails found for meeting:", m._id);

      //  revert lock because no recipients
      await Meeting.updateOne(
        { _id: m._id },
        { $set: { reminderSent: false, reminderSentAt: null } }
      );
      continue;
    }

    const when = new Date(m.startAt).toLocaleString();

    try {
      await sendEmail({
        to: toEmails,
        subject: `Reminder: ${m.title}`,
        html: `
          <h3>Meeting Reminder</h3>
          <p><b>Title:</b> ${m.title}</p>
          <p><b>Time:</b> ${when}</p>
          <p><b>Platform:</b> ${m.platform}</p>
          <p><b>Link:</b> ${m.meetingLink || "N/A"}</p>
          <p>Thank you.</p>
        `,
      });

      console.log(" Reminder email sent for meeting:", m._id);
    } catch (e) {
      console.error("❌ Email send failed:", e.message);

      //  revert lock so it can retry next minute
      await Meeting.updateOne(
        { _id: m._id },
        { $set: { reminderSent: false, reminderSentAt: null } }
      );
    }
  }
};