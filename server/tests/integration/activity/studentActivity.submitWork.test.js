import { jest } from "@jest/globals";
import mongoose from "mongoose";

const uploadMock = jest.fn();

await jest.unstable_mockModule("../../../src/middleware/uploadMiddleware.js", () => ({
  uploadBufferToCloudinary: uploadMock,
}));

const { submitWork } = await import("../../../src/controllers/studentActivityController.js");
const { default: Activity } = await import("../../../src/models/activityModel.js");
const { default: StudentActivity } = await import("../../../src/models/studentActivityModel.js");
const { default: Student } = await import("../../../src/models/studentModel.js");
const { default: IEPPlan } = await import("../../../src/models/iepPlanModel.js");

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

describe("StudentActivity submitWork Unit Test", () => {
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
});