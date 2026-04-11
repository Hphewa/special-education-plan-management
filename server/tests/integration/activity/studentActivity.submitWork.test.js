import { jest } from "@jest/globals";
import mongoose from "mongoose";
import { connectTestDB, clearTestDB, closeTestDB } from "../../helpers/testDb.js";

const uploadMock = jest.fn();

jest.unstable_mockModule("../../../src/middleware/uploadMiddleware.js", () => ({
  uploadBufferToCloudinary: uploadMock,
}));

const { submitWork } = await import("../../../src/controllers/studentActivityController.js");
const { default: Activity } = await import("../../../src/models/activityModel.js");
const { default: StudentActivity } = await import("../../../src/models/studentActivityModel.js");
const { default: Student } = await import("../../../src/models/studentModel.js");
const { default: IEPPlan } = await import("../../../src/models/iepPlanModel.js");
const { buildValidStudent, buildValidIEP } = await import("../helpers/builders.js");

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

describe("StudentActivity submitWork Integration Tests", () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
    uploadMock.mockReset();
  });

  it("should change status to SUBMITTED when upload is submitted", async () => {
    uploadMock.mockResolvedValue({
      secure_url: "https://cloudinary.com/test-file.pdf",
      public_id: "test-public-id",
    });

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
      title: "Homework Upload",
      description: "Upload worksheet",
      steps: "Complete and upload",
      type: "PRACTICE",
      createdByTeacherId: teacherId,
      requirements: [
        {
          label: "Upload worksheet",
          mustDo: true,
          needsUpload: true,
          uploadTypes: ["DOC"],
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
      status: "ASSIGNED",
      progressApplied: true,
    });

    const req = {
      params: { id: item._id.toString() },
      user: { _id: parentId, role: "PARENT" },
      body: {
        requirementLabel: "Upload worksheet",
        note: "Here is the file",
      },
      files: [
        {
          buffer: Buffer.from("fake file"),
          mimetype: "application/pdf",
        },
      ],
    };

    const res = mockRes();
    const next = jest.fn();

    await submitWork(req, res, next);

    const updated = await StudentActivity.findById(item._id);
    expect(updated.status).toBe("SUBMITTED");
    expect(updated.submissions.length).toBe(1);
    expect(updated.submissions[0].requirementLabel).toBe("Upload worksheet");
  });

  it("should reject submitWork when no files are provided", async () => {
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
        studentName: "No File Student",
        createdByTeacherId: teacherId,
        goalId,
      })
    );

    const activity = await Activity.create({
      title: "Upload Required",
      description: "Needs file",
      steps: "Upload file",
      type: "PRACTICE",
      createdByTeacherId: teacherId,
      requirements: [
        {
          label: "Upload worksheet",
          mustDo: true,
          needsUpload: true,
          uploadTypes: ["DOC"],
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
      status: "ASSIGNED",
    });

    const req = {
      params: { id: item._id.toString() },
      user: { _id: parentId, role: "PARENT" },
      body: { requirementLabel: "Upload worksheet" },
      files: [],
    };
    const res = mockRes();
    const next = jest.fn();

    await submitWork(req, res, next);

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("At least one file is required");
  });

  it("should reject submitWork when a teacher tries to upload HOMEWORK", async () => {
    const teacherId = new mongoose.Types.ObjectId();
    const studentId = new mongoose.Types.ObjectId();
    const iepId = new mongoose.Types.ObjectId();
    const goalId = new mongoose.Types.ObjectId();

    const activity = await Activity.create({
      title: "Homework Upload",
      description: "Parent should upload",
      steps: "Upload worksheet",
      type: "PRACTICE",
      createdByTeacherId: teacherId,
      requirements: [
        {
          label: "Upload worksheet",
          mustDo: true,
          needsUpload: true,
          uploadTypes: ["DOC"],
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
      status: "ASSIGNED",
    });

    const req = {
      params: { id: item._id.toString() },
      user: { _id: teacherId, role: "TEACHER" },
      body: { requirementLabel: "Upload worksheet" },
      files: [{ buffer: Buffer.from("fake"), mimetype: "application/pdf" }],
    };
    const res = mockRes();
    const next = jest.fn();

    await submitWork(req, res, next);

    expect(res.statusCode).toBe(403);
    expect(res.body.message).toBe("Only parent can upload HOMEWORK");
  });

  it("should reject duplicate requirement labels in the same upload request", async () => {
    const teacherId = new mongoose.Types.ObjectId();
    const studentId = new mongoose.Types.ObjectId();
    const iepId = new mongoose.Types.ObjectId();
    const goalId = new mongoose.Types.ObjectId();

    const activity = await Activity.create({
      title: "Multi Upload",
      description: "Two upload slots",
      steps: "Upload files",
      type: "PRACTICE",
      createdByTeacherId: teacherId,
      requirements: [
        {
          label: "Worksheet A",
          mustDo: true,
          needsUpload: true,
          uploadTypes: ["DOC"],
        },
        {
          label: "Worksheet B",
          mustDo: true,
          needsUpload: true,
          uploadTypes: ["DOC"],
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
      activityMode: "SCHOOL",
      status: "ASSIGNED",
    });

    const req = {
      params: { id: item._id.toString() },
      user: { _id: teacherId, role: "TEACHER" },
      body: {
        requirementLabels: JSON.stringify(["Worksheet A", "Worksheet A"]),
      },
      files: [
        { buffer: Buffer.from("file-a"), mimetype: "application/pdf" },
        { buffer: Buffer.from("file-b"), mimetype: "application/pdf" },
      ],
    };
    const res = mockRes();
    const next = jest.fn();

    await submitWork(req, res, next);

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("Duplicate requirementLabels in the same request is not allowed");
  });
});
