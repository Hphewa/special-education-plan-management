import {
  calcProgressPercent,
  calcGoalStatus,
  deriveCurrentValueFromHistory,
  syncGoalProgressFields,
} from "../../../src/utils/iepProgress.js";

describe("IEP Progress Utils", () => {
  test("calcProgressPercent should calculate progress correctly", () => {
    expect(calcProgressPercent(10, 20, 15)).toBe(50);
  });

  test("calcProgressPercent should clamp to 0 minimum", () => {
    expect(calcProgressPercent(10, 20, 5)).toBe(0);
  });

  test("calcProgressPercent should clamp to 100 maximum", () => {
    expect(calcProgressPercent(10, 20, 30)).toBe(100);
  });

  test("calcGoalStatus should return Not Started", () => {
    expect(calcGoalStatus(0)).toBe("Not Started");
  });

  test("calcGoalStatus should return In Progress", () => {
    expect(calcGoalStatus(50)).toBe("In Progress");
  });

  test("calcGoalStatus should return Achieved", () => {
    expect(calcGoalStatus(100)).toBe("Achieved");
  });

  test("deriveCurrentValueFromHistory should sum baseline + progressHistory", () => {
    const goal = {
      baselineValue: 10,
      progressHistory: [{ delta: 2 }, { delta: 3 }],
    };

    expect(deriveCurrentValueFromHistory(goal)).toBe(15);
  });

  test("syncGoalProgressFields should update goal fields", () => {
    const goal = {
      baselineValue: 10,
      targetValue: 20,
      progressHistory: [{ delta: 5 }],
    };

    const updated = syncGoalProgressFields(goal);

    expect(updated.currentValue).toBe(15);
    expect(updated.progressPercent).toBe(50);
    expect(updated.goalStatus).toBe("In Progress");
  });
});