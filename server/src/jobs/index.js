import cron from "node-cron";
import { runMeetingReminderOnce } from "./meetingReminderJob.js";

export const startJobs = () => {
  // Runs every minute (keep this - reminder timing depends on it)
  cron.schedule("* * * * *", async () => {
    try {
      await runMeetingReminderOnce();
    } catch (err) {
      console.error("❌ Reminder job error:", err.message);
    }
  });
};