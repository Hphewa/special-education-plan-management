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
  updateSubmissionNote,
  deleteSubmission,
  deleteAllSubmissions,
  deleteStudentActivityPermanent,
    getAdminAllStudentActivities,
  getAdminStudentActivitiesByStudent,
  unassignStudentActivity,
  getStudentActivityById,
  updateStudentActivityAssignment
} from "../controllers/studentActivityController.js";

import { protect } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";
import { uploadMultiple } from "../middleware/uploadMiddleware.js";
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

router.patch(
  "/:id/unassign",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("id", "params"),
  unassignStudentActivity
);

// ✅ ADMIN routes first
router.get("/admin/all", protect, allowRoles("ADMIN"), getAdminAllStudentActivities);

router.get(
  "/admin/student/:studentId",
  protect,
  allowRoles("ADMIN"),
  validateObjectId("studentId", "params"),
  getAdminStudentActivitiesByStudent
);

// ✅ Single assigned activity view (PARENT/TEACHER/ADMIN)
router.get(
  "/:id",
  protect,
  allowRoles("TEACHER", "PARENT", "ADMIN"),
  readLang,
  validateObjectId("id", "params"),
  getStudentActivityById
);

router.get(
  "/by-iep/:iepId",
  protect,
  allowRoles("TEACHER", "PARENT", "ADMIN"),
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

// Actions
router.patch(
  "/:id/tick-done",
  protect,
  allowRoles("PARENT", "TEACHER"),
  validateObjectId("id", "params"),
  tickDone
);

router.post(
  "/:id/quiz-attempt",
  protect,
  allowRoles("PARENT", "TEACHER"),
  validateObjectId("id", "params"),
  submitQuizAttempt
);

router.post(
  "/:id/submit",
  protect,
  allowRoles("PARENT", "TEACHER"),
  validateObjectId("id", "params"),
  uploadMultiple,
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

/** ✅ NEW: submission CRUD (before COMPLETED) */
router.patch(
  "/:id/submissions/note",
  protect,
  allowRoles("PARENT", "TEACHER"),
  validateObjectId("id", "params"),
  updateSubmissionNote
);

router.delete(
  "/:id/submissions",
  protect,
  allowRoles("PARENT", "TEACHER"),
  validateObjectId("id", "params"),
  deleteSubmission
);

/** ✅ NEW: permanent delete student activity (teacher only) */
router.delete(
  "/:id/permanent",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("id", "params"),
  deleteStudentActivityPermanent
);

router.get(
  "/admin/all",
  protect,
  allowRoles("ADMIN"),
  getAdminAllStudentActivities
);

router.get(
  "/admin/student/:studentId",
  protect,
  allowRoles("ADMIN"),
  validateObjectId("studentId", "params"),
  getAdminStudentActivitiesByStudent
); 


router.patch(
  "/:id/assignment",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("id", "params"),
  updateStudentActivityAssignment
);

router.delete(
  "/:id/submissions/all",
  protect,
  allowRoles("PARENT", "TEACHER"),
  validateObjectId("id", "params"),
  deleteAllSubmissions
);


export default router;