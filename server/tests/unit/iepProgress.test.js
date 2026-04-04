import {
  calcProgressPercent,
  calcGoalStatus,
  deriveCurrentValueFromHistory,
  syncGoalProgressFields,
  syncPlanGoalProgressFields,
} from "../../src/utils/iepProgress.js";

describe("iepProgress utilities", () => {
  test("calcProgressPercent returns rounded percentage for valid range", () => {
    expect(calcProgressPercent(20, 80, 50)).toBe(50);
    expect(calcProgressPercent(0, 3, 1)).toBe(33.3);
  });

  test("calcProgressPercent clamps values between 0 and 100", () => {
    expect(calcProgressPercent(10, 20, 5)).toBe(0);
    expect(calcProgressPercent(10, 20, 25)).toBe(100);
  });

  test("calcProgressPercent returns 0 when target is not above baseline", () => {
    expect(calcProgressPercent(10, 10, 10)).toBe(0);
    expect(calcProgressPercent(20, 10, 15)).toBe(0);
  });

  test("calcGoalStatus maps percentage to goal status", () => {
    expect(calcGoalStatus(0)).toBe("Not Started");
    expect(calcGoalStatus(45.5)).toBe("In Progress");
    expect(calcGoalStatus(100)).toBe("Achieved");
  });

  test("deriveCurrentValueFromHistory adds deltas to baseline", () => {
    const goal = {
      baselineValue: 10,
      progressHistory: [{ delta: 5 }, { delta: "3" }, { delta: -2 }, {}],
    };

    expect(deriveCurrentValueFromHistory(goal)).toBe(16);
  });

  test("syncGoalProgressFields updates current value, percent, and status", () => {
    const goal = {
      baselineValue: 10,
      targetValue: 20,
      progressHistory: [{ delta: 4 }],
    };

    const result = syncGoalProgressFields(goal);

    expect(result).toBe(goal);
    expect(goal.currentValue).toBe(14);
    expect(goal.progressPercent).toBe(40);
    expect(goal.goalStatus).toBe("In Progress");
  });

  test("syncPlanGoalProgressFields updates every goal in the plan", () => {
    const plan = {
      goals: [
        { baselineValue: 0, targetValue: 10, progressHistory: [] },
        { baselineValue: 5, targetValue: 15, progressHistory: [{ delta: 10 }] },
      ],
    };

    const result = syncPlanGoalProgressFields(plan);

    expect(result).toBe(plan);
    expect(plan.goals[0]).toMatchObject({
      currentValue: 0,
      progressPercent: 0,
      goalStatus: "Not Started",
    });
    expect(plan.goals[1]).toMatchObject({
      currentValue: 15,
      progressPercent: 100,
      goalStatus: "Achieved",
    });
  });
});
