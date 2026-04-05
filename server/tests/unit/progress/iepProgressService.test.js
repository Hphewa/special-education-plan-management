import mongoose from "mongoose";
import IEPPlan from "../../../src/models/iepPlanModel.js";
import {
  applyIEPProgress,
  revertIEPProgress,
  computeDelta,
} from "../../../src/services/iepProgressService.js";
import {
  connectTestDB,
  clearTestDB,
  closeTestDB,
} from "../../setup/testDb.js";

describe("IEP Progress Service", () => {
  let planId;
  let goalId;
  let activityId;
  let studentActivityId;

  beforeAll(async () => {
    await connectTestDB();
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  beforeEach(async () => {
    activityId = new mongoose.Types.ObjectId();
    studentActivityId = new mongoose.Types.ObjectId();

    const plan = await IEPPlan.create({
      planTitle: "Test IEP",
      studentId: new mongoose.Types.ObjectId(),
      studentName: "Student A",
      academicYear: "2025/2026",
      startDate: new Date("2026-01-01"),
      endDate: new Date("2026-12-31"),
      createdByTeacherId: new mongoose.Types.ObjectId(),
      isActive: true,
      goals: [
        {
          goalTitle: "Reading Goal",
          goalCategory: "Reading",
          baselineValue: 10,
          targetValue: 20,
          measurementUnit: "Score",
          measurementMethod: "Observation",
          reviewDate: new Date("2026-06-01"),
        },
      ],
    });

    planId = plan._id;
    goalId = plan.goals[0]._id;
  });

  test("applyIEPProgress should add progress history and update fields", async () => {
    const result = await applyIEPProgress({
      iepId: planId,
      goalId,
      delta: 5,
      source: "MANUAL_ADJUST",
      activityId,
      studentActivityId,
      note: "Good improvement",
    });

    expect(result.ok).toBe(true);
    expect(result.goal.progressHistory.length).toBe(1);
    expect(result.goal.currentValue).toBe(15);
    expect(result.goal.progressPercent).toBe(50);
    expect(result.goal.goalStatus).toBe("In Progress");
  });

  test("applyIEPProgress should reject invalid delta", async () => {
    const result = await applyIEPProgress({
      iepId: planId,
      goalId,
      delta: 0,
      source: "MANUAL_ADJUST",
    });

    expect(result.ok).toBe(false);
    expect(result.code).toBe(400);
    expect(result.message).toBe("delta must be a positive number");
  });

  test("revertIEPProgress should remove matching progress entries", async () => {
    await applyIEPProgress({
      iepId: planId,
      goalId,
      delta: 4,
      source: "QUIZ_SCORE",
      activityId,
      studentActivityId,
    });

    const reverted = await revertIEPProgress({
      iepId: planId,
      goalId,
      studentActivityId,
    });

    expect(reverted.ok).toBe(true);
    expect(reverted.removedDelta).toBe(4);
    expect(reverted.goal.progressHistory.length).toBe(0);
    expect(reverted.goal.currentValue).toBe(10);
    expect(reverted.goal.progressPercent).toBe(0);
  });

  test("computeDelta should return quiz score for QUIZ", () => {
    expect(computeDelta({ activityType: "QUIZ", quizScore: 8 })).toBe(8);
  });

  test("computeDelta should return fixed value for non-quiz", () => {
    expect(computeDelta({ activityType: "TASK", fixed: 2 })).toBe(2);
  });
});