import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import morgan from "morgan";

import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";
import studentRoutes from "./routes/studentRoutes.js";
import meetingRoutes from "./routes/meetingRoutes.js";


import iepPlanRoutes from "./routes/iepPlanRoutes.js";
import activityRoutes from "./routes/activityRoutes.js";
import studentActivityRoutes from "./routes/studentActivityRoutes.js";
import testMailRoutes from "./routes/testMailRoutes.js";
import { readLang } from "./middleware/langMiddleware.js";
import translateRoutes from "./routes/translateRoutes.js";
import googleRoutes from "./routes/googleRoutes.js";



const app = express();
app.use("/api/test-mail", testMailRoutes);

app.use(helmet());
app.use(morgan("dev"));
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.get("/", (reqcd, res) => res.send("API running ✅"));

//app.METHOD(PATH, HANDLER)

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/meetings", meetingRoutes);


app.use("/api/iep-plans", iepPlanRoutes);


app.use(readLang);

app.use("/api/activities", activityRoutes);
app.use("/api/student-activities", studentActivityRoutes);
app.use("/api/translate", translateRoutes);
app.use("/api/google", googleRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
