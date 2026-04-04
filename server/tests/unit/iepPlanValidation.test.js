import { jest } from "@jest/globals";
import {
  isValidAcademicYear,
  validatePlanDates,
  validateGoals,
  validateActivePlanRules,
  applyGoalAutoFields,
  buildUpdatedGoalsOptionB,
} from "../../src/controllers/iepPlanController.js";

describe("iepPlan validation helpers", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  test("isValidAcademicYear accepts only sequential academic years", () => {
    expect(isValidAcademicYear("2025/2026")).toBe(true);
    expect(isValidAcademicYear("2025/2027")).toBe(false);
    expect(isValidAcademicYear("2025-2026")).toBe(false);
  });

  test("validatePlanDates rejects invalid order and bad dates", () => {
    expect(validatePlanDates("bad-date", "2026-12-01")).toBe("Invalid date format");
    expect(validatePlanDates("2026-12-10", "2026-12-01")).toBe("startDate must be before endDate");
    expect(validatePlanDates("2026-12-01", "2026-12-10")).toBeNull();
  });

  test("validatePlanDates blocks past start dates when requested", () => {
    jest.useFakeTimers();
    jest.setSystemTime(Date.parse("2026-04-03T08:00:00.000Z"));

    expect(validatePlanDates("2026-04-02", "2026-04-20", { enforceStartNotPast: true })).toBe(
      "startDate cannot be in the past"
    );
    expect(validatePlanDates("2026-04-03", "2026-04-20", { enforceStartNotPast: true })).toBeNull();
  });

  test("validateGoals rejects invalid target values", () => {
    const goals = [{ goalTitle: "Reading", baselineValue: 5, targetValue: 5 }];

    expect(validateGoals(goals)).toBe("Each goal must have targetValue > baselineValue");
  });

  test("validateGoals rejects review dates outside the plan period", () => {
    const goals = [
      {
        goalTitle: "Communication",
        baselineValue: 1,
        targetValue: 3,
        reviewDate: "2026-03-31",
      },
    ];

    expect(validateGoals(goals, "2026-04-01", "2026-12-31")).toBe(
      'reviewDate for goal "Communication" must be on or after startDate'
    );
  });

  test("validateGoals accepts valid goal data within the plan period", () => {
    const goals = [
      {
        goalTitle: "Writing",
        baselineValue: 10,
        targetValue: 20,
        reviewDate: "2026-06-15",
      },
    ];

    expect(validateGoals(goals, "2026-04-01", "2026-12-31")).toBeNull();
  });

  test("validateActivePlanRules blocks activation without goals or before start date", () => {
    jest.useFakeTimers();
    jest.setSystemTime(Date.parse("2026-04-03T08:00:00.000Z"));

    expect(validateActivePlanRules({ planStatus: "ACTIVE", goals: [], startDate: "2026-04-03" })).toBe(
      "Cannot activate plan without goals"
    );
    expect(
      validateActivePlanRules({
        planStatus: "ACTIVE",
        goals: [{ goalTitle: "Math" }],
        startDate: "2026-04-04",
      })
    ).toBe("Cannot activate plan before start date");
    expect(
      validateActivePlanRules({
        planStatus: "ACTIVE",
        goals: [{ goalTitle: "Math" }],
        startDate: "2026-04-03",
      })
    ).toBeNull();
  });

  test("applyGoalAutoFields fills current value and derived progress fields", () => {
    const [goal] = applyGoalAutoFields([
      {
        goalTitle: "Attention",
        baselineValue: 2,
        targetValue: 6,
      },
    ]);

    expect(goal).toMatchObject({
      currentValue: 2,
      progressPercent: 0,
      goalStatus: "Not Started",
    });
  });

  test("buildUpdatedGoalsOptionB prevents removing a goal after progress has started", () => {
    const existingGoals = [
      {
        _id: "goal-1",
        goalTitle: "Speech",
        progressHistory: [{ delta: 1 }],
      },
    ];

    expect(() => buildUpdatedGoalsOptionB(existingGoals, [])).toThrow(
      'Cannot remove goal "Speech" after progress has started'
    );
  });

  test("buildUpdatedGoalsOptionB prevents changing protected fields after progress begins", () => {
    const existingGoals = [
      {
        _id: "goal-1",
        goalTitle: "Speech",
        goalCategory: "Language",
        baselineValue: 1,
        targetValue: 5,
        measurementUnit: "points",
        measurementMethod: "rubric",
        progressHistory: [{ delta: 1 }],
        toObject() {
          return { ...this };
        },
      },
    ];

    const incomingGoals = [
      {
        _id: "goal-1",
        goalTitle: "Speech",
        goalCategory: "Communication",
        baselineValue: 1,
        targetValue: 5,
        measurementUnit: "points",
        measurementMethod: "rubric",
      },
    ];

    expect(() => buildUpdatedGoalsOptionB(existingGoals, incomingGoals)).toThrow(
      'Cannot change goalCategory for goal "Speech" after progress has started'
    );
  });
});
