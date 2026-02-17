import express from "express";
import { body } from "express-validator";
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

// LIST (Admin/Teacher/Parent)
router.get("/", allowRoles("ADMIN", "TEACHER", "PARENT"), listMeetings);

// CREATE (Admin/Teacher)
router.post(
  "/",
  allowRoles("ADMIN", "TEACHER"),
  [
    body("title").notEmpty().withMessage("Meeting title required"),
    body("meetingType")
      .isIn(["REVIEW", "THERAPY", "ONLINE_TEACHING", "PARENT_CONSULTATION"])
      .withMessage("Invalid meeting type"),

    // ✅ students must be an array of student IDs (at least 1)
    body("students").isArray({ min: 1 }).withMessage("Students array required"),

    body("startAt").notEmpty().withMessage("startAt required (ISO date)"),
    body("endAt").notEmpty().withMessage("endAt required (ISO date)"),

    body("platform").isIn(["ZOOM", "TEAMS", "GOOGLE_MEET"]).withMessage("Invalid platform"),

    // optional but must be a URL if provided
    body("meetingLink").optional().isURL().withMessage("meetingLink must be a valid URL"),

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

    body("meetingLink").optional().isURL().withMessage("meetingLink must be a valid URL"),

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
