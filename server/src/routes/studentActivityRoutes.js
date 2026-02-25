// src/routes/studentActivityRoutes.js
import express from "express";
import {
  assignToIEP,
  getByIEP,
  getTeacherAssigned,
  getParentAssignments,
  tickDone,
  submitWork,
  submitQuizAttempt,
  giveFeedback,
  markComplete,
} from "../controllers/studentActivityController.js";

import { protect } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";
import { uploadSingle } from "../middleware/uploadMiddleware.js";
import { uploadMultiple } from "../middleware/uploadMiddleware.js"; // ✅ change
import { readLang } from "../middleware/langMiddleware.js";
import { validateObjectId } from "../middleware/validateObjectId.js";

const router = express.Router();

router.post(
  "/assign-to-iep",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("iepId", "body"),
  validateObjectId("studentId", "body"),
  validateObjectId("activityId", "body"),
  validateObjectId("goalId", "body"),
  assignToIEP
);

router.get(
  "/by-iep/:iepId",
  protect,
  allowRoles("TEACHER", "PARENT", "ADMIN"), // ✅ ADD
  readLang,
  validateObjectId("iepId", "params"),
  getByIEP
);

router.get(
  "/teacher/:teacherId",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("teacherId", "params"),
  getTeacherAssigned
);

router.get(
  "/parent/:parentId",
  protect,
  allowRoles("PARENT"),
  readLang,
  validateObjectId("parentId", "params"),
  getParentAssignments
);

router.patch(
  "/:id/tick-done",
  protect,
  allowRoles("PARENT"),
  validateObjectId("id", "params"),
  tickDone
);

router.post(
  "/:id/quiz-attempt",
  protect,
  allowRoles("PARENT"),
  validateObjectId("id", "params"),
  submitQuizAttempt
);

router.post(
  "/:id/submit",
  protect,
  allowRoles("PARENT"),
  validateObjectId("id", "params"),
  uploadMultiple, // ✅ allow multiple files
  submitWork
);

router.patch(
  "/:id/feedback",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("id", "params"),
  giveFeedback
);

router.patch(
  "/:id/mark-complete",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("id", "params"),
  markComplete
);

export default router;