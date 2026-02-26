// src/models/studentActivityModel.js
import mongoose from "mongoose";

const submissionItemSchema = new mongoose.Schema(
  {
    fileUrl: { type: String, default: "" },
    filePublicId: { type: String, default: "" },
    fileType: { type: String, default: "" },
    requirementLabel: { type: String, default: "" },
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

    // ✅ NEW: soft unassign (teacher can remove assignment without deleting DB record)
    isActive: { type: Boolean, default: true },
    isLate: { type: Boolean, default: false },
    unassignedAt: { type: Date, default: null },
    unassignedByTeacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },

    // Tick done (for homework)
    homeSupportTicked: { type: Boolean, default: false },

    submissions: { type: [submissionItemSchema], default: [] },

    submission: {
      fileUrl: { type: String, default: "" },
      filePublicId: { type: String, default: "" },
      fileType: { type: String, default: "" },
      requirementLabel: { type: String, default: "" },
      note: { type: String, default: "" },
      submittedAt: { type: Date, default: null },
    },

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