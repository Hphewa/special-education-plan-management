// tests/unit/utils/studentCode.test.js
import { describe, expect, test, jest, beforeEach } from "@jest/globals";

const findOneMock = jest.fn();

jest.unstable_mockModule("../../../src/models/studentModel.js", () => ({
  default: {
    findOne: findOneMock,
  },
}));

const { generateStudentCode } = await import("../../../src/utils/studentCode.js");

describe("generateStudentCode", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("returns a unique student code when no duplicate exists", async () => {
    findOneMock.mockResolvedValue(null);

    const code = await generateStudentCode();

    expect(code).toMatch(/^STD-\d{4}-[A-Z0-9]{4}$/);
    expect(findOneMock).toHaveBeenCalled();
  });

  test("retries when duplicate code exists", async () => {
    findOneMock
      .mockResolvedValueOnce({ studentCode: "existing" })
      .mockResolvedValueOnce(null);

    const code = await generateStudentCode();

    expect(code).toMatch(/^STD-\d{4}-[A-Z0-9]{4}$/);
    expect(findOneMock).toHaveBeenCalledTimes(2);
  });

  test("throws error after too many retries", async () => {
    findOneMock.mockResolvedValue({ studentCode: "existing" });

    await expect(generateStudentCode()).rejects.toThrow(
      "Could not generate student code"
    );

    expect(findOneMock).toHaveBeenCalledTimes(10);
  });
});