import { describe, test, expect, jest } from "@jest/globals";
import { allowRoles } from "../../../src/middleware/roleMiddleware.js";

describe("allowRoles middleware", () => {
  test("calls next when user role is allowed", () => {
    const req = { user: { role: "ADMIN" } };
    const res = {
      status: jest.fn().mockReturnThis(),
    };
    const next = jest.fn();

    allowRoles("ADMIN", "TEACHER")(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  test("throws error when user role is not allowed", () => {
    const req = { user: { role: "PARENT" } };
    const res = {
      status: jest.fn().mockReturnThis(),
    };
    const next = jest.fn();

    expect(() => allowRoles("ADMIN", "TEACHER")(req, res, next)).toThrow(
      "Forbidden: insufficient role"
    );

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  test("throws error when no user exists", () => {
    const req = {};
    const res = {
      status: jest.fn().mockReturnThis(),
    };
    const next = jest.fn();

    expect(() => allowRoles("ADMIN")(req, res, next)).toThrow(
      "Forbidden: insufficient role"
    );

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });
});