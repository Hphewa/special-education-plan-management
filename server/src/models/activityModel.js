import mongoose from "mongoose";

/**
 * Resource schema: for teacher-added materials
 * - YOUTUBE: url + thumbnail (required)
 * - FILE: url + filePublicId + fileType
 * - LINK: url (+ optional thumbnail)
 */
// activityModel.js (ONLY change resourceSchema)
const resourceSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ["YOUTUBE", "FILE", "LINK"], required: true },
    url: { type: String, required: true, trim: true },
    filePublicId: { type: String, default: "" },
    fileType: { type: String, default: "" },
    thumbnail: { type: String, default: "" },
  },
  { _id: true } // ✅ IMPORTANT: allow resource _id
);
/**
 * What parent/teacher needs to do for this activity.
 * Example:
 *  - "Child should read the paragraph aloud"
 *  - "Upload child's drawing as a photo"
 *  - "Upload audio recording"
 */
const requirementSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true }, // What to do
    mustDo: { type: Boolean, default: true }, // tick-style requirement

    // If upload is required for this requirement
    needsUpload: { type: Boolean, default: false },

    // If needsUpload = true, what file types are allowed
    uploadTypes: {
      type: [String],
      enum: ["IMAGE", "AUDIO", "VIDEO", "DOC"],
      default: [],
    },

    // Extra instructions for upload
    uploadHint: { type: String, default: "", trim: true },
  },
  { _id: false }
);

/**
 * Media schema for quiz question/options
 * (Optional) image/video/audio to support special students
 */
const mediaSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ["IMAGE", "AUDIO", "VIDEO", "FILE", "YOUTUBE", "LINK"], required: true },
    url: { type: String, required: true, trim: true },
    thumbnail: { type: String, default: "" }, // useful for youtube/link previews
  },
  { _id: false }
);

// for options in quiz questions, we want text + optional media (e.g. image for visual learners)
const quizOptionSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, trim: true },
    media: { type: [mediaSchema], default: [] }, // optional media for option
  },
  { _id: false }
);

// For quiz questions, we want the question text + optional media, 4 options (text + optional media), and correct answer indexes (1 or more correct)
const quizQuestionSchema = new mongoose.Schema(
  {
    q: { type: String, required: true, trim: true },
    media: { type: [mediaSchema], default: [] }, // optional media for question

    options: {
      type: [quizOptionSchema],
      validate: [(arr) => arr.length === 4, "Options must have exactly 4 items"],
      required: true,
    },

    correctIndexes: {
      type: [Number],
      validate: [
        (arr) => Array.isArray(arr) && arr.length >= 1 && arr.every((x) => x >= 0 && x <= 3),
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
    description: { type: String, required: true, trim: true },
    steps: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ["READING", "LISTENING", "DRAWING", "SPEAKING", "QUIZ", "PRACTICE", "OTHER"],
      required: true,
    },

    categoryTag: { type: String, default: "", trim: true },

    createdByTeacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    resources: { type: [resourceSchema], default: [] },

    // ✅ NEW: requirements for parent/teacher actions (ticks + upload)
    requirements: { type: [requirementSchema], default: [] },

    // ✅ Quiz only needed if type === QUIZ (we will validate in controller)
    quiz: {
      questions: { type: [quizQuestionSchema], default: [] },
    },

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model("Activity", activitySchema);