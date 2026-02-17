import mongoose from "mongoose";

const resourceSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ["YOUTUBE", "FILE", "LINK"], required: true },
    url: { type: String, required: true },
    filePublicId: { type: String },
    fileType: { type: String },
    thumbnail: { type: String },
  },
  { _id: false }
);

const quizQuestionSchema = new mongoose.Schema(
  {
    q: { type: String, required: true },
    options: {
      type: [String],
      validate: [(arr) => arr.length === 4, "Options must have exactly 4 items"],
      required: true,
    },
    correctIndexes: {
      type: [Number],
      validate: [
        (arr) => arr.every((x) => x >= 0 && x <= 3),
        "Correct indexes must be between 0 and 3",
      ],
      required: true,
    },
  },
  { _id: false }
);

const activitySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },

    type: { type: String, enum: ["RESOURCE", "PRACTICE", "QUIZ", "UPLOAD"], required: true },

    categoryTag: { type: String, default: "" },
    ageRange: { type: String, default: "" },
    grade: { type: String, default: "" },
    language: { type: String, enum: ["EN", "SI", "TA"], default: "EN" },

    createdByTeacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    resources: { type: [resourceSchema], default: [] },

    quiz: {
      questions: { type: [quizQuestionSchema], default: [] },
    },

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model("Activity", activitySchema);
