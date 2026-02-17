import mongoose from "mongoose";

const iepPlanSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    title: { type: String, default: "Mock IEP Plan" },
    status: { type: String, enum: ["DRAFT", "ACTIVE", "CLOSED"], default: "DRAFT" },
  },
  { timestamps: true }
);

export default mongoose.model("IEPPlan", iepPlanSchema);
