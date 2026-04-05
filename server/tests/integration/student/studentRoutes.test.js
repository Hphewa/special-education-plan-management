// tests/integration/student/studentRoutes.test.js
import request from "supertest";
import { describe, test, expect, beforeAll, afterAll, beforeEach } from "@jest/globals";
import { connectTestDB, clearTestDB, disconnectTestDB } from "../../helpers/testDb.js";
import { createTestApp } from "../../helpers/testApp.js";
import { createToken } from "../../helpers/testAuth.js";
import User from "../../../src/models/userModel.js";
import Student from "../../../src/models/studentModel.js";

const app = createTestApp();

const buildStudentPayload = ({ teacherId, parentId, overrides = {} }) => ({
  fullName: "Kamal Perera",
  dob: "2016-05-10",
  gender: "MALE",
  studentClass: "Grade 3",
  assignedTeacher: teacherId.toString(),
  parentInfo: {
    parentUser: parentId.toString(),
    name: "Nimali Perera",
    phone: "0771234567",
    email: "parent@example.com",
    nic: "200012345678",
    job: "Teacher",
    address: "Colombo",
  },
  category: "OTHER",
  categoryOther: "Special support needed",
  primaryChallenges: "Reading difficulty",
  strengths: "Drawing",
  termFeeAmount: 5000,
  ...overrides,
});

describe("Student Routes Integration", () => {
  let admin;
  let teacher;
  let teacher2;
  let parent;
  let parent2;

  let adminToken;
  let teacherToken;
  let teacher2Token;
  let parentToken;
  let parent2Token;

  beforeAll(async () => {
    await connectTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();

    admin = await User.create({
      username: "admin1",
      fullName: "Admin User",
      email: "admin@test.com",
      passwordHash: "hashed",
      role: "ADMIN",
      isActive: true,
    });

    teacher = await User.create({
      username: "teacher1",
      fullName: "Teacher One",
      email: "teacher1@test.com",
      passwordHash: "hashed",
      role: "TEACHER",
      isActive: true,
    });

    teacher2 = await User.create({
      username: "teacher2",
      fullName: "Teacher Two",
      email: "teacher2@test.com",
      passwordHash: "hashed",
      role: "TEACHER",
      isActive: true,
    });

    parent = await User.create({
      username: "parent1",
      fullName: "Parent One",
      email: "parent1@test.com",
      passwordHash: "hashed",
      role: "PARENT",
      isActive: true,
    });

    parent2 = await User.create({
      username: "parent2",
      fullName: "Parent Two",
      email: "parent2@test.com",
      passwordHash: "hashed",
      role: "PARENT",
      isActive: true,
    });

    adminToken = createToken(admin);
    teacherToken = createToken(teacher);
    teacher2Token = createToken(teacher2);
    parentToken = createToken(parent);
    parent2Token = createToken(parent2);
  });

  test("ADMIN can create a student", async () => {
    const payload = buildStudentPayload({
      teacherId: teacher._id,
      parentId: parent._id,
    });

    const res = await request(app)
      .post("/api/students")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(payload);

    expect(res.statusCode).toBe(201);
    expect(res.body.fullName).toBe("Kamal Perera");
    expect(res.body.studentCode).toMatch(/^STD-\d{4}-[A-Z0-9]{4}$/);
    expect(res.body.enrolmentStatus).toBe("PENDING");
  });

  test("TEACHER cannot create a student", async () => {
    const payload = buildStudentPayload({
      teacherId: teacher._id,
      parentId: parent._id,
    });

    const res = await request(app)
      .post("/api/students")
      .set("Authorization", `Bearer ${teacherToken}`)
      .send(payload);

    expect(res.statusCode).toBe(403);
    expect(res.body.message).toBe("Forbidden: insufficient role");
  });

  test("ADMIN can list all students", async () => {
    await Student.create([
      {
        studentCode: "STD-2026-AA11",
        ...buildStudentPayload({ teacherId: teacher._id, parentId: parent._id }),
      },
      {
        studentCode: "STD-2026-BB22",
        ...buildStudentPayload({
          teacherId: teacher2._id,
          parentId: parent2._id,
          overrides: { fullName: "Student Two" },
        }),
      },
    ]);

    const res = await request(app)
      .get("/api/students")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.length).toBe(2);
  });

  test("TEACHER sees only assigned students", async () => {
    await Student.create([
      {
        studentCode: "STD-2026-AA11",
        ...buildStudentPayload({ teacherId: teacher._id, parentId: parent._id }),
      },
      {
        studentCode: "STD-2026-BB22",
        ...buildStudentPayload({
          teacherId: teacher2._id,
          parentId: parent2._id,
          overrides: { fullName: "Student Two" },
        }),
      },
    ]);

    const res = await request(app)
      .get("/api/students/my/teacher")
      .set("Authorization", `Bearer ${teacherToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].assignedTeacher._id.toString()).toBe(teacher._id.toString());
  });

  test("PARENT sees only own child", async () => {
    await Student.create([
      {
        studentCode: "STD-2026-AA11",
        ...buildStudentPayload({ teacherId: teacher._id, parentId: parent._id }),
      },
      {
        studentCode: "STD-2026-BB22",
        ...buildStudentPayload({
          teacherId: teacher2._id,
          parentId: parent2._id,
          overrides: { fullName: "Student Two" },
        }),
      },
    ]);

    const res = await request(app)
      .get("/api/students/my/parent")
      .set("Authorization", `Bearer ${parentToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].parentInfo.parentUser._id.toString()).toBe(parent._id.toString());
  });

  test("ADMIN can get student by id", async () => {
    const student = await Student.create({
      studentCode: "STD-2026-AA11",
      ...buildStudentPayload({ teacherId: teacher._id, parentId: parent._id }),
    });

    const res = await request(app)
      .get(`/api/students/${student._id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body._id.toString()).toBe(student._id.toString());
  });

  test("Assigned TEACHER can get student by id", async () => {
    const student = await Student.create({
      studentCode: "STD-2026-AA11",
      ...buildStudentPayload({ teacherId: teacher._id, parentId: parent._id }),
    });

    const res = await request(app)
      .get(`/api/students/${student._id}`)
      .set("Authorization", `Bearer ${teacherToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.fullName).toBe("Kamal Perera");
  });

  test("Linked PARENT can get student by id", async () => {
    const student = await Student.create({
      studentCode: "STD-2026-AA11",
      ...buildStudentPayload({ teacherId: teacher._id, parentId: parent._id }),
    });

    const res = await request(app)
      .get(`/api/students/${student._id}`)
      .set("Authorization", `Bearer ${parentToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.fullName).toBe("Kamal Perera");
  });

  test("Unrelated PARENT cannot get student by id", async () => {
    const student = await Student.create({
      studentCode: "STD-2026-AA11",
      ...buildStudentPayload({ teacherId: teacher._id, parentId: parent._id }),
    });

    const res = await request(app)
      .get(`/api/students/${student._id}`)
      .set("Authorization", `Bearer ${parent2Token}`);

    expect(res.statusCode).toBe(403);
    expect(res.body.message).toBe("Forbidden");
  });

  test("ADMIN can update a student", async () => {
    const student = await Student.create({
      studentCode: "STD-2026-AA11",
      ...buildStudentPayload({ teacherId: teacher._id, parentId: parent._id }),
    });

    const res = await request(app)
      .put(`/api/students/${student._id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        fullName: "Updated Student",
        studentClass: "Grade 4",
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.fullName).toBe("Updated Student");
    expect(res.body.studentClass).toBe("Grade 4");
  });

  test("ADMIN can delete a student", async () => {
    const student = await Student.create({
      studentCode: "STD-2026-AA11",
      ...buildStudentPayload({ teacherId: teacher._id, parentId: parent._id }),
    });

    const res = await request(app)
      .delete(`/api/students/${student._id}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("Student deleted");

    const stillExists = await Student.findById(student._id);
    expect(stillExists).toBeNull();
  });

  test("create student fails for future DOB", async () => {
    const payload = buildStudentPayload({
      teacherId: teacher._id,
      parentId: parent._id,
      overrides: { dob: "2099-01-01" },
    });

    const res = await request(app)
      .post("/api/students")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(payload);

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toContain("future");
  });
});