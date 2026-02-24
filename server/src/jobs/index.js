import cron from "node-cron";
import { runMeetingReminderOnce } from "./meetingReminderJob.js";

// ✅ prevents printing the same error every minute
let loggedErrorOnce = false;

// ✅ prevents job overlap (if one run is still running, skip next tick)
let running = false;

export const startJobs = () => {
  cron.schedule("* * * * *", async () => {
    if (running) return; // ✅ skip if previous still running
    running = true;

    try {
      await runMeetingReminderOnce();
      loggedErrorOnce = false;
    } catch (err) {
      if (!loggedErrorOnce) {
        console.error("❌ Reminder job error:", err.message);
        loggedErrorOnce = true;
      }
    } finally {
      running = false;
    }
  });
};