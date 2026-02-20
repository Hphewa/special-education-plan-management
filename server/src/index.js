import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

console.log("ENV FILE PATH:", path.resolve(process.cwd(), ".env"));
console.log("API KEY =", process.env.CLOUDINARY_API_KEY);
console.log(
  "ALL ENV KEYS contain CLOUD?",
  Object.keys(process.env).filter((k) => k.includes("CLOUD"))
);

import app from "./app.js";
import { connectDB } from "./config/db.js";

// ✅ FIX: import jobs starter from the correct folder
// Reason: jobs folder is inside src -> ./jobs/index.js
import { startJobs } from "./jobs/index.js";

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  // ✅ Start cron jobs only after DB connection success
  // Reason: reminder job reads meetings/users from MongoDB, so DB must be connected first.
  startJobs();

  app.listen(PORT, () => console.log(`Server running on ${PORT} ✅`));
});