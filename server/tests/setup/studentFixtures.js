import mongoose from "mongoose";

export const buildValidStudentPayload = ({
  _id = new mongoose.Types.ObjectId(),
  fullName = "Test Student",
  assignedTeacher = new mongoose.Types.ObjectId(),
  parentUser = new mongoose.Types.ObjectId(),
  overrides = {},
} = {}) => ({
  _id,
  studentCode: `STD-TEST-${String(_id).slice(-6).toUpperCase()}`,
  fullName,
  dob: new Date("2018-06-15"),
  gender: "FEMALE",
  studentClass: "Grade 3-A",
  assignedTeacher,
  parentInfo: {
    parentUser,
    name: "Test Parent",
    phone: "0771234567",
    email: `parent.${String(_id).slice(-6)}@example.com`,
    nic: `991234567V-${String(_id).slice(-4)}`,
    job: "Teacher",
    address: "123 Test Street",
  },
  category: "SPECIFIC_LEARNING_DISABILITIES",
  primaryChallenges: "Reading comprehension and written expression",
  strengths: "Responds well to visual supports and repetition",
  profileExtensions: {
    readingLevel: "Emerging reader",
  },
  ...overrides,
});
