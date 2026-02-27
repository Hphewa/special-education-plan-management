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

import { protect } from "../middleware/authMiddleware.js"; // checks token / logged-in user
import { allowRoles } from "../middleware/roleMiddleware.js"; // restrict by role (TEACHER / PARENT / ADMIN)
import { uploadMultiple } from "../middleware/uploadMiddleware.js"; //handles uploading multiple files (form-data) and makes them available in req.files
import { readLang } from "../middleware/langMiddleware.js"; //reads preferred language (often from headers or query)
import { validateObjectId } from "../middleware/validateObjectId.js"; //validateObjectId(field, where) - ("iepId","body") means validate req.body.iepId or ("id","params") means validate req.params.id

const router = express.Router();

//creates a StudentActivity record linking - Assign an activity to a student’s IEP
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

// update the assignment details of that StudentActivity (change assigned activity)
router.patch(
  "/:id/assignment",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("id", "params"),
  updateStudentActivityAssignment
);

// permanent delete student activity (teacher only) 
router.delete(
  "/:id/permanent",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("id", "params"),
  deleteStudentActivityPermanent
);

//unassigns that StudentActivity from the plan - remove assignment (but keep activity record and all submissions)
router.patch(
  "/:id/unassign",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("id", "params"),
  unassignStudentActivity
);

//----- Admin routes (for auditing, data management, etc. - not for regular use) -----
// list all student activities in the system - ADMIN ONLY (for auditing, data management, etc. - this is NOT for regular use)
router.get("/admin/all", protect, allowRoles("ADMIN"), getAdminAllStudentActivities);


// list all assigned activities for one student - ADMIN ONLY (for auditing, data management, etc. - this is NOT for regular use)
router.get(
  "/admin/student/:studentId",
  protect,
  allowRoles("ADMIN"),
  validateObjectId("studentId", "params"),
  getAdminStudentActivitiesByStudent
);


// Single assigned activity view (PARENT/TEACHER/ADMIN)
//returns one StudentActivity (assignment details, submissions, feedback, status, etc.)
// teachers can view assigned activities for their students, parents can view assigned activities for their child, admins can view all
router.get(
  "/:id",
  protect,
  allowRoles("TEACHER", "PARENT", "ADMIN"),
  readLang,
  validateObjectId("id", "params"), //("id","params") means validate req.params.id - (id -StudentActivity document ID)
  getStudentActivityById
);

//returns all StudentActivities under a given IEP plan (teachers - can see their assigned students iep plans, parents - can see their child's iep plans, admins - can see all iep plans)
router.get(
  "/by-iep/:iepId",
  protect,
  allowRoles("TEACHER", "PARENT", "ADMIN"),
  readLang,
  validateObjectId("iepId", "params"),
  getByIEP
);

//returns StudentActivities assigned to that teacher (controller should ideally ensure teacher can’t access other teacher data)
router.get(
  "/teacher/:teacherId",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("teacherId", "params"),
  getTeacherAssigned
);

// returns StudentActivities assigned to that parent's child
router.get(
  "/parent/:parentId",
  protect,
  allowRoles("PARENT"),
  readLang,
  validateObjectId("parentId", "params"),
  getParentAssignments
);

// Actions
//Tick done (mark as done by parent or teacher) - no uploads needed work
router.patch(
  "/:id/tick-done",
  protect,
  allowRoles("PARENT", "TEACHER"),
  validateObjectId("id", "params"),
  tickDone
);

// stores quiz answers/attempt info for that student activity - when quiz done and submitted by parent or teacher - then auto score will show and mark as completed
router.post(
  "/:id/quiz-attempt",
  protect,
  allowRoles("PARENT", "TEACHER"),
  validateObjectId("id", "params"),
  submitQuizAttempt
);

/** submission CRUD (before COMPLETED) */

// uploads files + stores submission entries for that student activity - when work submitted by parent or teacher - then teacher can review and give feedback and mark as completed
router.post(
  "/:id/submit",
  protect,
  allowRoles("PARENT", "TEACHER"),
  validateObjectId("id", "params"),
  uploadMultiple,
  submitWork
);

// Update submission note
router.patch(
  "/:id/submissions/note",
  protect,
  allowRoles("PARENT", "TEACHER"),
  validateObjectId("id", "params"),
  updateSubmissionNote
);

//Delete one submission - deletes a single submission item
router.delete(
  "/:id/submissions",
  protect,
  allowRoles("PARENT", "TEACHER"),
  validateObjectId("id", "params"),
  deleteSubmission
);

//Delete ALL submissions for that student activity 
router.delete(
  "/:id/submissions/all",
  protect,
  allowRoles("PARENT", "TEACHER"),
  validateObjectId("id", "params"),
  deleteAllSubmissions
);


// gives feedbacks for next steps from teacher to parent for that student activity
router.patch(
  "/:id/feedback",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("id", "params"),
  giveFeedback
);

// marks the student activity as completed (after work submission and teacher review) - can only be done by teacher
router.patch(
  "/:id/mark-complete",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("id", "params"),
  markComplete
);


export default router;