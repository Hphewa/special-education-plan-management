import { beforeEach, describe, expect, jest, test } from "@jest/globals";

const insertMock = jest.fn();
const patchMock = jest.fn();
const deleteMock = jest.fn();
const setCredentialsMock = jest.fn();
const oauthCtorMock = jest.fn(() => ({
  setCredentials: setCredentialsMock,
}));
const calendarFactoryMock = jest.fn(() => ({
  events: {
    insert: insertMock,
    patch: patchMock,
    delete: deleteMock,
  },
}));

jest.unstable_mockModule("googleapis", () => ({
  google: {
    auth: {
      OAuth2: oauthCtorMock,
    },
    calendar: calendarFactoryMock,
  },
}));

const { createCalendarEvent, updateCalendarEvent, deleteCalendarEvent } = await import(
  "../../../src/utils/googleCalendar.js"
);

describe("googleCalendar", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    process.env.GOOGLE_CALENDAR_ENABLED = "true";
    process.env.GOOGLE_CLIENT_ID = "client-id";
    process.env.GOOGLE_CLIENT_SECRET = "client-secret";
    process.env.GOOGLE_REDIRECT_URI = "http://localhost/callback";
    process.env.GOOGLE_REFRESH_TOKEN = "refresh-token";
    process.env.GOOGLE_CALENDAR_ID = "primary";
    process.env.GOOGLE_TIMEZONE = "Asia/Colombo";
    delete process.env.GOOGLE_CALENDAR_SEND_UPDATES;

    insertMock.mockResolvedValue({ data: { id: "evt-1", htmlLink: "https://calendar.google.com/e" } });
    patchMock.mockResolvedValue({});
    deleteMock.mockResolvedValue({});
  });

  test("sends attendee notifications when creating events", async () => {
    await createCalendarEvent({
      title: "SEP - Meeting",
      description: "desc",
      startAt: "2026-05-01T09:00:00.000Z",
      endAt: "2026-05-01T10:00:00.000Z",
      attendees: ["parent@example.com"],
      platform: "GOOGLE_MEET",
      meetingLink: "https://meet.google.com/abc-defg-hij",
    });

    expect(insertMock).toHaveBeenCalledWith(
      expect.objectContaining({
        sendUpdates: "all",
      })
    );
  });

  test("uses configured sendUpdates mode for updates and deletes", async () => {
    process.env.GOOGLE_CALENDAR_SEND_UPDATES = "externalOnly";

    await updateCalendarEvent({
      googleEventId: "evt-1",
      title: "SEP - Meeting",
      description: "desc",
      startAt: "2026-05-01T09:00:00.000Z",
      endAt: "2026-05-01T10:00:00.000Z",
      attendees: ["parent@example.com"],
      meetingLink: "https://meet.google.com/abc-defg-hij",
    });

    await deleteCalendarEvent("evt-1");

    expect(patchMock).toHaveBeenCalledWith(
      expect.objectContaining({
        sendUpdates: "externalOnly",
      })
    );
    expect(deleteMock).toHaveBeenCalledWith(
      expect.objectContaining({
        sendUpdates: "externalOnly",
      })
    );
  });
});
