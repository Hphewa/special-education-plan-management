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
  cancelMeeting,
  getParentMeetingOverview,
} from "../controllers/meetingController.js";

const router = express.Router();
router.use(protect);

// helpers
const isObjectId = (v) => mongoose.Types.ObjectId.isValid(String(v));

const hostMatches = (host, allowedHosts) => {
  const h = String(host || "").toLowerCase();
  return allowedHosts.some((a) => h === a || h.endsWith(`.${a}`));
};

const validateLinkForPlatform = (platform, link) => {
  if (!link) return true;

  let u;
  try {
    u = new URL(link);
  } catch {
    return false;
  }

  const host = u.hostname.toLowerCase();

  if (platform === "ZOOM") return hostMatches(host, ["zoom.us", "zoom.com"]);
  if (platform === "GOOGLE_MEET") return hostMatches(host, ["meet.google.com"]);
  if (platform === "TEAMS")
    return hostMatches(host, ["teams.microsoft.com", "meet.teams.microsoft.com"]);

  return true;
};

// LIST (Admin/Teacher/Parent)
router.get("/", allowRoles("ADMIN", "TEACHER", "PARENT"), listMeetings);

// PARENT overview (optional API)
router.get("/my/parent", allowRoles("PARENT"), getParentMeetingOverview);

// CREATE (Admin/Teacher)
router.post(
  "/",
  allowRoles("ADMIN", "TEACHER"),
  [
    body("title").trim().notEmpty().withMessage("Meeting title required"),

    body("meetingType")
      .isIn([
        "PARENT_MEETING",
        "REVIEW",
        "ONLINE_TEACHING",
        "THERAPY_SESSION",
        "PARENT_CONSULTATION",
      ])
      .withMessage("Invalid meeting type"),

    // ✅ ADMIN must be ONLY ["ALL"] ; TEACHER must be only ObjectIds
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
      .withMessage("Meeting link domain does not match selected platform"),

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

// UPDATE (Admin/Teacher)
router.put(
  "/:id",
  allowRoles("ADMIN", "TEACHER"),
  [
    body("meetingType")
      .optional()
      .isIn([
        "PARENT_MEETING",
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
      .withMessage("meetingLink must be a valid URL"),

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

// CANCEL
router.patch(
  "/:id/cancel",
  allowRoles("ADMIN", "TEACHER"),
  [body("cancelReason").notEmpty().withMessage("Cancel reason required")],
  validate,
  cancelMeeting
);

// DELETE (ADMIN only)
router.delete("/:id", allowRoles("ADMIN"), deleteMeeting);

export default router;