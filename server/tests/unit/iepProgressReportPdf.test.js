import { generateIEPProgressPdfBuffer } from "../../src/utils/pdf/iepProgressReportPdf.js";

describe("generateIEPProgressPdfBuffer", () => {
  test("returns a non-empty PDF buffer for minimal valid data", async () => {
    const buffer = await generateIEPProgressPdfBuffer({
      plan: {
        startDate: "2026-01-10",
        endDate: "2026-12-10",
      },
      analytics: {
        planTitle: "IEP 2026",
        studentName: "Jane Doe",
        academicYear: "2026/2027",
        planStatus: "ACTIVE",
        overallAchievedPercent: 50,
        achievedGoals: 1,
        totalGoals: 2,
        goals: [
          {
            goalId: "goal-1",
            goalTitle: "Reading comprehension",
            goalCategory: "Academic",
            currentValue: 3,
            baselineValue: 1,
            targetValue: 5,
            measurementUnit: "points",
            lastUpdate: "2026-04-02",
            goalStatus: "In Progress",
            progressPercent: 50,
          },
        ],
      },
      activitiesByGoal: {},
    });

    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.length).toBeGreaterThan(1000);
    expect(buffer.subarray(0, 4).toString()).toBe("%PDF");
  });

  test("handles activities with missing optional fields without failing", async () => {
    const buffer = await generateIEPProgressPdfBuffer({
      plan: {
        startDate: null,
        endDate: undefined,
      },
      analytics: {
        planTitle: "Support Plan",
        studentName: "John Doe",
        academicYear: "2026/2027",
        planStatus: "DRAFT",
        overallAchievedPercent: 0,
        achievedGoals: 0,
        totalGoals: 1,
        goals: [
          {
            goalId: "goal-1",
            goalTitle: "Focus during tasks",
            goalCategory: "Behavioral",
            currentValue: 0,
            baselineValue: 0,
            targetValue: 4,
            measurementUnit: "times",
            lastUpdate: "not-a-date",
            goalStatus: "Not Started",
            progressPercent: 0,
          },
        ],
      },
      activitiesByGoal: {
        "goal-1": [
          {
            activityTitle: "Worksheet review",
            activityType: "QUIZ",
            activityMode: "HOMEWORK",
            dueDate: null,
            completedAt: undefined,
            quizScore: 8,
            quizOutOf: 10,
            status: "SUBMITTED",
            submissions: [{ label: "Photo upload", submittedAt: "bad-date" }],
          },
        ],
      },
    });

    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.length).toBeGreaterThan(1000);
  });
});
