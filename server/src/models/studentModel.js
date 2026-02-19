import mongoose from "mongoose";

const parentInfoSchema = new mongoose.Schema(
  {
    parentUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    }, // login account

    name: { type: String, required: true },
    phone: { type: String, required: true },
    nic: { type: String, required: true },
    job: { type: String, required: true },
  },
  { _id: false }
);

const emergencyUploadSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    url: { type: String, required: true }, // later you can store cloudinary url
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const studentSchema = new mongoose.Schema(
  {
    studentCode: { type: String, unique: true, required: true }, // e.g. STD-2026-AB12

    fullName: { type: String, required: true, trim: true },

    dob: { type: Date, required: true },

    gender: {
      type: String,
      enum: ["MALE", "FEMALE", "OTHER"],
      required: true,
    },

    studentClass: { type: String, required: true }, // "Grade 3-A"

    assignedTeacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    }, // role TEACHER

    parentInfo: { type: parentInfoSchema, required: true },

    category: { type: String, required: true }, // Autism, ADHD, etc.

    primaryChallenges: { type: String, required: true },

    strengths: { type: String, required: true },

    medicalNotes: { type: String, default: "" },

    emergencyNotes: { type: String, default: "" },

    emergencyUploads: {
      type: [emergencyUploadSchema],
      default: [],
    },
  },
  { timestamps: true }
);

export default mongoose.model("Student", studentSchema);
