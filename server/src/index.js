// server/src/index.js
import dotenv from "dotenv";
import path from "path";


// ✅ Hide only node-cron "missed execution" warnings (spam) - does NOT affect reminder logic
const originalStderrWrite = process.stderr.write.bind(process.stderr);
process.stderr.write = (chunk, encoding, cb) => {
  const msg = chunk?.toString?.() || "";

  // node-cron prints these warnings to stderr
  if (msg.includes("[NODE-CRON]") && msg.includes("missed execution")) {
    return true; // ✅ swallow only this warning
  }

  return originalStderrWrite(chunk, encoding, cb);
};


// Load .env FIRST (must happen before importing app/controllers that use env vars)

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

// (keep your debug logs if you want)
console.log("ENV FILE PATH:", path.resolve(process.cwd(), ".env"));
console.log("STRIPE KEY exists?", !!process.env.STRIPE_SECRET_KEY);

// DB + jobs imports are safe here
import { connectDB } from "./config/db.js";
import { startJobs } from "./jobs/index.js";

const PORT = process.env.PORT || 5000;

// Import app AFTER dotenv.config (so paymentController gets STRIPE_SECRET_KEY)
const { default: app } = await import("./app.js");

connectDB().then(() => {

  // Start cron jobs only after DB connection success

  startJobs();
  app.listen(PORT, () => console.log(`Server running on ${PORT} ✅`));
});