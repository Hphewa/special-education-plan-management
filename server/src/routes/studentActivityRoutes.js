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
import { readLang } from "../middleware/langMiddleware.js"; 
import { validateObjectId } from "../middleware/validateObjectId.js";

const router = express.Router();

// Assign: validate body ids ✅
router.post(
  "/assign-to-iep",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("iepId", "body"),
  validateObjectId("studentId", "body"),
  validateObjectId("activityId", "body"),
  validateObjectId("goalId", "body"), // ✅ ADD THIS

  assignToIEP
);

// Get by IEP: validate :iepId ✅
router.get(
  "/by-iep/:iepId",
  protect,
  readLang, // ✅ ADD (parent may call this)
  validateObjectId("iepId", "params"),
  getByIEP
);

// Teacher list: validate :teacherId ✅
router.get(
  "/teacher/:teacherId",
  protect,
  
  allowRoles("TEACHER"),
  validateObjectId("teacherId", "params"),
  getTeacherAssigned
);

// Parent list: validate :parentId ✅
router.get(
  "/parent/:parentId",
  protect,
  allowRoles("PARENT"),
  readLang, // ✅ ADD
  validateObjectId("parentId", "params"),
  getParentAssignments
);

// Parent actions: validate :id ✅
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
  uploadSingle,
  submitWork
);

// Teacher review: validate :id ✅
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
