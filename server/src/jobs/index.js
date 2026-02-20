import cron from "node-cron";
import { runMeetingReminderOnce } from "./meetingReminderJob.js";

export const startJobs = () => {
  console.log("✅ startJobs() called - cron started"); // ✅ NEW log

  // Runs every minute
  cron.schedule("* * * * *", async () => {
    console.log("⏰ cron tick:", new Date().toISOString()); // ✅ NEW log
    try {
      await runMeetingReminderOnce();
    } catch (err) {
      console.error("❌ Reminder job error:", err.message);
    }
  });
};