// server/src/app.js
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import morgan from "morgan";
import path from "path"; // ✅ NEW: to serve local uploaded PDFs (static folder)

import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";
import studentRoutes from "./routes/studentRoutes.js";
import meetingRoutes from "./routes/meetingRoutes.js";

import iepPlanRoutes from "./routes/iepPlanRoutes.js";
import activityRoutes from "./routes/activityRoutes.js";
import studentActivityRoutes from "./routes/studentActivityRoutes.js";
import testMailRoutes from "./routes/testMailRoutes.js";

const app = express();

// ✅ Keep your existing test-mail route (no change)
app.use("/api/test-mail", testMailRoutes);

app.use(helmet());
app.use(morgan("dev"));
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());

// ✅ NEW: Serve uploaded files (PDFs) publicly
// Example URL: http://localhost:5000/uploads/students/<fileName>.pdf
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

app.get("/", (req, res) => res.send("API running ✅"));

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/meetings", meetingRoutes);

app.use("/api/iep-plans", iepPlanRoutes);

app.use("/api/activities", activityRoutes);
app.use("/api/student-activities", studentActivityRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;