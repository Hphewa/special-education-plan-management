import { beforeEach, describe, expect, jest, test } from "@jest/globals";

const studentFindMock = jest.fn();
const userFindMock = jest.fn();

jest.unstable_mockModule("../../../src/models/studentModel.js", () => ({
  default: {
    find: studentFindMock,
  },
}));

jest.unstable_mockModule("../../../src/models/userModel.js", () => ({
  default: {
    find: userFindMock,
  },
}));

const { dedupeEmails, getMeetingRecipientEmails } = await import(
  "../../../src/utils/meetingRecipients.js"
);

describe("meetingRecipients", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("dedupeEmails normalizes case and removes blanks", () => {
    expect(
      dedupeEmails(["Parent@One.com", " parent@one.com ", "", null, "SECOND@MAIL.COM"])
    ).toEqual(["parent@one.com", "second@mail.com"]);
  });

  test("collects emails from both student parentInfo and parent user accounts", async () => {
    studentFindMock.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([
          { parentInfo: { email: "student-parent@example.com" } },
          { parentInfo: { email: "shared@example.com" } },
        ]),
      }),
    });

    userFindMock.mockReturnValue({
      select: jest.fn().mockReturnValue({
        lean: jest.fn().mockResolvedValue([
          { email: "account-parent@example.com" },
          { email: "shared@example.com" },
        ]),
      }),
    });

    const emails = await getMeetingRecipientEmails({
      parentUserIds: ["parent-1"],
      studentIds: ["student-1"],
      preloadedStudents: [{ parentInfo: { email: "preloaded@example.com" } }],
    });

    expect(emails).toEqual([
      "preloaded@example.com",
      "student-parent@example.com",
      "shared@example.com",
      "account-parent@example.com",
    ]);
  });
});
