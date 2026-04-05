import { describe, test, expect, jest, beforeEach } from "@jest/globals";

const verifyMock = jest.fn();
const findByIdMock = jest.fn();

jest.unstable_mockModule("jsonwebtoken", () => ({
  default: {
    verify: verifyMock,
  },
}));

jest.unstable_mockModule("../../../src/models/userModel.js", () => ({
  default: {
    findById: findByIdMock,
  },
}));

const { protect } = await import("../../../src/middleware/authMiddleware.js");

describe("protect middleware", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("sets req.user and calls next for valid token", async () => {
    const req = {
      headers: {
        authorization: "Bearer validtoken",
      },
    };

    const res = {
      status: jest.fn().mockReturnThis(),
    };

    const next = jest.fn();

    verifyMock.mockReturnValue({ id: "user123" });
    findByIdMock.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        _id: "user123",
        role: "ADMIN",
        isActive: true,
      }),
    });

    await protect(req, res, next);

    expect(req.user).toBeDefined();
    expect(req.user._id).toBe("user123");
    expect(next).toHaveBeenCalledWith();
  });

  test("returns 401 when no token", async () => {
    const req = { headers: {} };
    const res = {
      status: jest.fn().mockReturnThis(),
    };
    const next = jest.fn();

    await protect(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).toHaveBeenCalledWith(expect.any(Error));
  });

  test("returns 401 when token is invalid", async () => {
    const req = {
      headers: {
        authorization: "Bearer badtoken",
      },
    };

    const res = {
      status: jest.fn().mockReturnThis(),
    };
    const next = jest.fn();

    verifyMock.mockImplementation(() => {
      throw new Error("bad token");
    });

    await protect(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).toHaveBeenCalledWith(expect.any(Error));
    expect(next.mock.calls[0][0].message).toBe(
      "Your session has expired. Please sign in again."
    );
  });
});