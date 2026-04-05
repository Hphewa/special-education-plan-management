import request from "supertest";
import bcrypt from "bcryptjs";
import { describe, test, expect, beforeAll, afterAll, beforeEach, jest } from "@jest/globals";
import { connectTestDB, clearTestDB, closeTestDB } from "../../helpers/testDb.js";
import User from "../../../src/models/userModel.js";

const sendEmailMock = jest.fn().mockResolvedValue(true);

jest.unstable_mockModule("../../../src/utils/mailer.js", () => ({
  sendAuthEmail: sendEmailMock,
  sendEmail: sendEmailMock,
  sendMeetingEmail: sendEmailMock,
}));

const { default: app } = await import("../../../src/app.js");

describe("Auth Routes Integration", () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
    jest.clearAllMocks();
  });

  test("POST /api/auth/login - logs in successfully", async () => {
    const passwordHash = await bcrypt.hash("Admin123@", 10);

    await User.create({
      username: "ADM-2026-AAAA",
      fullName: "Admin User",
      email: "admin@test.com",
      passwordHash,
      role: "ADMIN",
      isActive: true,
    });

    const res = await request(app).post("/api/auth/login").send({
      email: "admin@test.com",
      password: "Admin123@",
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe("admin@test.com");
  });

  test("POST /api/auth/login - fails for wrong password", async () => {
    const passwordHash = await bcrypt.hash("Admin123@", 10);

    await User.create({
      username: "ADM-2026-BBBB",
      fullName: "Admin User",
      email: "admin@test.com",
      passwordHash,
      role: "ADMIN",
      isActive: true,
    });

    const res = await request(app).post("/api/auth/login").send({
      email: "admin@test.com",
      password: "Wrong123@",
    });

    expect(res.statusCode).toBe(401);
  });

  test("POST /api/auth/forgot-password - always returns generic message", async () => {
    await User.create({
      username: "TCH-2026-CCCC",
      fullName: "Teacher User",
      email: "teacher@test.com",
      passwordHash: await bcrypt.hash("Teacher123@", 10),
      role: "TEACHER",
      isActive: true,
    });

    const res = await request(app).post("/api/auth/forgot-password").send({
      email: "teacher@test.com",
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("If the email exists, a reset link was sent.");
    expect(sendEmailMock).toHaveBeenCalled();
  });

  test("POST /api/auth/reset-password - resets password with valid token", async () => {
    const crypto = await import("crypto");
    const rawToken = "raw-reset-token";
    const tokenHash = crypto.default.createHash("sha256").update(rawToken).digest("hex");

    const user = await User.create({
      username: "PAR-2026-DDDD",
      fullName: "Parent User",
      email: "parent@test.com",
      passwordHash: await bcrypt.hash("Parent123@", 10),
      role: "PARENT",
      isActive: true,
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });

    const res = await request(app).post("/api/auth/reset-password").send({
      email: user.email,
      token: rawToken,
      newPassword: "NewParent123@",
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("Password reset successful");

    const updatedUser = await User.findById(user._id);
    const ok = await bcrypt.compare("NewParent123@", updatedUser.passwordHash);
    expect(ok).toBe(true);
    expect(updatedUser.resetPasswordTokenHash).toBeNull();
  });
});