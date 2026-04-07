import { jest } from "@jest/globals";
import request from "supertest";
import mongoose from "mongoose";
import Activity from "../../../src/models/activityModel.js";
import StudentActivity from "../../../src/models/studentActivityModel.js";
import Student from "../../../src/models/studentModel.js";
import IEPPlan from "../../../src/models/iepPlanModel.js";
import { buildValidIEP, buildValidStudent } from "../helpers/builders.js";
import { connectTestDB, clearTestDB, closeTestDB } from "../../helpers/testDb.js";

jest.unstable_mockModule("../../../src/middleware/authMiddleware.js", () => ({
  protect: (req, _res, next) => {
    req.user = {
      _id: req.headers["x-test-user-id"],
      role: req.headers["x-test-role"],
    };
    next();
  },
  authorize: (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "You do not have permission to access this page." });
    }
    next();
  },
}));

const { default: app } = await import("../../../src/app.js");

describe("StudentActivity API Integration Tests", () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  it("PATCH /api/student-activities/:id/tick-done returns 400 when upload is required", async () => {
    const parentId = new mongoose.Types.ObjectId();
    const teacherId = new mongoose.Types.ObjectId();
    const studentId = new mongoose.Types.ObjectId();
    const iepId = new mongoose.Types.ObjectId();
    const goalId = new mongoose.Types.ObjectId();

    await Student.create(
      buildValidStudent({
        _id: studentId,
        fullName: "API Test Student",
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
        studentName: "API Test Student",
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

    const res = await request(app)
      .patch(`/api/student-activities/${studentActivity._id.toString()}/tick-done`)
      .set("x-test-user-id", parentId.toString())
      .set("x-test-role", "PARENT");

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/requires uploads/i);
  });

  it("PATCH /api/student-activities/:id/tick-done returns 400 for an invalid student activity id", async () => {
    const res = await request(app)
      .patch("/api/student-activities/not-a-valid-id/tick-done")
      .set("x-test-user-id", new mongoose.Types.ObjectId().toString())
      .set("x-test-role", "PARENT");

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/invalid/i);
  });

  it("PATCH /api/student-activities/:id/mark-complete returns 403 for a parent role", async () => {
    const teacherId = new mongoose.Types.ObjectId();
    const studentId = new mongoose.Types.ObjectId();
    const iepId = new mongoose.Types.ObjectId();
    const goalId = new mongoose.Types.ObjectId();

    const activity = await Activity.create({
      title: "API Role Check",
      description: "Teacher action only",
      steps: "Complete",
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

    const res = await request(app)
      .patch(`/api/student-activities/${item._id.toString()}/mark-complete`)
      .set("x-test-user-id", new mongoose.Types.ObjectId().toString())
      .set("x-test-role", "PARENT");

    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/forbidden|insufficient role/i);
  });
});
