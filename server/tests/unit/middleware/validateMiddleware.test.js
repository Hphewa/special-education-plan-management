import { describe, test, expect, jest } from "@jest/globals";
import { validate } from "../../../src/middleware/validateMiddleware.js";
import { body } from "express-validator";

const runValidation = async (req, validations) => {
  for (const validation of validations) {
    await validation.run(req);
  }
};

describe("validate middleware", () => {
  test("calls next when no validation errors", async () => {
    const req = { body: { email: "test@example.com" } };
    const res = { status: jest.fn().mockReturnThis() };
    const next = jest.fn();

    await runValidation(req, [
      body("email").isEmail().withMessage("Valid email required"),
    ]);

    validate(req, res, next);

    expect(next).toHaveBeenCalledWith();
  });

  test("passes error to next when validation fails", async () => {
    const req = { body: { email: "wrong-email" } };
    const res = { status: jest.fn().mockReturnThis() };
    const next = jest.fn();

    await runValidation(req, [
      body("email").isEmail().withMessage("Valid email required"),
    ]);

    validate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(next).toHaveBeenCalledWith(expect.any(Error));
    expect(next.mock.calls[0][0].message).toContain("Valid email required");
  });
});