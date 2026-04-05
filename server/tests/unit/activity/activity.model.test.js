import mongoose from "mongoose";
import Activity from "../../../src/models/activityModel.js";
import { validateQuiz, validateRequirements } from "../../../src/utils/activityValidation.js";

describe("Activity Model Unit Tests", () => {
  const teacherId = new mongoose.Types.ObjectId();

  it("accepts a valid activity document", () => {
    const activity = new Activity({
      title: "Reading Practice",
      description: "Read the paragraph",
      steps: "Step 1: Read slowly",
      type: "READING",
      createdByTeacherId: teacherId,
    });

    const error = activity.validateSync();

    expect(error).toBeUndefined();
    expect(activity.title).toBe("Reading Practice");
    expect(activity.type).toBe("READING");
  });

  it("rejects missing required fields", () => {
    const activity = new Activity({
      type: "READING",
      createdByTeacherId: teacherId,
    });

    const error = activity.validateSync();

    expect(error.errors.title).toBeDefined();
    expect(error.errors.description).toBeDefined();
    expect(error.errors.steps).toBeDefined();
  });

  it("rejects an invalid type", () => {
    const activity = new Activity({
      title: "Wrong type",
      description: "Invalid type test",
      steps: "Step 1",
      type: "INVALID_TYPE",
      createdByTeacherId: teacherId,
    });

    const error = activity.validateSync();

    expect(error.errors.type).toBeDefined();
  });

  it("rejects invalid uploadTypes in requirements validation", () => {
    const errorMessage = validateRequirements([
      {
        label: "Upload drawing",
        needsUpload: true,
        uploadTypes: ["INVALID_TYPE"],
      },
    ]);

    expect(errorMessage).toContain("uploadTypes contains invalid value");
  });

  it("accepts a valid quiz structure", () => {
    const errorMessage = validateQuiz("QUIZ", {
      questions: [
        {
          q: "2 + 2",
          options: [{ text: "1" }, { text: "2" }, { text: "3" }, { text: "4" }],
          correctIndexes: [3],
        },
        {
          q: "Sky color",
          options: [{ text: "Blue" }, { text: "Red" }, { text: "Green" }, { text: "Black" }],
          correctIndexes: [0],
        },
        {
          q: "Dog is a",
          options: [{ text: "Bird" }, { text: "Fish" }, { text: "Animal" }, { text: "Tree" }],
          correctIndexes: [2],
        },
      ],
    });

    expect(errorMessage).toBeNull();
  });

  it("rejects an invalid quiz structure", () => {
    const errorMessage = validateQuiz("QUIZ", {
      questions: [
        {
          q: "Broken question",
          options: [{ text: "A" }, { text: "B" }],
          correctIndexes: [],
        },
      ],
    });

    expect(errorMessage).toBeTruthy();
  });
});
