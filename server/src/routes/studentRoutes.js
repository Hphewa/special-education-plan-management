// src/routes/studentRoutes.js
import express from "express";
import { body } from "express-validator";
import { protect } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";

// Student PDF upload middleware (local uploads)
import { uploadStudentPDFs } from "../middleware/studentPdfUploadMiddleware.js";

import {
  createStudent,
  deleteStudent,
  getStudentById,
  listStudentsAdmin,
  listStudentsForParent,
  listStudentsForTeacher,
  updateStudent,
  notifyParentByEmail, // NEW: teacher/admin sends email to parent
} from "../controllers/studentController.js";

// custom validators
import { isValidNIC, isValidPhone } from "../utils/validators.js";

const router = express.Router();

// All student routes are protected (must be logged in)
router.use(protect);

/**
 * Parse parentInfo JSON string BEFORE validators
 * Reason: multipart/form-data sends nested objects as strings
 */
const parseParentInfo = (req, res, next) => {
  try {
    if (typeof req.body.parentInfo === "string") {
      req.body.parentInfo = JSON.parse(req.body.parentInfo);
    }
    next();
  } catch (e) {
    res.status(400);
    next(new Error("parentInfo must be valid JSON"));
  }
};

/**
 * Parse profileExtensions JSON string BEFORE validators
 * Reason: multipart/form-data sends nested objects as strings
 */
const parseProfileExtensions = (req, res, next) => {
  try {
    if (typeof req.body.profileExtensions === "string") {
      req.body.profileExtensions = JSON.parse(req.body.profileExtensions);
    }
    next();
  } catch (e) {
    res.status(400);
    next(new Error("profileExtensions must be valid JSON"));
  }
};

/**
 * ADMIN: View all students
 */
router.get("/", allowRoles("ADMIN"), listStudentsAdmin);

/**
 * TEACHER/ADMIN: Send emergency note to parent via email
 * POST /api/students/:id/notify-parent
 */
router.post(
  "/:id/notify-parent",
  allowRoles("TEACHER", "ADMIN"),
  [
    body("message").trim().notEmpty().withMessage("message is required"),
    body("subject").optional().trim(),
  ],
  validate,
  notifyParentByEmail
);

/**
 * ADMIN: Create student + upload PDFs (optional)
 * - uploadStudentPDFs.array("emergencyUploads", 5)
 * - parseParentInfo + parseProfileExtensions MUST run before validators
 */
router.post(
  "/",
  allowRoles("ADMIN"),
  uploadStudentPDFs.array("emergencyUploads", 5), // upload up to 5 PDFs
  parseParentInfo, // ✅ IMPORTANT: must be BEFORE validators
  parseProfileExtensions, // ✅ IMPORTANT: must be BEFORE validators
  [
    body("fullName").trim().notEmpty().withMessage("Student full name required"),

    body("dob")
      .isISO8601()
      .withMessage("DOB must be a valid date")
      .custom((v) => new Date(v) <= new Date())
      .withMessage("DOB cannot be in the future"),

    body("gender")
      .isIn(["MALE", "FEMALE", "OTHER"])
      .withMessage("Invalid gender"),

    body("studentClass").trim().notEmpty().withMessage("Class required"),

    body("assignedTeacher")
      .notEmpty()
      .withMessage("Assigned teacher required"),

    // works because parentInfo is parsed into an object
    body("parentInfo.parentUser")
      .notEmpty()
      .withMessage("Parent user id required"),

    body("parentInfo.name")
      .trim()
      .notEmpty()
      .withMessage("Parent name required"),

    body("parentInfo.phone")
      .custom(isValidPhone)
      .withMessage("Parent phone must be numeric (9-12 digits)"),

    body("parentInfo.email")
      .isEmail()
      .withMessage("Valid parent email required"),

    body("parentInfo.nic")
      .custom(isValidNIC)
      .withMessage("Invalid NIC format"),

    body("parentInfo.job")
      .trim()
      .notEmpty()
      .withMessage("Parent job required"),

    body("parentInfo.address")
      .trim()
      .notEmpty()
      .withMessage("Parent address required"),

    body("category").trim().notEmpty().withMessage("Category required"),

    // category-based validation for profileExtensions (clean errors in Postman)
    body("profileExtensions").custom((value, { req }) => {
      const cat = req.body.category;
      const ext = req.body.profileExtensions || {};

      if (cat === "AUTISM_SPECTRUM_DISORDER_ASD") {
        if (!ext.communicationMode) throw new Error("ASD: communicationMode required");
        if (!ext.sensoryTriggers || !String(ext.sensoryTriggers).trim())
          throw new Error("ASD: sensoryTriggers required");
      }

      if (cat === "ADHD") {
        if (typeof ext.attentionSpanMinutes !== "number" || ext.attentionSpanMinutes <= 0)
          throw new Error("ADHD: attentionSpanMinutes must be > 0");
        if (!ext.reinforcementType) throw new Error("ADHD: reinforcementType required");
      }

      if (cat === "SPEECH_LANGUAGE_DISORDERS") {
        if (!ext.speechLevel) throw new Error("Speech: speechLevel required");
        if (!ext.therapyFrequency) throw new Error("Speech: therapyFrequency required");
      }

      if (cat === "SPECIFIC_LEARNING_DISABILITIES") {
        if (!ext.readingLevel || !String(ext.readingLevel).trim())
          throw new Error("SLD: readingLevel required");
      }

      return true;
    }),

    body("primaryChallenges")
      .trim()
      .notEmpty()
      .withMessage("Primary challenges required"),

    body("strengths").trim().notEmpty().withMessage("Strengths required"),
  ],
  validate,
  createStudent
);

/**
 * ADMIN: Update student
 */
router.put("/:id", allowRoles("ADMIN"), validate, updateStudent);

/**
 * ADMIN: Delete student
 */
router.delete("/:id", allowRoles("ADMIN"), deleteStudent);

/**
 * TEACHER: View assigned students only
 */
router.get("/my/teacher", allowRoles("TEACHER"), listStudentsForTeacher);

/**
 * PARENT: View their child(ren) only
 */
router.get("/my/parent", allowRoles("PARENT"), listStudentsForParent);

/**
 * Shared (ADMIN / TEACHER / PARENT): View single student with access check in controller
 */
router.get("/:id", allowRoles("ADMIN", "TEACHER", "PARENT"), getStudentById);

export default router;