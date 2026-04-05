import { jest } from "@jest/globals";
import request from "supertest";
import mongoose from "mongoose";
import Student from "../../../src/models/studentModel.js";
import IEPPlan from "../../../src/models/iepPlanModel.js";
import { buildValidStudentPayload } from "../../setup/studentFixtures.js";
import {
  connectTestDB,
  clearTestDB,
  closeTestDB,
} from "../../setup/testDb.js";


jest.unstable_mockModule("../../../src/middleware/authMiddleware.js", () => ({
  protect: (req, res, next) => {
    req.user = {
      _id: new mongoose.Types.ObjectId("64b000000000000000000010"),
      role: "TEACHER",
    };
    next();
  },
  authorize: () => (req, res, next) => next(),
}));

describe("IEP Plan Routes", () => {
  let app;
  let teacherId;
  let studentId;

  beforeAll(async () => {
    app = (await import("../../../src/app.js")).default;
    await connectTestDB();
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  beforeEach(async () => {
    teacherId = new mongoose.Types.ObjectId("64b000000000000000000010");
    studentId = new mongoose.Types.ObjectId();

    await Student.create(buildValidStudentPayload({
      _id: studentId,
      fullName: "Student One",
      assignedTeacher: teacherId,
    }));
  });

  test("POST /api/iep-plans should create new plan", async () => {
    const payload = {
      planTitle: "IEP 2026",
      studentId: studentId.toString(),
      academicYear: "2099/2100",
      startDate: "2099-01-01",
      endDate: "2099-12-31",
      planStatus: "DRAFT",
      goals: [
        {
          goalTitle: "Reading Goal",
          goalCategory: "Reading",
          baselineValue: 10,
          targetValue: 20,
          measurementUnit: "Score",
          measurementMethod: "Observation",
          reviewDate: "2099-06-01",
        },
      ],
    };

    const res = await request(app).post("/api/iep-plans").send(payload);

    expect(res.statusCode).toBe(201);
    expect(res.body.message).toBe("IEP Plan created");
    expect(res.body.data.planTitle).toBe("IEP 2026");

    const saved = await IEPPlan.findOne({ planTitle: "IEP 2026" });
    expect(saved).not.toBeNull();
  });

  test("POST /api/iep-plans should reject invalid academic year", async () => {
    const payload = {
      planTitle: "Bad IEP",
      studentId: studentId.toString(),
      academicYear: "2099-2100",
      startDate: "2099-01-01",
      endDate: "2099-12-31",
    };

    const res = await request(app).post("/api/iep-plans").send(payload);

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("academicYear must be like 2025/2026");
  });

  test("GET /api/iep-plans should return teacher own plans", async () => {
    await IEPPlan.create({
      planTitle: "Teacher Plan",
      studentId,
      studentName: "Student One",
      academicYear: "2099/2100",
      startDate: new Date("2099-01-01"),
      endDate: new Date("2099-12-31"),
      createdByTeacherId: teacherId,
      isActive: true,
      goals: [],
    });

    const res = await request(app).get("/api/iep-plans");

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("IEP Plans fetched");
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBe(1);
  });
});
