// tests/unit/middleware/validateObjectId.test.js
import { describe, expect, test, jest } from "@jest/globals";
import mongoose from "mongoose";
import { validateObjectId } from "../../../src/middleware/validateObjectId.js";

describe("validateObjectId middleware", () => {
  test("calls next for valid param id", () => {
    const validId = new mongoose.Types.ObjectId().toString();

    const req = {
      params: { id: validId },
    };
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    const next = jest.fn();

    validateObjectId("id", "params")(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  test("returns 400 for invalid param id", () => {
    const req = {
      params: { id: "123" },
    };
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    const next = jest.fn();

    validateObjectId("id", "params")(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: "Invalid id" });
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 400 for invalid body id", () => {
    const req = {
      body: { studentId: "wrong-id" },
    };
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    const next = jest.fn();

    validateObjectId("studentId", "body")(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: "Invalid studentId" });
  });
});