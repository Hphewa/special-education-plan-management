import mongoose from "mongoose";

export const buildValidStudent = (overrides = {}) => {
  const {
    parentInfo: parentInfoOverrides = {},
    profileExtensions: profileExtensionsOverrides = {},
    ...restOverrides
  } = overrides;

  const parentUser =
    parentInfoOverrides.parentUser ||
    restOverrides.parentUser ||
    new mongoose.Types.ObjectId();

  const assignedTeacher =
    restOverrides.assignedTeacher ||
    restOverrides.teacherId ||
    new mongoose.Types.ObjectId();

  return {
    studentCode: `STU-${new mongoose.Types.ObjectId().toString().slice(-6)}`,
    fullName: "Test Student",
    dob: new Date("2015-01-01"),
    gender: "MALE",
    studentClass: "Grade 1",
    assignedTeacher,
    parentInfo: {
      parentUser,
      name: "Parent Name",
      phone: "0712345678",
      email: "parent@example.com",
      nic: "123456789V",
      job: "Teacher",
      address: "123 Main Street",
      ...parentInfoOverrides,
    },
    category: "AUTISM_SPECTRUM_DISORDER_ASD",
    primaryChallenges: "Communication",
    strengths: "Good memory",
    profileExtensions: {
      communicationMode: "VERBAL",
      sensoryTriggers: "Loud noises",
      ...profileExtensionsOverrides,
    },
    ...restOverrides,
  };
};

export const buildValidIEP = (overrides = {}) => {
  const goalId = overrides.goalId || new mongoose.Types.ObjectId();

  return {
    planTitle: "IEP Plan 2026",
    studentId: overrides.studentId || new mongoose.Types.ObjectId(),
    studentName: overrides.studentName || "Test Student",
    academicYear: "2026",
    startDate: new Date("2026-01-01"),
    endDate: new Date("2026-12-31"),
    planStatus: "ACTIVE",
    strengths: ["Good memory"],
    challenges: ["Communication"],
    goals: [
      {
        _id: goalId,
        goalTitle: "Goal 1",
        goalDescription: "Improve target skill",
        goalCategory: "Communication",
        baselineValue: 0,
        targetValue: 10,
        measurementUnit: "Score",
        measurementMethod: "Observation",
        reviewDate: new Date("2026-06-01"),
      },
    ],
    createdByTeacherId: overrides.createdByTeacherId || new mongoose.Types.ObjectId(),
    isActive: true,
    ...overrides,
  };
};