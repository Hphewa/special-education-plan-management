import Activity from "../../../src/models/activityModel.js";
import { createTestUser } from "../../setup/testHelpers.js";

function buildQuizQuestion(index = 1) {
  return {
    q: `Question ${index}`,
    options: [
      { text: "Option 1" },
      { text: "Option 2" },
      { text: "Option 3" },
      { text: "Option 4" },
    ],
    correctIndexes: [0],
  };
}

describe("Activity model", () => {
  test("creates a valid non-quiz activity document", async () => {
    const teacher = await createTestUser();

    const activity = new Activity({
      title: "Reading Practice",
      description: "Practice reading simple words.",
      steps: "Read the words and repeat them.",
      type: "READING",
      createdByTeacherId: teacher._id,
      requirements: [
        {
          label: "Read aloud",
          mustDo: true,
          needsUpload: false,
          uploadTypes: [],
          uploadHint: "",
        },
      ],
    });

    await expect(activity.validate()).resolves.toBeUndefined();
  });

  test("fails when quiz question does not have exactly 4 options", async () => {
    const teacher = await createTestUser();

    const activity = new Activity({
      title: "Quiz Activity",
      description: "A short quiz.",
      steps: "Pick the correct answer.",
      type: "QUIZ",
      createdByTeacherId: teacher._id,
      quiz: {
        questions: [
          {
            q: "Question 1",
            options: [{ text: "One" }, { text: "Two" }],
            correctIndexes: [0],
          },
          buildQuizQuestion(2),
          buildQuizQuestion(3),
        ],
      },
    });

    await expect(activity.validate()).rejects.toThrow("Options must have exactly 4 items");
  });
});
