import request from "supertest";
import app from "../../setup/testServer.js";
import Activity from "../../../src/models/activityModel.js";
import {
  buildAuthHeader,
  createAuthenticatedUser,
  createTestUser,
} from "../../setup/testHelpers.js";

function buildActivityPayload(overrides = {}) {
  return {
    title: "Phonics Practice",
    description: "Listen and repeat the sound.",
    steps: "Teacher says the sound and student repeats it.",
    type: "READING",
    requirements: [
      {
        label: "Practice for 10 minutes",
        mustDo: true,
        needsUpload: false,
        uploadTypes: [],
        uploadHint: "",
      },
    ],
    resources: [
      {
        kind: "LINK",
        url: "https://example.com/reading-guide",
        thumbnail: "https://example.com/thumb.jpg",
      },
    ],
    quiz: {
      questions: [],
    },
    ...overrides,
  };
}

describe("Activity API integration", () => {
  test("POST /api/activities creates a new activity for a teacher", async () => {
    const { token } = await createAuthenticatedUser({ role: "TEACHER" });

    const response = await request(app)
      .post("/api/activities")
      .set("Authorization", buildAuthHeader(token))
      .send(buildActivityPayload());

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.title).toBe("Phonics Practice");

    const saved = await Activity.findById(response.body.data._id);
    expect(saved).not.toBeNull();
  });

  test("POST /api/activities returns 400 when title is missing", async () => {
    const { token } = await createAuthenticatedUser({ role: "TEACHER" });

    const response = await request(app)
      .post("/api/activities")
      .set("Authorization", buildAuthHeader(token))
      .send(buildActivityPayload({ title: "" }));

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toMatch(/title is required/i);
  });

  test("GET /api/activities returns only active activities for teacher", async () => {
    const { user, token } = await createAuthenticatedUser({ role: "TEACHER" });

    await Activity.create({
      ...buildActivityPayload({ title: "Active Activity" }),
      createdByTeacherId: user._id,
      isActive: true,
    });

    await Activity.create({
      ...buildActivityPayload({ title: "Inactive Activity" }),
      createdByTeacherId: user._id,
      isActive: false,
    });

    const response = await request(app)
      .get("/api/activities")
      .set("Authorization", buildAuthHeader(token));

    expect(response.statusCode).toBe(200);
    expect(response.body.data.items).toHaveLength(1);
    expect(response.body.data.items[0].title).toBe("Active Activity");
  });

  test("PUT /api/activities/:id blocks another teacher from editing", async () => {
    const owner = await createTestUser({
      email: "owner@example.com",
      role: "TEACHER",
    });
    const otherTeacher = await createAuthenticatedUser({
      email: "other@example.com",
      role: "TEACHER",
    });

    const activity = await Activity.create({
      ...buildActivityPayload({ title: "Owner Activity" }),
      createdByTeacherId: owner._id,
      isActive: true,
    });

    const response = await request(app)
      .put(`/api/activities/${activity._id}`)
      .set("Authorization", buildAuthHeader(otherTeacher.token))
      .send(buildActivityPayload({ title: "Changed Title" }));

    expect(response.statusCode).toBe(403);
    expect(response.body.message).toMatch(/only edit your own activities/i);
  });
});
