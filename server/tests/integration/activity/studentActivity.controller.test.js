import mongoose from "mongoose";
import Activity from "../../../src/models/activityModel.js";
import StudentActivity from "../../../src/models/studentActivityModel.js";
import Student from "../../../src/models/studentModel.js";
import IEPPlan from "../../../src/models/iepPlanModel.js";
import { tickDone, markComplete, submitQuizAttempt } from "../../../src/controllers/studentActivityController.js";
import { buildValidIEP, buildValidStudent } from "../helpers/builders.js";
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

describe("StudentActivity Controller Integration Tests", () => {
  it("should not allow tick-done if upload is required", async () => {
    const parentId = new mongoose.Types.ObjectId();
    const teacherId = new mongoose.Types.ObjectId();
    const studentId = new mongoose.Types.ObjectId();
    const iepId = new mongoose.Types.ObjectId();
    const goalId = new mongoose.Types.ObjectId();

    await Student.create(
      buildValidStudent({
        _id: studentId,
        fullName: "Test Student",
        assignedTeacher: teacherId,
        parentInfo: {
          parentUser: parentId,
          name: "Parent",
          phone: "1234567890",
        },
      })
    );

    await IEPPlan.create(
      buildValidIEP({
        _id: iepId,
        studentId,
        studentName: "Test Student",
        createdByTeacherId: teacherId,
        goalId,
      })
    );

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

  it("should reject quiz submission when answers length does not match questions", async () => {
    const parentId = new mongoose.Types.ObjectId();
    const teacherId = new mongoose.Types.ObjectId();
    const studentId = new mongoose.Types.ObjectId();
    const iepId = new mongoose.Types.ObjectId();
    const goalId = new mongoose.Types.ObjectId();

    await Student.create(
      buildValidStudent({
        _id: studentId,
        assignedTeacher: teacherId,
        parentInfo: { parentUser: parentId },
      })
    );

    await IEPPlan.create(
      buildValidIEP({
        _id: iepId,
        studentId,
        studentName: "Quiz Length Student",
        createdByTeacherId: teacherId,
        goalId,
      })
    );

    const activity = await Activity.create({
      title: "Length Quiz",
      description: "Two questions",
      steps: "Answer",
      type: "QUIZ",
      createdByTeacherId: teacherId,
      quiz: {
        questions: [
          {
            q: "1 + 1",
            options: [{ text: "1" }, { text: "2" }, { text: "3" }, { text: "4" }],
            correctIndexes: [1],
          },
          {
            q: "Sky color",
            options: [{ text: "Blue" }, { text: "Red" }, { text: "Green" }, { text: "Black" }],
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
    });

    const req = {
      params: { id: item._id.toString() },
      body: { answers: [1] },
      user: { _id: parentId, role: "PARENT" },
    };
    const res = mockRes();
    const next = jest.fn();

    await submitQuizAttempt(req, res, next);

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Answers length must match questions length");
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

  it("should reject mark-complete when a different teacher tries to access the assignment", async () => {
    const teacherId = new mongoose.Types.ObjectId();
    const otherTeacherId = new mongoose.Types.ObjectId();
    const studentId = new mongoose.Types.ObjectId();
    const iepId = new mongoose.Types.ObjectId();
    const goalId = new mongoose.Types.ObjectId();

    const activity = await Activity.create({
      title: "Teacher-only completion",
      description: "Simple non-quiz activity",
      steps: "Do task",
      type: "PRACTICE",
      createdByTeacherId: teacherId,
    });

    const item = await StudentActivity.create({
      iepId,
      studentId,
      activityId: activity._id,
      assignedByTeacherId: teacherId,
      goalId,
      dueDate: new Date(),
      activityMode: "SCHOOL",
      status: "ASSIGNED",
    });

    const req = {
      params: { id: item._id.toString() },
      user: { _id: otherTeacherId, role: "TEACHER" },
    };
    const res = mockRes();
    const next = jest.fn();

    await markComplete(req, res, next);

    expect(res.statusCode).toBe(403);
    expect(res.body.message).toBe("Access denied (not your assignment)");
  });

  it("should calculate quiz score correctly", async () => {
    const parentId = new mongoose.Types.ObjectId();
    const teacherId = new mongoose.Types.ObjectId();
    const studentId = new mongoose.Types.ObjectId();
    const iepId = new mongoose.Types.ObjectId();
    const goalId = new mongoose.Types.ObjectId();

    await Student.create(
      buildValidStudent({
        _id: studentId,
        fullName: "Quiz Student",
        assignedTeacher: teacherId,
        parentInfo: {
          parentUser: parentId,
        },
      })
    );

    await IEPPlan.create(
      buildValidIEP({
        _id: iepId,
        studentId,
        studentName: "Quiz Student",
        createdByTeacherId: teacherId,
        goalId,
      })
    );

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

    await Student.create(
      buildValidStudent({
        _id: studentId,
        fullName: "Quiz Student 2",
        assignedTeacher: teacherId,
        parentInfo: {
          parentUser: parentId,
        },
      })
    );

    await IEPPlan.create(
      buildValidIEP({
        _id: iepId,
        studentId,
        studentName: "Quiz Student 2",
        createdByTeacherId: teacherId,
        goalId,
      })
    );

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
