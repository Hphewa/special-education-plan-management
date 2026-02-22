import cron from "node-cron";
import { runMeetingReminderOnce } from "./meetingReminderJob.js";

// ✅ prevents printing the same error every minute
let loggedErrorOnce = false;

export const startJobs = () => {
  // Runs every minute (keep this - reminder timing depends on it)
  cron.schedule("* * * * *", async () => {
    try {
      await runMeetingReminderOnce();

      // ✅ if it succeeds, allow future errors to log again
      loggedErrorOnce = false;
    } catch (err) {
      // ✅ log only once until it becomes successful again
      if (!loggedErrorOnce) {
        console.error("❌ Reminder job error:", err.message);
        loggedErrorOnce = true;
      }
    }
  });
};