import mongoose from "mongoose";
import Meeting from "../../../src/models/meetingModel.js";

describe("Meeting Unit Tests", () => {
  const baseMeeting = () => ({
    title: "Unit Test Meeting",
    meetingType: "THERAPY_SESSION",
    createdBy: new mongoose.Types.ObjectId(),
    students: [new mongoose.Types.ObjectId()],
    parentUsers: [new mongoose.Types.ObjectId()],
    startAt: new Date("2026-05-01T10:00:00.000Z"),
    endAt: new Date("2026-05-01T11:00:00.000Z"),
    platform: "GOOGLE_MEET",
    reminderOption: "NONE",
  });

  it("should validate a meeting with required fields", async () => {
    const meeting = new Meeting(baseMeeting());

    await expect(meeting.validate()).resolves.toBeUndefined();
  });

  it("should fail when title is missing", async () => {
    const payload = baseMeeting();
    delete payload.title;

    const meeting = new Meeting(payload);

    await expect(meeting.validate()).rejects.toThrow();
  });

  it("should fail when platform is invalid", async () => {
    const meeting = new Meeting({
      ...baseMeeting(),
      platform: "SKYPE",
    });

    await expect(meeting.validate()).rejects.toThrow();
  });

  it("should fail when meetingType is invalid", async () => {
    const meeting = new Meeting({
      ...baseMeeting(),
      meetingType: "GENERAL",
    });

    await expect(meeting.validate()).rejects.toThrow();
  });
});
