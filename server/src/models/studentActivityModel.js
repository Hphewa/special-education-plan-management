import mongoose from "mongoose";

const studentActivitySchema = new mongoose.Schema(
  {
    iepId: { type: mongoose.Schema.Types.ObjectId, ref: "IEPPlan", required: true },

    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    activityId: { type: mongoose.Schema.Types.ObjectId, ref: "Activity", required: true },
    assignedByTeacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

     // NEW: link activity to one goal in IEPPlan.goals[]
    goalId: { type: mongoose.Schema.Types.ObjectId, required: true },

    // NEW: prevent double counting
    progressApplied: { type: Boolean, default: false },


    dueDate: { type: Date, required: true },

    status: {
      type: String,
      enum: ["ASSIGNED", "IN_PROGRESS", "SUBMITTED", "COMPLETED", "OVERDUE"],
      default: "ASSIGNED",
    },

    // Practice
    homeSupportTicked: { type: Boolean, default: false },

    // Upload
    submission: {
      fileUrl: String,
      filePublicId: String,
      note: String,
      submittedAt: Date,
    },

    // Quiz
    quizAttempt: {
      answers: { type: [Number], default: [] },
      score: { type: Number, default: 0 },
      attemptedAt: Date,
    },

    // Teacher review
    teacherFeedback: {
      comment: String,
      markedAt: Date,
    },
  },
  { timestamps: true }
);

export default mongoose.model("StudentActivity", studentActivitySchema);
