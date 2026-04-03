import express from "express";
import { body } from "express-validator";
import mongoose from "mongoose";
import { protect } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import {
  createMeeting,
  listMeetings,
  getMeetingById,
  updateMeeting,
  deleteMeeting,
  getParentMeetingOverview,
  addMeetingRecording, //  NEW
  deleteMeetingRecording,
} from "../controllers/meetingController.js";

const router = express.Router();
router.use(protect);

// helpers
const isObjectId = (v) => mongoose.Types.ObjectId.isValid(String(v));

const validateLinkForPlatform = (platform, link) => {
  if (!link) return true;

  let u;
  try {
    u = new URL(link);
  } catch {
    return false;
  }

  if (!["http:", "https:"].includes(u.protocol)) return false;

  const host = u.hostname.toLowerCase();
  const path = u.pathname;

  if (platform === "GOOGLE_MEET") {
    if (host !== "meet.google.com") return false;
    return /^\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/.test(path);
  }

  if (platform === "ZOOM") {
    const isZoomHost =
      host === "zoom.us" ||
      host.endsWith(".zoom.us") ||
      host === "zoom.com" ||
      host.endsWith(".zoom.com");

    if (!isZoomHost) return false;
    return /^\/j\/\d{9,12}$/.test(path);
  }

  if (platform === "TEAMS") {
    const isTeamsHost =
      host === "teams.microsoft.com" || host === "meet.teams.microsoft.com";

    if (!isTeamsHost) return false;
    return /^\/l\/meetup-join\/.+/.test(path) || path.length > 1;
  }

  return true;
};

// LIST
router.get("/", allowRoles("ADMIN", "TEACHER", "PARENT"), listMeetings);

// Parent overview
router.get("/my/parent", allowRoles("PARENT"), getParentMeetingOverview);

// CREATE
router.post(
  "/",
  allowRoles("ADMIN", "TEACHER"),
  [
    body("title").trim().notEmpty().withMessage("Meeting title required"),

    body("meetingType")
      .isIn([
        "SCHOOL_PARENT_MEETING",
        "REVIEW",
        "ONLINE_TEACHING",
        "THERAPY_SESSION",
        "PARENT_CONSULTATION",
      ])
      .withMessage("Invalid meeting type"),

    body("students")
      .isArray({ min: 1 })
      .withMessage("Students array required")
      .custom((arr, { req }) => {
        if (!Array.isArray(arr) || arr.length === 0) return false;

        const isAll = arr.length === 1 && String(arr[0]).toUpperCase() === "ALL";

        if (req.user?.role === "ADMIN") return isAll;
        if (req.user?.role === "TEACHER") return arr.every((id) => isObjectId(id));

        return false;
      })
      .withMessage(
        "ADMIN must send students as ['ALL']. TEACHER must send an array of valid student IDs."
      ),

    body("startAt")
      .notEmpty()
      .withMessage("startAt required (ISO date)")
      .isISO8601()
      .withMessage("startAt must be a valid ISO date"),

    body("endAt")
      .notEmpty()
      .withMessage("endAt required (ISO date)")
      .isISO8601()
      .withMessage("endAt must be a valid ISO date"),

    body("platform")
      .isIn(["ZOOM", "TEAMS", "GOOGLE_MEET"])
      .withMessage("Invalid platform"),

    body("meetingLink")
      .optional({ nullable: true, checkFalsy: true })
      .isURL()
      .withMessage("meetingLink must be a valid URL")
      .custom((link, { req }) => validateLinkForPlatform(req.body.platform, link))
      .withMessage("Meeting link is invalid for the selected platform"),

    body("reminderOption")
      .optional()
      .isIn(["NONE", "BEFORE_24H", "BEFORE_1H"])
      .withMessage("Invalid reminder option"),

    body("agendaNotes")
      .optional()
      .isLength({ max: 1000 })
      .withMessage("agendaNotes too long (max 1000)"),

    body("objectives")
      .optional()
      .isLength({ max: 500 })
      .withMessage("objectives too long (max 500)"),

    body("reviewLinks").optional().isArray().withMessage("reviewLinks must be an array"),
  ],
  validate,
  createMeeting
);

// GET ONE
router.get("/:id", allowRoles("ADMIN", "TEACHER", "PARENT"), getMeetingById);

// UPDATE
router.put(
  "/:id",
  allowRoles("ADMIN", "TEACHER"),
  [
    body("meetingType")
      .optional()
      .isIn([
        "SCHOOL_PARENT_MEETING",
        "REVIEW",
        "ONLINE_TEACHING",
        "THERAPY_SESSION",
        "PARENT_CONSULTATION",
      ])
      .withMessage("Invalid meeting type"),

    body("platform")
      .optional()
      .isIn(["ZOOM", "TEAMS", "GOOGLE_MEET"])
      .withMessage("Invalid platform"),

    body("startAt").optional().isISO8601().withMessage("startAt must be a valid ISO date"),
    body("endAt").optional().isISO8601().withMessage("endAt must be a valid ISO date"),

    body("meetingLink")
      .optional({ nullable: true, checkFalsy: true })
      .isURL()
      .withMessage("meetingLink must be a valid URL")
      .custom((link, { req }) => {
        if (req.body.platform) return validateLinkForPlatform(req.body.platform, link);
        return true;
      })
      .withMessage("Meeting link is invalid for the selected platform"),

    body("reminderOption")
      .optional()
      .isIn(["NONE", "BEFORE_24H", "BEFORE_1H"])
      .withMessage("Invalid reminder option"),

    body("agendaNotes")
      .optional()
      .isLength({ max: 1000 })
      .withMessage("agendaNotes too long (max 1000)"),

    body("objectives")
      .optional()
      .isLength({ max: 500 })
      .withMessage("objectives too long (max 500)"),

    body("reviewLinks").optional().isArray().withMessage("reviewLinks must be an array"),
  ],
  validate,
  updateMeeting
);

/**
 *  NEW: Add recording link
 * PUT /api/meetings/:id/recording
 * Admin/Teacher only
 */
router.put(
  "/:id/recording",
  allowRoles("ADMIN", "TEACHER"),
  [
    body("recordingUrl")
      .notEmpty()
      .withMessage("recordingUrl is required")
      .isURL()
      .withMessage("recordingUrl must be a valid URL"),
    body("recordingTitle")
      .optional({ nullable: true, checkFalsy: true })
      .isLength({ max: 200 })
      .withMessage("recordingTitle too long (max 200)"),
    body("recordingNotes")
      .optional({ nullable: true, checkFalsy: true })
      .isLength({ max: 1000 })
      .withMessage("recordingNotes too long (max 1000)"),
  ],
  validate,
  addMeetingRecording
);

router.delete("/:id/recording", allowRoles("ADMIN", "TEACHER"), deleteMeetingRecording);

// DELETE
router.delete("/:id", allowRoles("ADMIN", "TEACHER"), deleteMeeting);

export default router;
