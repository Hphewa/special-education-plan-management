import mongoose from "mongoose";

const priorityAreaSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      enum: ["Academic", "Behavioral", "Social", "Emotional", "Motor Skills"],
      required: true,
    },
    description: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const goalSchema = new mongoose.Schema(
  {
    goalTitle: { type: String, required: true, trim: true },
    goalDescription: { type: String, default: "" },

    goalCategory: {
      type: String,
      enum: ["Reading", "Math", "Behavior", "Communication", "Other"],
      required: true,
    },

    baselineValue: { type: Number, required: true, min: 0 },
    targetValue: { type: Number, required: true, min: 0 },

    measurementUnit: {
      type: String,
      enum: ["Words per minute", "Minutes", "Percentage", "Score"],
      required: true,
    },

    measurementMethod: {
      type: String,
      enum: ["Observation", "Weekly assessment", "Quiz results"],
      required: true,
    },

    reviewDate: { type: Date, required: true },

    // ✅ AUTO fields (system)
    currentValue: { type: Number, default: 0 },
    progressPercent: { type: Number, default: 0, min: 0, max: 100 },
    goalStatus: {
      type: String,
      enum: ["Not Started", "In Progress", "Achieved"],
      default: "Not Started",
    },
  },
  { timestamps: true }
);

const homeSupportSchema = new mongoose.Schema(
  {
    // ✅ Teacher inputs
    homeSupportInstruction: { type: String, required: true, trim: true },
    homeworkType: {
      type: String,
      enum: ["Reading", "Writing", "Behavior Practice", "Therapy Practice"],
      required: true,
    },
    dueDate: { type: Date, required: true },

    // ✅ Parent inputs (later)
    parentCompletion: { type: Boolean, default: false },
    parentComment: { type: String, default: "", trim: true },
    fileUrl: { type: String, default: "" },
    fileType: { type: String, enum: ["Image", "PDF", "None"], default: "None" },
  },
  { timestamps: true }
);

const iepPlanSchema = new mongoose.Schema(
  {
    // Overview
    planTitle: { type: String, required: true, trim: true },

    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    studentName: { type: String, required: true, trim: true }, // snapshot for UI

    academicYear: { type: String, required: true, trim: true },

    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },

    planStatus: { type: String, enum: ["DRAFT", "ACTIVE", "CLOSED"], default: "DRAFT" },

    // Strengths / Needs / Priority Areas
    strengths: { type: [String], default: [] },
    challenges: { type: [String], default: [] },
    priorityAreas: { type: [priorityAreaSchema], default: [] },

    // Goals
    goals: { type: [goalSchema], default: [] },

    // Parent Home Support
    parentHomeSupport: { type: [homeSupportSchema], default: [] },

    createdByTeacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    // optional soft-delete
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model("IEPPlan", iepPlanSchema);
