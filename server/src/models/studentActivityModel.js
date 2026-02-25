// src/models/studentActivityModel.js
import mongoose from "mongoose";

const submissionItemSchema = new mongoose.Schema(
  {
    fileUrl: { type: String, default: "" },
    filePublicId: { type: String, default: "" },
    fileType: { type: String, default: "" }, // mime type
    requirementLabel: { type: String, default: "" }, // which requirement this belongs to
    note: { type: String, default: "" },
    submittedAt: { type: Date, default: null },
  },
  { _id: false }
);

const studentActivitySchema = new mongoose.Schema(
  {
    iepId: { type: mongoose.Schema.Types.ObjectId, ref: "IEPPlan", required: true },

    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    activityId: { type: mongoose.Schema.Types.ObjectId, ref: "Activity", required: true },
    assignedByTeacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    goalId: { type: mongoose.Schema.Types.ObjectId, required: true },

    progressApplied: { type: Boolean, default: false },

    dueDate: { type: Date, required: true },

    activityMode: {
      type: String,
      enum: ["SCHOOL", "HOMEWORK"],
      default: "HOMEWORK",
    },

    status: {
      type: String,
      enum: ["ASSIGNED", "IN_PROGRESS", "SUBMITTED", "COMPLETED", "OVERDUE"],
      default: "ASSIGNED",
    },

    // Tick done (for homework)
    homeSupportTicked: { type: Boolean, default: false },

    // ✅ NEW (Option B): multiple submissions
    submissions: { type: [submissionItemSchema], default: [] },

    // ✅ LEGACY: keep old single submission so old data won't break
    submission: {
      fileUrl: { type: String, default: "" },
      filePublicId: { type: String, default: "" },
      fileType: { type: String, default: "" },
      requirementLabel: { type: String, default: "" },
      note: { type: String, default: "" },
      submittedAt: { type: Date, default: null },
    },

    // Quiz
    quizAttempt: {
      answers: { type: [Number], default: [] },
      score: { type: Number, default: 0 },
      attemptedAt: Date,
    },

    teacherFeedback: {
      comment: String,
      markedAt: Date,
    },
  },
  { timestamps: true }
);

export default mongoose.model("StudentActivity", studentActivitySchema);