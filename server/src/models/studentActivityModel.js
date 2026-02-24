import mongoose from "mongoose";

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

    // ✅ Upload submission (single file) - now linked with requirements
    submission: {
      fileUrl: { type: String, default: "" },
      filePublicId: { type: String, default: "" },
      fileType: { type: String, default: "" }, // image/png, audio/mpeg, video/mp4, application/pdf
      requirementLabel: { type: String, default: "" }, // optional (which requirement this file is for)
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