import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

console.log("ENV FILE PATH:", path.resolve(process.cwd(), ".env"));
console.log("API KEY =", process.env.CLOUDINARY_API_KEY);
console.log("ALL ENV KEYS contain CLOUD?", Object.keys(process.env).filter(k => k.includes("CLOUD")));


import app from "./app.js";
import { connectDB } from "./config/db.js";

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on ${PORT} ✅`));
});
