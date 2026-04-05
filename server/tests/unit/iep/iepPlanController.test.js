import { jest } from "@jest/globals";
import mongoose from "mongoose";
import {
  isValidAcademicYear,
  validatePlanDates,
  validateGoals,
  validateActivePlanRules,
  applyGoalAutoFields,
  buildUpdatedGoalsOptionB,
} from "../../../src/controllers/iepPlanController.js";

describe("IEP Plan Controller Helper Functions", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  describe("isValidAcademicYear", () => {
    test("should accept valid academic year", () => {
      expect(isValidAcademicYear("2025/2026")).toBe(true);
    });

    test("should reject invalid academic year format", () => {
      expect(isValidAcademicYear("2025-2026")).toBe(false);
      expect(isValidAcademicYear("2025/2027")).toBe(false);
      expect(isValidAcademicYear("abcd")).toBe(false);
    });
  });

  describe("validatePlanDates", () => {
    test("should return null for valid dates", () => {
      expect(validatePlanDates("2026-01-01", "2026-12-31")).toBeNull();
    });

    test("should reject invalid date format", () => {
      expect(validatePlanDates("bad-date", "2026-12-31")).toBe("Invalid date format");
    });

    test("should reject start date after end date", () => {
      expect(validatePlanDates("2026-12-31", "2026-01-01")).toBe("startDate must be before endDate");
    });

    test("should reject past start date when enforceStartNotPast is true", () => {
      jest.useFakeTimers().setSystemTime(new Date("2026-06-10").getTime());

      expect(
        validatePlanDates("2026-06-01", "2026-12-31", { enforceStartNotPast: true })
      ).toBe("startDate cannot be in the past");
    });
  });

  describe("validateGoals", () => {
    test("should return null for valid goals", () => {
      const goals = [
        {
          goalTitle: "Reading Improvement",
          baselineValue: 10,
          targetValue: 20,
          reviewDate: "2026-06-01",
        },
      ];

      expect(validateGoals(goals, "2026-01-01", "2026-12-31")).toBeNull();
    });

    test("should reject targetValue <= baselineValue", () => {
      const goals = [
        {
          goalTitle: "Math Goal",
          baselineValue: 20,
          targetValue: 20,
          reviewDate: "2026-06-01",
        },
      ];

      expect(validateGoals(goals, "2026-01-01", "2026-12-31"))
        .toBe("Each goal must have targetValue > baselineValue");
    });

    test("should reject reviewDate before plan startDate", () => {
      const goals = [
        {
          goalTitle: "Behavior Goal",
          baselineValue: 1,
          targetValue: 5,
          reviewDate: "2025-12-31",
        },
      ];

      expect(validateGoals(goals, "2026-01-01", "2026-12-31"))
        .toBe('reviewDate for goal "Behavior Goal" must be on or after startDate');
    });

    test("should reject reviewDate after plan endDate", () => {
      const goals = [
        {
          goalTitle: "Speech Goal",
          baselineValue: 1,
          targetValue: 10,
          reviewDate: "2027-01-01",
        },
      ];

      expect(validateGoals(goals, "2026-01-01", "2026-12-31"))
        .toBe('reviewDate for goal "Speech Goal" must be on or before endDate');
    });
  });

  describe("validateActivePlanRules", () => {
    test("should allow DRAFT plan without goals", () => {
      expect(
        validateActivePlanRules({
          planStatus: "DRAFT",
          goals: [],
          startDate: "2026-01-01",
        })
      ).toBeNull();
    });

    test("should reject ACTIVE plan without goals", () => {
      expect(
        validateActivePlanRules({
          planStatus: "ACTIVE",
          goals: [],
          startDate: "2026-01-01",
        })
      ).toBe("Cannot activate plan without goals");
    });

    test("should reject ACTIVE plan before start date", () => {
      jest.useFakeTimers().setSystemTime(new Date("2026-01-01").getTime());

      expect(
        validateActivePlanRules({
          planStatus: "ACTIVE",
          goals: [{ goalTitle: "Goal 1" }],
          startDate: "2026-02-01",
        })
      ).toBe("Cannot activate plan before start date");
    });
  });

  describe("applyGoalAutoFields", () => {
    test("should automatically calculate currentValue, progressPercent and goalStatus", () => {
      const goals = [
        {
          goalTitle: "Reading",
          baselineValue: 10,
          targetValue: 20,
        },
      ];

      const result = applyGoalAutoFields(goals);

      expect(result[0].currentValue).toBe(10);
      expect(result[0].progressPercent).toBe(0);
      expect(result[0].goalStatus).toBe("Not Started");
    });
  });

  describe("buildUpdatedGoalsOptionB", () => {
    test("should allow updating normal goal with no progress started", () => {
      const existingId = new mongoose.Types.ObjectId();

      const existingGoals = [
        {
          _id: existingId,
          goalTitle: "Reading",
          goalCategory: "Reading",
          baselineValue: 10,
          targetValue: 20,
          measurementUnit: "Score",
          measurementMethod: "Observation",
          progressHistory: [],
          toObject() {
            return this;
          },
        },
      ];

      const incomingGoals = [
        {
          _id: existingId,
          goalTitle: "Reading Updated",
          goalCategory: "Reading",
          baselineValue: 10,
          targetValue: 25,
          measurementUnit: "Score",
          measurementMethod: "Observation",
        },
      ];

      const result = buildUpdatedGoalsOptionB(existingGoals, incomingGoals);
      expect(result[0].goalTitle).toBe("Reading Updated");
      expect(result[0].targetValue).toBe(25);
    });

    test("should reject removing a goal after progress started", () => {
      const existingId = new mongoose.Types.ObjectId();

      const existingGoals = [
        {
          _id: existingId,
          goalTitle: "Reading",
          progressHistory: [{ delta: 2 }],
          toObject() {
            return this;
          },
        },
      ];

      expect(() => buildUpdatedGoalsOptionB(existingGoals, [])).toThrow(
        'Cannot remove goal "Reading" after progress has started'
      );
    });

    test("should reject changing protected fields after progress started", () => {
      const existingId = new mongoose.Types.ObjectId();

      const existingGoals = [
        {
          _id: existingId,
          goalTitle: "Reading",
          goalCategory: "Reading",
          baselineValue: 10,
          targetValue: 20,
          measurementUnit: "Score",
          measurementMethod: "Observation",
          progressHistory: [{ delta: 3 }],
          toObject() {
            return this;
          },
        },
      ];

      const incomingGoals = [
        {
          _id: existingId,
          goalTitle: "Reading",
          goalCategory: "Math",
          baselineValue: 10,
          targetValue: 20,
          measurementUnit: "Score",
          measurementMethod: "Observation",
        },
      ];

      expect(() => buildUpdatedGoalsOptionB(existingGoals, incomingGoals)).toThrow(
        'Cannot change goalCategory for goal "Reading" after progress has started'
      );
    });
  });
});
