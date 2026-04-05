import mongoose from "mongoose";
import StudentActivity from "../../../src/models/studentActivityModel.js";

describe("StudentActivity Model Unit Tests", () => {
  it("should set default activityMode to HOMEWORK", () => {
    const doc = new StudentActivity({
      iepId: new mongoose.Types.ObjectId(),
      studentId: new mongoose.Types.ObjectId(),
      activityId: new mongoose.Types.ObjectId(),
      assignedByTeacherId: new mongoose.Types.ObjectId(),
      goalId: new mongoose.Types.ObjectId(),
      dueDate: new Date(),
    });

    const error = doc.validateSync();

    expect(error).toBeUndefined();
    expect(doc.activityMode).toBe("HOMEWORK");
  });

  it("should set default status to ASSIGNED", () => {
    const doc = new StudentActivity({
      iepId: new mongoose.Types.ObjectId(),
      studentId: new mongoose.Types.ObjectId(),
      activityId: new mongoose.Types.ObjectId(),
      assignedByTeacherId: new mongoose.Types.ObjectId(),
      goalId: new mongoose.Types.ObjectId(),
      dueDate: new Date(),
    });

    const error = doc.validateSync();

    expect(error).toBeUndefined();
    expect(doc.status).toBe("ASSIGNED");
  });

  it("should reject invalid activityMode", () => {
    const doc = new StudentActivity({
      iepId: new mongoose.Types.ObjectId(),
      studentId: new mongoose.Types.ObjectId(),
      activityId: new mongoose.Types.ObjectId(),
      assignedByTeacherId: new mongoose.Types.ObjectId(),
      goalId: new mongoose.Types.ObjectId(),
      dueDate: new Date(),
      activityMode: "INVALID_MODE",
    });

    const error = doc.validateSync();

    expect(error.errors.activityMode).toBeDefined();
  });

  it("should reject invalid status enum", () => {
    const doc = new StudentActivity({
      iepId: new mongoose.Types.ObjectId(),
      studentId: new mongoose.Types.ObjectId(),
      activityId: new mongoose.Types.ObjectId(),
      assignedByTeacherId: new mongoose.Types.ObjectId(),
      goalId: new mongoose.Types.ObjectId(),
      dueDate: new Date(),
      status: "INVALID_STATUS",
    });

    const error = doc.validateSync();

    expect(error.errors.status).toBeDefined();
  });
});
