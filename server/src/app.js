// server/src/app.js
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import morgan from "morgan";
import path from "path"; // serve local uploaded files (static folder)
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";
import studentRoutes from "./routes/studentRoutes.js";
import meetingRoutes from "./routes/meetingRoutes.js";
import iepPlanRoutes from "./routes/iepPlanRoutes.js";
import activityRoutes from "./routes/activityRoutes.js";
import studentActivityRoutes from "./routes/studentActivityRoutes.js";
import iepProgressRoutes from "./routes/iepProgressRoutes.js";
import testMailRoutes from "./routes/testMailRoutes.js";
import { readLang } from "./middleware/langMiddleware.js";
import translateRoutes from "./routes/translateRoutes.js";
import googleRoutes from "./routes/googleRoutes.js";
// Payments routes (slip upload, stripe checkout, etc.)
import paymentRoutes from "./routes/paymentRoutes.js";


// Stripe webhook handler (needs raw body)
import { stripeWebhook } from "./controllers/paymentController.js";

const app = express();

// Stripe webhook MUST use raw body and MUST be BEFORE express.json()
app.post(
  "/api/payments/stripe/webhook",
  express.raw({ type: "application/json" }),
  stripeWebhook
);

// existing test-mail route
app.use("/api/test-mail", testMailRoutes);

app.use(helmet());
app.use(morgan("dev"));
const allowedOrigins = [
  "http://localhost:5173",
  "https://special-education-plan-management.vercel.app",
  "https://special-education-plan-management-7xf048nja-hphewas-projects.vercel.app"
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true
}));

// JSON parser AFTER webhook raw route
app.use(express.json());
app.use(cookieParser());

app.get("/", (req, res) => res.send("API running"));

//app.METHOD(PATH, HANDLER)

// Serve uploaded files publicly (PDFs/slips/etc.)
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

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
// payment routes (NON-webhook endpoints)
app.use("/api/payments", paymentRoutes);
app.use("/api/iep-progress", iepProgressRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;