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
  getParentMeetingOverview, // ✅ ADD THIS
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
  if (platform === "TEAMS") return hostMatches(host, ["teams.microsoft.com", "meet.teams.microsoft.com"]);

  return true;
};

// LIST (Admin/Teacher/Parent)
router.get("/", allowRoles("ADMIN", "TEACHER", "PARENT"), listMeetings);

// CREATE (Admin/Teacher)
router.post(
  "/",
  allowRoles("ADMIN", "TEACHER"),
  [
    body("title").notEmpty().withMessage("Meeting title required"),

    // keep 4 meeting types here because BOTH roles use different subsets.
    // role restriction is enforced in controller.
    body("meetingType")
      .isIn(["REVIEW", "THERAPY", "ONLINE_TEACHING", "PARENT_CONSULTATION"])
      .withMessage("Invalid meeting type"),

    // ✅ allow ["ALL"] OR array of ObjectIds
    body("students")
      .isArray({ min: 1 })
      .withMessage("Students array required")
      .custom((arr) => {
        if (!Array.isArray(arr) || arr.length === 0) return false;
        if (arr.length === 1 && String(arr[0]).toUpperCase() === "ALL") return true;
        return arr.every((id) => isObjectId(id));
      })
      .withMessage("Students must be ['ALL'] or an array of valid student IDs"),

    body("startAt").notEmpty().withMessage("startAt required (ISO date)"),
    body("endAt").notEmpty().withMessage("endAt required (ISO date)"),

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

    // reviewLinks is optional; controller enforces rules only when meetingType=REVIEW
    body("reviewLinks").optional().isArray().withMessage("reviewLinks must be an array"),
  ],
  validate,
  createMeeting
);
// ✅ PARENT overview (parent + children + meetings)
router.get("/my/parent", allowRoles("PARENT"), getParentMeetingOverview);

// GET ONE
router.get("/:id", allowRoles("ADMIN", "TEACHER", "PARENT"), getMeetingById);

// UPDATE (Admin/Teacher)
router.put(
  "/:id",
  allowRoles("ADMIN", "TEACHER"),
  [
    body("meetingType")
      .optional()
      .isIn(["REVIEW", "THERAPY", "ONLINE_TEACHING", "PARENT_CONSULTATION"])
      .withMessage("Invalid meeting type"),

    body("platform")
      .optional()
      .isIn(["ZOOM", "TEAMS", "GOOGLE_MEET"])
      .withMessage("Invalid platform"),

    // For update: we only check URL format here.
    // Domain/platform correctness is enforced in controller using final (new/old) values.
    body("meetingLink")
      .optional({ nullable: true, checkFalsy: true })
      .isURL()
      .withMessage("meetingLink must be a valid URL"),

    body("reminderOption")
      .optional()
      .isIn(["NONE", "BEFORE_24H", "BEFORE_1H"])
      .withMessage("Invalid reminder option"),

    body("reviewLinks").optional().isArray().withMessage("reviewLinks must be an array"),
  ],
  validate,
  updateMeeting
);

// CANCEL (Admin/Teacher)
router.patch(
  "/:id/cancel",
  allowRoles("ADMIN", "TEACHER"),
  [body("cancelReason").notEmpty().withMessage("Cancel reason required")],
  validate,
  cancelMeeting
);

// DELETE (Admin/Teacher)
router.delete("/:id", allowRoles("ADMIN", "TEACHER"), deleteMeeting);

export default router;
