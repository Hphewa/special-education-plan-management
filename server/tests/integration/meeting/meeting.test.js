import request from "supertest";
import app from "../../../src/app.js";
import User from "../../../src/models/userModel.js";
import Student from "../../../src/models/studentModel.js";
import Meeting from "../../../src/models/meetingModel.js";
import { signToken } from "../../../src/utils/jwt.js";
import { connectTestDB, clearTestDB, closeTestDB } from "../../helpers/testDb.js";

describe("Meeting Integration Tests", () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  afterAll(async () => {
    await closeTestDB();
  });

  beforeEach(async () => {
    await clearTestDB();
  });

  async function createTeacher() {
    const teacher = await User.create({
      username: "teacher.integration",
      fullName: "Meeting Teacher",
      email: "teacher.meeting@example.org",
      passwordHash: "hashed-password",
      role: "TEACHER",
      phone: "0711111111",
      isActive: true,
    });

    return teacher;
  }

  async function createParent() {
    const parent = await User.create({
      username: "parent.integration",
      fullName: "Meeting Parent",
      email: "parent.meeting@example.org",
      passwordHash: "hashed-password",
      role: "PARENT",
      phone: "0722222222",
      isActive: true,
    });

    return parent;
  }

  async function createStudent({ teacherId, parentId }) {
    return Student.create({
      studentCode: `STD-${Date.now()}`,
      fullName: "Integration Student",
      dob: new Date("2018-06-15"),
      gender: "MALE",
      studentClass: "Grade 3-A",
      assignedTeacher: teacherId,
      parentInfo: {
        parentUser: parentId,
        name: "Meeting Parent",
        phone: "0722222222",
        email: "parent.meeting@example.org",
        nic: "200012345678",
        job: "Engineer",
        address: "Colombo",
      },
      category: "SPECIFIC_LEARNING_DISABILITIES",
      primaryChallenges: "Needs reading support",
      strengths: "Creative thinking",
      profileExtensions: {
        readingLevel: "Beginner",
      },
    });
  }

  it("should create a meeting via API", async () => {
    const teacher = await createTeacher();
    const parent = await createParent();
    const student = await createStudent({
      teacherId: teacher._id,
      parentId: parent._id,
    });
    const token = signToken({ id: teacher._id });

    const res = await request(app)
      .post("/api/meetings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Integration Meeting",
        meetingType: "PARENT_CONSULTATION",
        students: [String(student._id)],
        startAt: "2026-05-01T09:00:00.000Z",
        endAt: "2026-05-01T10:00:00.000Z",
        platform: "GOOGLE_MEET",
        meetingLink: "https://meet.google.com/abc-defg-hij",
        reminderOption: "NONE",
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.title).toBe("Integration Meeting");
    expect(res.body.meetingType).toBe("PARENT_CONSULTATION");
    expect(res.body.students).toHaveLength(1);
  });

  it("should list meetings created by the authenticated teacher", async () => {
    const teacher = await createTeacher();
    const token = signToken({ id: teacher._id });

    await Meeting.create({
      title: "Listed Meeting",
      meetingType: "THERAPY_SESSION",
      createdBy: teacher._id,
      students: [],
      parentUsers: [],
      startAt: new Date("2026-05-10T09:00:00.000Z"),
      endAt: new Date("2026-05-10T10:00:00.000Z"),
      platform: "ZOOM",
      meetingLink: "https://zoom.us/j/1234567890",
      reminderOption: "NONE",
    });

    const res = await request(app)
      .get("/api/meetings")
      .set("Authorization", `Bearer ${token}`);

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].title).toBe("Listed Meeting");
  });

  it("should reject meeting creation without authentication", async () => {
    const res = await request(app).post("/api/meetings").send({
      title: "Unauthorized Meeting",
      meetingType: "PARENT_CONSULTATION",
      students: [],
      startAt: "2026-05-01T09:00:00.000Z",
      endAt: "2026-05-01T10:00:00.000Z",
      platform: "GOOGLE_MEET",
    });

    expect(res.statusCode).toBe(401);
  });

  it("should reject invalid payload data", async () => {
    const teacher = await createTeacher();
    const token = signToken({ id: teacher._id });

    const res = await request(app)
      .post("/api/meetings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "",
        meetingType: "PARENT_CONSULTATION",
        students: [],
        startAt: "invalid-date",
        endAt: "2026-05-01T10:00:00.000Z",
        platform: "INVALID_PLATFORM",
      });

    expect(res.statusCode).toBe(400);
  });
});
