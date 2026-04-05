import { jest } from "@jest/globals";
import {
  getUploadRequirements,
  hasUploadRequirement,
} from "../../../src/utils/studentActivityHelpers.js";

const uploadMock = jest.fn();
const applyProgressMock = jest.fn();

await jest.unstable_mockModule("../../../src/middleware/uploadMiddleware.js", () => ({
  uploadBufferToCloudinary: uploadMock,
}));

await jest.unstable_mockModule("../../../src/services/iepProgressService.js", () => ({
  applyIEPProgress: applyProgressMock,
}));

const {
  calculateQuizScore,
  markStudentActivityCompleteByTeacher,
  markStudentActivityTickDone,
  submitQuizAttemptForStudentActivity,
  submitStudentActivityWork,
} = await import("../../../src/services/studentActivityService.js");

describe("StudentActivity Logic Unit Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("detects upload-required activities", () => {
    const activity = {
      requirements: [
        { label: "Read aloud", needsUpload: false },
        { label: "Upload recording", needsUpload: true, uploadTypes: ["AUDIO"] },
      ],
    };

    expect(getUploadRequirements(activity)).toHaveLength(1);
    expect(hasUploadRequirement(activity)).toBe(true);
  });

  it("detects activities with no required uploads", () => {
    const activity = {
      requirements: [{ label: "Read aloud", needsUpload: false }],
    };

    expect(getUploadRequirements(activity)).toEqual([]);
    expect(hasUploadRequirement(activity)).toBe(false);
  });

  it("calculates quiz score correctly", () => {
    const questions = [
      { correctIndexes: [1] },
      { correctIndexes: [0] },
      { correctIndexes: [2] },
    ];

    expect(calculateQuizScore(questions, [1, 0, 2])).toBe(3);
    expect(calculateQuizScore(questions, [1, 3, 2])).toBe(2);
  });

  it("marks tick-done as completed for homework and sets support tick", async () => {
    applyProgressMock.mockResolvedValue({ ok: true });
    const item = {
      activityMode: "HOMEWORK",
      progressApplied: false,
      iepId: "iep-1",
      goalId: "goal-1",
      activityId: "activity-1",
      _id: "student-activity-1",
      save: jest.fn().mockResolvedValue(undefined),
    };

    await markStudentActivityTickDone({ item });

    expect(item.homeSupportTicked).toBe(true);
    expect(item.status).toBe("COMPLETED");
    expect(item.progressApplied).toBe(true);
    expect(applyProgressMock).toHaveBeenCalledWith(
      expect.objectContaining({
        delta: 5,
        source: "TICK_DONE",
      })
    );
  });

  it("marks teacher completion as completed", async () => {
    applyProgressMock.mockResolvedValue({ ok: true });
    const item = {
      progressApplied: false,
      iepId: "iep-1",
      goalId: "goal-1",
      activityId: "activity-1",
      _id: "student-activity-1",
      save: jest.fn().mockResolvedValue(undefined),
    };

    await markStudentActivityCompleteByTeacher({ item });

    expect(item.status).toBe("COMPLETED");
    expect(item.progressApplied).toBe(true);
    expect(applyProgressMock).toHaveBeenCalledWith(
      expect.objectContaining({
        delta: 5,
        source: "TEACHER_COMPLETE",
      })
    );
  });

  it("sets quiz attempt and completed status for quiz submission", async () => {
    applyProgressMock.mockResolvedValue({ ok: true });
    const item = {
      progressApplied: false,
      iepId: "iep-1",
      goalId: "goal-1",
      activityId: "activity-1",
      _id: "student-activity-1",
      save: jest.fn().mockResolvedValue(undefined),
    };
    const activity = {
      quiz: {
        questions: [{ correctIndexes: [1] }, { correctIndexes: [0] }, { correctIndexes: [2] }],
      },
    };

    await submitQuizAttemptForStudentActivity({
      item,
      activity,
      answers: [1, 0, 2],
    });

    expect(item.quizAttempt.score).toBe(3);
    expect(item.status).toBe("COMPLETED");
    expect(item.progressApplied).toBe(true);
  });

  it("sets submitted status for upload submission work", async () => {
    uploadMock.mockResolvedValue({
      secure_url: "https://cloudinary.example/file.pdf",
      public_id: "public-1",
    });

    const item = {
      submissions: [],
      submission: {
        fileUrl: "",
        filePublicId: "",
        fileType: "",
        requirementLabel: "",
        note: "",
        submittedAt: null,
      },
      save: jest.fn().mockResolvedValue(undefined),
    };

    const activity = {
      requirements: [
        {
          label: "Upload worksheet",
          needsUpload: true,
          uploadTypes: ["DOC"],
        },
      ],
    };

    await submitStudentActivityWork({
      item,
      activity,
      files: [{ buffer: Buffer.from("file"), mimetype: "application/pdf" }],
      labels: ["Upload worksheet"],
      notes: ["done"],
      safeDestroyCloudinary: jest.fn().mockResolvedValue(undefined),
    });

    expect(item.status).toBe("SUBMITTED");
    expect(item.submissions).toHaveLength(1);
    expect(item.submissions[0].requirementLabel).toBe("Upload worksheet");
    expect(item.submission.requirementLabel).toBe("Upload worksheet");
  });
});
