import request from "supertest";
import bcrypt from "bcryptjs";
import { describe, test, expect, beforeAll, afterAll, beforeEach, jest } from "@jest/globals";
import { connectTestDB, clearTestDB, closeTestDB } from "../../helpers/testDb.js";
import User from "../../../src/models/userModel.js";
import Student from "../../../src/models/studentModel.js";
import { signToken } from "../../../src/utils/jwt.js";

const sendEmailMock = jest.fn().mockResolvedValue(true);

jest.unstable_mockModule("../../../src/utils/mailer.js", () => ({
  sendAuthEmail: sendEmailMock,
  sendEmail: sendEmailMock,
  sendMeetingEmail: sendEmailMock,
}));

const { default: app } = await import("../../../src/app.js");

describe("User Routes Integration", () => {
  let admin;
  let adminToken;

  beforeAll(async () => {
    await connectTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
    jest.clearAllMocks();

    admin = await User.create({
      username: "ADM-2026-TEST",
      fullName: "System Admin",
      email: "admin@test.com",
      passwordHash: await bcrypt.hash("Admin123@", 10),
      role: "ADMIN",
      isActive: true,
    });

    adminToken = signToken({ id: admin._id, role: admin.role });
  });

  test("GET /api/users - admin can list users", async () => {
    await User.create({
      username: "TCH-2026-AAAA",
      fullName: "Teacher One",
      email: "teacher1@test.com",
      passwordHash: await bcrypt.hash("Teacher123@", 10),
      role: "TEACHER",
      isActive: true,
    });

    const res = await request(app)
      .get("/api/users")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.items.length).toBeGreaterThan(0);
    expect(res.body.total).toBeGreaterThan(0);
  });

  test("POST /api/users - admin can create user", async () => {
    const res = await request(app)
      .post("/api/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        fullName: "New Teacher",
        email: "newteacher@test.com",
        password: "Teacher123@",
        role: "TEACHER",
        phone: "0771234567",
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.email).toBe("newteacher@test.com");
    expect(res.body.role).toBe("TEACHER");
    expect(res.body.username).toBeDefined();
    expect(sendEmailMock).toHaveBeenCalled();
  });

  test("POST /api/users - rejects duplicate email", async () => {
    await User.create({
      username: "PAR-2026-AAAA",
      fullName: "Parent Existing",
      email: "parent@test.com",
      passwordHash: await bcrypt.hash("Parent123@", 10),
      role: "PARENT",
      isActive: true,
    });

    const res = await request(app)
      .post("/api/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        fullName: "Another Parent",
        email: "parent@test.com",
        password: "Parent123@",
        role: "PARENT",
        phone: "0771234567",
      });

    expect(res.statusCode).toBe(409);
  });

  test("GET /api/users/:id - returns one user", async () => {
    const teacher = await User.create({
      username: "TCH-2026-BBBB",
      fullName: "Teacher Two",
      email: "teacher2@test.com",
      passwordHash: await bcrypt.hash("Teacher123@", 10),
      role: "TEACHER",
      isActive: true,
    });

    const res = await request(app)
      .get(`/api/users/${teacher._id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.email).toBe("teacher2@test.com");
  });

  test("PUT /api/users/:id - updates user", async () => {
    const parent = await User.create({
      username: "PAR-2026-BBBB",
      fullName: "Parent Two",
      email: "parent2@test.com",
      passwordHash: await bcrypt.hash("Parent123@", 10),
      role: "PARENT",
      isActive: true,
    });

    const res = await request(app)
      .put(`/api/users/${parent._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        fullName: "Updated Parent",
        phone: "0712345678",
        isActive: false,
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.fullName).toBe("Updated Parent");
    expect(res.body.phone).toBe("0712345678");
    expect(res.body.isActive).toBe(false);
  });

  test("PUT /api/users/:id/reset-password - admin resets password", async () => {
    const teacher = await User.create({
      username: "TCH-2026-CCCC",
      fullName: "Teacher Three",
      email: "teacher3@test.com",
      passwordHash: await bcrypt.hash("Teacher123@", 10),
      role: "TEACHER",
      isActive: true,
    });

    const res = await request(app)
      .put(`/api/users/${teacher._id}/reset-password`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        newPassword: "NewTeacher123@",
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("Password updated");

    const updatedUser = await User.findById(teacher._id);
    const ok = await bcrypt.compare("NewTeacher123@", updatedUser.passwordHash);
    expect(ok).toBe(true);
    expect(sendEmailMock).toHaveBeenCalled();
  });

  test("DELETE /api/users/:id - deletes non-linked parent", async () => {
    const parent = await User.create({
      username: "PAR-2026-CCCC",
      fullName: "Parent Three",
      email: "parent3@test.com",
      passwordHash: await bcrypt.hash("Parent123@", 10),
      role: "PARENT",
      isActive: true,
    });

    const res = await request(app)
      .delete(`/api/users/${parent._id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toContain("PARENT deleted");
  });

  test("DELETE /api/users/:id - cannot delete ADMIN", async () => {
    const res = await request(app)
      .delete(`/api/users/${admin._id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(400);
  });

  test("DELETE /api/users/:id - cannot delete linked teacher/parent", async () => {
    const teacher = await User.create({
      username: "TCH-2026-DDDD",
      fullName: "Linked Teacher",
      email: "linkedteacher@test.com",
      passwordHash: await bcrypt.hash("Teacher123@", 10),
      role: "TEACHER",
      isActive: true,
    });

    const parent = await User.create({
      username: "PAR-2026-LINK",
      fullName: "Linked Parent",
      email: "linkedparent@test.com",
      passwordHash: await bcrypt.hash("Parent123@", 10),
      role: "PARENT",
      isActive: true,
    });

    await Student.create({
      studentCode: "STD-2026-T001",
      fullName: "Test Student",
      dob: new Date("2018-01-01"),
      gender: "MALE",
      studentClass: "Grade 3-A",
      assignedTeacher: teacher._id,
      parentInfo: {
        parentUser: parent._id,
        name: "Parent Name",
        phone: "0771234567",
        email: "linkedparent@test.com",
        nic: "200012345678",
        job: "Engineer",
        address: "Colombo",
      },
      category: "OTHER",
      categoryOther: "Learning Support Need",
      primaryChallenges: "Needs help with concentration and communication",
      strengths: "Good memory and drawing skills",
    });

    const res = await request(app)
      .delete(`/api/users/${teacher._id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(400);
    expect(res.body.message || res.text).toContain("cannot be deleted");
  });

  test("GET /api/users - non-admin cannot access", async () => {
    const teacher = await User.create({
      username: "TCH-2026-EEEE",
      fullName: "Teacher Role",
      email: "roleteacher@test.com",
      passwordHash: await bcrypt.hash("Teacher123@", 10),
      role: "TEACHER",
      isActive: true,
    });

    const teacherToken = signToken({ id: teacher._id, role: teacher.role });

    const res = await request(app)
      .get("/api/users")
      .set("Authorization", `Bearer ${teacherToken}`);

    expect(res.statusCode).toBe(403);
  });
});