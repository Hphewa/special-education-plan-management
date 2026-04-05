import {
  buildGoalAnalytics,
  buildPlanAnalytics,
} from "../../../src/utils/iepAnalytics.js";

describe("IEP Analytics", () => {
  test("buildGoalAnalytics should return correct goal summary", () => {
    const goal = {
      _id: "goal1",
      goalTitle: "Reading",
      goalCategory: "Reading",
      measurementUnit: "Score",
      baselineValue: 10,
      targetValue: 20,
      currentValue: 15,
      progressPercent: 50,
      goalStatus: "In Progress",
      progressHistory: [{ date: "2026-01-10", delta: 5 }],
    };

    const result = buildGoalAnalytics(goal);

    expect(result.goalId).toBe("goal1");
    expect(result.progressPercent).toBe(50);
    expect(result.goalStatus).toBe("In Progress");
    expect(result.lastUpdate).toBe("2026-01-10");
  });

  test("buildPlanAnalytics should calculate overall values", () => {
    const plan = {
      _id: "plan1",
      planTitle: "IEP 2026",
      studentName: "John",
      academicYear: "2025/2026",
      planStatus: "ACTIVE",
      goals: [
        {
          _id: "g1",
          goalTitle: "Reading",
          goalCategory: "Reading",
          measurementUnit: "Score",
          baselineValue: 10,
          targetValue: 20,
          currentValue: 20,
          progressPercent: 100,
          goalStatus: "Achieved",
          progressHistory: [],
        },
        {
          _id: "g2",
          goalTitle: "Math",
          goalCategory: "Math",
          measurementUnit: "Score",
          baselineValue: 20,
          targetValue: 40,
          currentValue: 30,
          progressPercent: 50,
          goalStatus: "In Progress",
          progressHistory: [],
        },
      ],
    };

    const result = buildPlanAnalytics(plan);

    expect(result.achievedGoals).toBe(1);
    expect(result.totalGoals).toBe(2);
    expect(result.overallAchievedPercent).toBe(75);
  });
});