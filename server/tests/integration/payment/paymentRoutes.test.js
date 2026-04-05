// tests/integration/payment/paymentRoutes.test.js
import request from "supertest";
import { describe, test, expect, beforeAll, afterAll, beforeEach } from "@jest/globals";
import { connectTestDB, clearTestDB, disconnectTestDB } from "../../helpers/testDb.js";
import { createTestApp } from "../../helpers/testApp.js";
import { createToken } from "../../helpers/testAuth.js";
import User from "../../../src/models/userModel.js";
import Student from "../../../src/models/studentModel.js";

const app = createTestApp();

const buildStudent = ({ teacherId, parentId }) => ({
  studentCode: "STD-2026-AA11",
  fullName: "Kamal Perera",
  dob: new Date("2016-05-10"),
  gender: "MALE",
  studentClass: "Grade 3",
  assignedTeacher: teacherId,
  parentInfo: {
    parentUser: parentId,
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
});

describe("Payment Routes Integration", () => {
  let admin;
  let teacher;
  let parent;
  let otherParent;

  let adminToken;
  let parentToken;
  let otherParentToken;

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

    parent = await User.create({
      username: "parent1",
      fullName: "Parent One",
      email: "parent1@test.com",
      passwordHash: "hashed",
      role: "PARENT",
      isActive: true,
    });

    otherParent = await User.create({
      username: "parent2",
      fullName: "Parent Two",
      email: "parent2@test.com",
      passwordHash: "hashed",
      role: "PARENT",
      isActive: true,
    });

    adminToken = createToken(admin);
    parentToken = createToken(parent);
    otherParentToken = createToken(otherParent);
  });

  test("PARENT can upload payment slip for own child", async () => {
    const student = await Student.create(
      buildStudent({ teacherId: teacher._id, parentId: parent._id })
    );

    const res = await request(app)
      .post(`/api/payments/students/${student._id}/slip`)
      .set("Authorization", `Bearer ${parentToken}`)
      .attach("slip", Buffer.from("dummy slip content"), "payment-slip.pdf");

    expect(res.statusCode).toBe(200);
    expect(res.body.message).toBe("Slip uploaded. Waiting for admin approval");
    expect(res.body.student.paymentMethod).toBe("SLIP");
    expect(res.body.student.paymentStatus).toBe("PENDING_APPROVAL");
    expect(res.body.student.enrolmentStatus).toBe("PENDING");
  });

  test("Another parent cannot upload slip for unrelated child", async () => {
    const student = await Student.create(
      buildStudent({ teacherId: teacher._id, parentId: parent._id })
    );

    const res = await request(app)
      .post(`/api/payments/students/${student._id}/slip`)
      .set("Authorization", `Bearer ${otherParentToken}`)
      .attach("slip", Buffer.from("dummy slip content"), "payment-slip.pdf");

    expect(res.statusCode).toBe(403);
    expect(res.body.message).toBe("You do not have permission to do that.");
  });

  test("ADMIN can approve pending slip", async () => {
    const student = await Student.create({
      ...buildStudent({ teacherId: teacher._id, parentId: parent._id }),
      paymentMethod: "SLIP",
      paymentStatus: "PENDING_APPROVAL",
      enrolmentStatus: "PENDING",
    });

    const res = await request(app)
      .put(`/api/payments/students/${student._id}/approve`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.student.paymentStatus).toBe("APPROVED");
    expect(res.body.student.enrolmentStatus).toBe("ACTIVE");
  });

  test("ADMIN can reject pending slip", async () => {
    const student = await Student.create({
      ...buildStudent({ teacherId: teacher._id, parentId: parent._id }),
      paymentMethod: "SLIP",
      paymentStatus: "PENDING_APPROVAL",
      enrolmentStatus: "PENDING",
    });

    const res = await request(app)
      .put(`/api/payments/students/${student._id}/reject`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.student.paymentStatus).toBe("REJECTED");
    expect(res.body.student.enrolmentStatus).toBe("PENDING");
  });

  test("approve fails when payment is not pending approval", async () => {
    const student = await Student.create({
      ...buildStudent({ teacherId: teacher._id, parentId: parent._id }),
      paymentStatus: "NOT_PAID",
    });

    const res = await request(app)
      .put(`/api/payments/students/${student._id}/approve`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toBe("This payment is not waiting for approval.");
  });
});