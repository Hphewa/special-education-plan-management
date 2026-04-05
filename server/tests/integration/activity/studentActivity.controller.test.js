import mongoose from "mongoose";
import Activity from "../../../src/models/activityModel.js";
import StudentActivity from "../../../src/models/studentActivityModel.js";
import Student from "../../../src/models/studentModel.js";
import IEPPlan from "../../../src/models/iepPlanModel.js";
import { tickDone, markComplete, submitQuizAttempt } from "../../../src/controllers/studentActivityController.js";
import { jest } from "@jest/globals";

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe("StudentActivity Controller Unit Tests", () => {
  it("should not allow tick-done if upload is required", async () => {
    const parentId = new mongoose.Types.ObjectId();
    const teacherId = new mongoose.Types.ObjectId();
    const studentId = new mongoose.Types.ObjectId();
    const iepId = new mongoose.Types.ObjectId();
    const goalId = new mongoose.Types.ObjectId();

    await Student.create({
      _id: studentId,
      fullName: "Test Student",
      studentCode: "STU001",
      dob: new Date("2015-01-01"),
      gender: "MALE",
      studentClass: "Grade 1",
      assignedTeacher: teacherId,
      category: "AUTISM",
      strengths: "Good memory",
      primaryChallenges: "Communication",
      parentInfo: {
        name: "Parent",
        phone: "1234567890",
      },
    });

    await IEPPlan.create({
      _id: iepId,
      studentId,
      createdByTeacherId: teacherId,
      isActive: true,
      planStatus: "ACTIVE",
      goals: [{ _id: goalId, title: "Goal 1" }],
      startDate: new Date("2026-01-01"),
      endDate: new Date("2026-12-31"),
    });

    const activity = await Activity.create({
      title: "Drawing Homework",
      description: "Draw and upload",
      steps: "Draw a flower",
      type: "DRAWING",
      createdByTeacherId: teacherId,
      requirements: [
        {
          label: "Upload drawing",
          mustDo: true,
          needsUpload: true,
          uploadTypes: ["IMAGE"],
        },
      ],
    });

    const studentActivity = await StudentActivity.create({
      iepId,
      studentId,
      activityId: activity._id,
      assignedByTeacherId: teacherId,
      goalId,
      dueDate: new Date("2026-06-10"),
      activityMode: "HOMEWORK",
      status: "ASSIGNED",
      progressApplied: true,
    });

    const req = {
      params: { id: studentActivity._id.toString() },
      user: { _id: parentId, role: "PARENT" },
    };
    const res = mockRes();
    const next = jest.fn();

    await tickDone(req, res, next);

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/requires uploads/i);
  });

  it("should change status to COMPLETED after teacher marks complete", async () => {
    const teacherId = new mongoose.Types.ObjectId();
    const studentId = new mongoose.Types.ObjectId();
    const iepId = new mongoose.Types.ObjectId();
    const goalId = new mongoose.Types.ObjectId();

    const activity = await Activity.create({
      title: "Upload Audio",
      description: "Record and upload",
      steps: "Record reading",
      type: "SPEAKING",
      createdByTeacherId: teacherId,
      requirements: [
        {
          label: "Upload recording",
          mustDo: true,
          needsUpload: true,
          uploadTypes: ["AUDIO"],
        },
      ],
    });

    const item = await StudentActivity.create({
      iepId,
      studentId,
      activityId: activity._id,
      assignedByTeacherId: teacherId,
      goalId,
      dueDate: new Date(),
      activityMode: "HOMEWORK",
      status: "SUBMITTED",
      progressApplied: true,
      submissions: [
        {
          fileUrl: "https://example.com/audio.mp3",
          filePublicId: "abc123",
          fileType: "audio/mpeg",
          requirementLabel: "Upload recording",
          note: "done",
          submittedAt: new Date(),
        },
      ],
    });

    const req = {
      params: { id: item._id.toString() },
      user: { _id: teacherId, role: "TEACHER" },
    };
    const res = mockRes();
    const next = jest.fn();

    await markComplete(req, res, next);

    const updated = await StudentActivity.findById(item._id);
    expect(updated.status).toBe("COMPLETED");
  });

  it("should calculate quiz score correctly", async () => {
    const parentId = new mongoose.Types.ObjectId();
    const teacherId = new mongoose.Types.ObjectId();
    const studentId = new mongoose.Types.ObjectId();
    const iepId = new mongoose.Types.ObjectId();
    const goalId = new mongoose.Types.ObjectId();

    await Student.create({
      _id: studentId,
      parentId,
      fullName: "Quiz Student",
    });

    await IEPPlan.create({
      _id: iepId,
      studentId,
      createdByTeacherId: teacherId,
      isActive: true,
      planStatus: "ACTIVE",
      goals: [{ _id: goalId, title: "Goal 1" }],
      startDate: new Date("2026-01-01"),
      endDate: new Date("2026-12-31"),
    });

    const activity = await Activity.create({
      title: "Quiz Activity",
      description: "Simple quiz",
      steps: "Answer questions",
      type: "QUIZ",
      createdByTeacherId: teacherId,
      quiz: {
        questions: [
          {
            q: "2 + 2",
            options: [
              { text: "3" },
              { text: "4" },
              { text: "5" },
              { text: "6" },
            ],
            correctIndexes: [1],
          },
          {
            q: "Sky color",
            options: [
              { text: "Blue" },
              { text: "Red" },
              { text: "Green" },
              { text: "Black" },
            ],
            correctIndexes: [0],
          },
          {
            q: "Dog is a",
            options: [
              { text: "Bird" },
              { text: "Fish" },
              { text: "Animal" },
              { text: "Tree" },
            ],
            correctIndexes: [2],
          },
        ],
      },
    });

    const item = await StudentActivity.create({
      iepId,
      studentId,
      activityId: activity._id,
      assignedByTeacherId: teacherId,
      goalId,
      dueDate: new Date(),
      activityMode: "HOMEWORK",
      status: "ASSIGNED",
      progressApplied: true,
    });

    const req = {
      params: { id: item._id.toString() },
      body: { answers: [1, 0, 2] },
      user: { _id: parentId, role: "PARENT" },
    };
    const res = mockRes();
    const next = jest.fn();

    await submitQuizAttempt(req, res, next);

    const updated = await StudentActivity.findById(item._id);
    expect(updated.quizAttempt.score).toBe(3);
  });

  it("should auto mark COMPLETED after quiz submission", async () => {
    const parentId = new mongoose.Types.ObjectId();
    const teacherId = new mongoose.Types.ObjectId();
    const studentId = new mongoose.Types.ObjectId();
    const iepId = new mongoose.Types.ObjectId();
    const goalId = new mongoose.Types.ObjectId();

    await Student.create({
      _id: studentId,
      parentId,
      fullName: "Quiz Student 2",
    });

    await IEPPlan.create({
      _id: iepId,
      studentId,
      createdByTeacherId: teacherId,
      isActive: true,
      planStatus: "ACTIVE",
      goals: [{ _id: goalId, title: "Goal 1" }],
      startDate: new Date("2026-01-01"),
      endDate: new Date("2026-12-31"),
    });

    const activity = await Activity.create({
      title: "Quiz Auto Complete",
      description: "Quiz test",
      steps: "Answer",
      type: "QUIZ",
      createdByTeacherId: teacherId,
      quiz: {
        questions: [
          {
            q: "1 + 1",
            options: [
              { text: "1" },
              { text: "2" },
              { text: "3" },
              { text: "4" },
            ],
            correctIndexes: [1],
          },
          {
            q: "Sun rises from",
            options: [
              { text: "West" },
              { text: "North" },
              { text: "East" },
              { text: "South" },
            ],
            correctIndexes: [2],
          },
          {
            q: "Water is",
            options: [
              { text: "Wet" },
              { text: "Dry" },
              { text: "Solid" },
              { text: "Fire" },
            ],
            correctIndexes: [0],
          },
        ],
      },
    });

    const item = await StudentActivity.create({
      iepId,
      studentId,
      activityId: activity._id,
      assignedByTeacherId: teacherId,
      goalId,
      dueDate: new Date(),
      activityMode: "HOMEWORK",
      status: "ASSIGNED",
      progressApplied: true,
    });

    const req = {
      params: { id: item._id.toString() },
      body: { answers: [1, 2, 0] },
      user: { _id: parentId, role: "PARENT" },
    };
    const res = mockRes();
    const next = jest.fn();

    await submitQuizAttempt(req, res, next);

    const updated = await StudentActivity.findById(item._id);
    expect(updated.status).toBe("COMPLETED");
  });
});