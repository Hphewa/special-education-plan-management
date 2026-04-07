import { jest } from "@jest/globals";
import request from "supertest";
import mongoose from "mongoose";
import IEPPlan from "../../../src/models/iepPlanModel.js";
import Student from "../../../src/models/studentModel.js";
import { buildValidStudentPayload } from "../../setup/studentFixtures.js";
import { connectTestDB, clearTestDB, closeTestDB } from "../../helpers/testDb.js";

jest.unstable_mockModule("../../../src/middleware/authMiddleware.js", () => ({
  protect: (req, _res, next) => {
    const idHeader = req.headers["x-test-user-id"];
    req.user = {
      _id: idHeader ? new mongoose.Types.ObjectId(idHeader) : new mongoose.Types.ObjectId(),
      role: req.headers["x-test-role"] || "TEACHER",
    };
    next();
  },
  authorize: () => (_req, _res, next) => next(),
}));

describe("IEP Progress Routes", () => {
  let app;
  let planId;
  let teacherId;
  let studentId;

  beforeAll(async () => {
    await connectTestDB();
    app = (await import("../../../src/app.js")).default;
  });

  afterAll(async () => {
    await closeTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();

    teacherId = new mongoose.Types.ObjectId();
    studentId = new mongoose.Types.ObjectId();

    await Student.create(buildValidStudentPayload({
      _id: studentId,
      fullName: "Test Student",
      assignedTeacher: teacherId,
    }));

    const plan = await IEPPlan.create({
      planTitle: "Progress Test Plan",
      studentId,
      studentName: "Test Student",
      academicYear: "2099/2100",
      startDate: new Date("2099-01-01"),
      endDate: new Date("2099-12-31"),
      planStatus: "ACTIVE",
      createdByTeacherId: teacherId,
      isActive: true,
      goals: [
        {
          goalTitle: "Reading Goal",
          goalCategory: "Reading",
          baselineValue: 10,
          targetValue: 20,
          measurementUnit: "Score",
          measurementMethod: "Observation",
          reviewDate: new Date("2099-06-01"),
          progressHistory: [{ delta: 5, source: "MANUAL_ADJUST" }],
        },
      ],
    });

    planId = plan._id;
  });

  test("GET /api/iep-progress/:iepId/summary should return summary", async () => {
    const res = await request(app)
      .get(`/api/iep-progress/${planId}/summary`)
      .set("x-test-user-id", teacherId.toString())
      .set("x-test-role", "TEACHER");

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("IEP progress summary");
    expect(res.body.data.planTitle).toBe("Progress Test Plan");
    expect(res.body.data.totalGoals).toBe(1);
  });

  test("GET /api/iep-progress/:iepId/summary should return 400 for invalid id", async () => {
    const res = await request(app)
      .get("/api/iep-progress/123/summary")
      .set("x-test-user-id", teacherId.toString())
      .set("x-test-role", "TEACHER");

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Invalid iepId");
  });
});
