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

const router = express.Router();

// Teacher: assign inside IEP
router.post("/assign-to-iep", protect, allowRoles("TEACHER"), assignToIEP);

// IEP tab fetch
router.get("/by-iep/:iepId", protect, getByIEP);

// Teacher list
router.get("/teacher/:teacherId", protect, allowRoles("TEACHER"), getTeacherAssigned);

// Parent list (you will finalize once Student-parent relation ready)
router.get("/parent/:parentId", protect, allowRoles("PARENT"), getParentAssignments);

// Parent actions
router.patch("/:id/tick-done", protect, allowRoles("PARENT"), tickDone);
router.post("/:id/quiz-attempt", protect, allowRoles("PARENT"), submitQuizAttempt);
router.post("/:id/submit", protect, allowRoles("PARENT"), uploadSingle, submitWork);

// Teacher review
router.patch("/:id/feedback", protect, allowRoles("TEACHER"), giveFeedback);
router.patch("/:id/mark-complete", protect, allowRoles("TEACHER"), markComplete);

router.get(
  "/parent/:parentId",
  protect,
  allowRoles("PARENT"),
  getParentAssignments
);


export default router;
