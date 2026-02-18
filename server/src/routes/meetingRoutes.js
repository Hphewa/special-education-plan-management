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
} from "../controllers/meetingController.js";

const router = express.Router();

router.use(protect);

// small helpers
const isObjectId = (v) => mongoose.Types.ObjectId.isValid(String(v));

const isZoomHost = (urlStr) => {
  try {
    const u = new URL(urlStr);
    const host = u.hostname.toLowerCase();
    return host.endsWith("zoom.us") || host.endsWith("zoom.com");
  } catch {
    return false;
  }
};

// LIST (Admin/Teacher/Parent)
router.get("/", allowRoles("ADMIN", "TEACHER", "PARENT"), listMeetings);

// CREATE (Admin/Teacher)
router.post(
  "/",
  allowRoles("ADMIN", "TEACHER"),
  [
    body("title").notEmpty().withMessage("Meeting title required"),

    // keep same allowed list (role restriction is enforced in controller)
    body("meetingType")
      .isIn(["REVIEW", "THERAPY", "ONLINE_TEACHING", "PARENT_CONSULTATION"])
      .withMessage("Invalid meeting type"),

    // ✅ FIX: allow ["ALL"] OR array of ObjectIds
    body("students")
      .isArray({ min: 1 })
      .withMessage("Students array required")
      .custom((arr) => {
        if (!Array.isArray(arr) || arr.length === 0) return false;

        // allow exactly ["ALL"]
        if (arr.length === 1 && String(arr[0]).toUpperCase() === "ALL") return true;

        // otherwise must all be ObjectIds
        return arr.every((id) => isObjectId(id));
      })
      .withMessage("Students must be ['ALL'] or an array of valid student IDs"),

    body("startAt").notEmpty().withMessage("startAt required (ISO date)"),
    body("endAt").notEmpty().withMessage("endAt required (ISO date)"),

    body("platform")
      .isIn(["ZOOM", "TEAMS", "GOOGLE_MEET"])
      .withMessage("Invalid platform"),

    // optional but must be URL
    body("meetingLink")
      .optional({ nullable: true, checkFalsy: true })
      .isURL()
      .withMessage("meetingLink must be a valid URL")
      // ✅ FIX: if platform=ZOOM, must be zoom.us or zoom.com
      .custom((link, { req }) => {
        if (!link) return true;
        if (req.body.platform === "ZOOM") return isZoomHost(link);
        return true;
      })
      .withMessage("When platform is ZOOM, link must be zoom.us or zoom.com"),

    body("reminderOption")
      .optional()
      .isIn(["NONE", "BEFORE_24H", "BEFORE_1H"])
      .withMessage("Invalid reminder option"),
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
      .isIn(["REVIEW", "THERAPY", "ONLINE_TEACHING", "PARENT_CONSULTATION"])
      .withMessage("Invalid meeting type"),

    body("platform")
      .optional()
      .isIn(["ZOOM", "TEAMS", "GOOGLE_MEET"])
      .withMessage("Invalid platform"),

    body("meetingLink")
      .optional({ nullable: true, checkFalsy: true })
      .isURL()
      .withMessage("meetingLink must be a valid URL")
      .custom((link, { req }) => {
        if (!link) return true;

        // platform might be updated OR existing platform stays same
        const platform = req.body.platform; // if omitted, controller/model uses old platform
        if (platform === "ZOOM") return isZoomHost(link);

        return true;
      })
      .withMessage("When platform is ZOOM, link must be zoom.us or zoom.com"),

    body("reminderOption")
      .optional()
      .isIn(["NONE", "BEFORE_24H", "BEFORE_1H"])
      .withMessage("Invalid reminder option"),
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
