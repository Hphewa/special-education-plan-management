import { describe, test, expect, jest, beforeEach } from "@jest/globals";

const findOneMock = jest.fn();

jest.unstable_mockModule("../../../src/models/userModel.js", () => ({
  default: {
    findOne: findOneMock,
  },
}));

const { generateUniqueUsername } = await import("../../../src/utils/username.js");

describe("generateUniqueUsername", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("generates ADMIN username with correct prefix", async () => {
    findOneMock.mockResolvedValue(null);

    const username = await generateUniqueUsername("ADMIN");
    expect(username.startsWith(`ADM-${new Date().getFullYear()}-`)).toBe(true);
  });

  test("generates TEACHER username with correct prefix", async () => {
    findOneMock.mockResolvedValue(null);

    const username = await generateUniqueUsername("TEACHER");
    expect(username.startsWith(`TCH-${new Date().getFullYear()}-`)).toBe(true);
  });

  test("retries when username already exists", async () => {
    findOneMock
      .mockResolvedValueOnce({ username: "existing" })
      .mockResolvedValueOnce(null);

    const username = await generateUniqueUsername("PARENT");
    expect(username.startsWith(`PAR-${new Date().getFullYear()}-`)).toBe(true);
    expect(findOneMock).toHaveBeenCalledTimes(2);
  });

  test("throws error after too many failed attempts", async () => {
    findOneMock.mockResolvedValue({ username: "existing" });

    await expect(generateUniqueUsername("ADMIN")).rejects.toThrow(
      "Could not generate unique username"
    );
  });
});