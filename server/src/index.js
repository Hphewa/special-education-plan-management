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

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

console.log("ENV FILE PATH:", path.resolve(process.cwd(), ".env"));
console.log("API KEY =", process.env.CLOUDINARY_API_KEY);
console.log(
  "ALL ENV KEYS contain CLOUD?",
  Object.keys(process.env).filter((k) => k.includes("CLOUD"))
);

import app from "./app.js";
import { connectDB } from "./config/db.js";
import { startJobs } from "./jobs/index.js";

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  startJobs();
  app.listen(PORT, () => console.log(`Server running on ${PORT} ✅`));
});