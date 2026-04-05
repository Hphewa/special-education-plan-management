// src/routes/studentRoutes.js
import express from "express";
import mongoose from "mongoose";
import { body, param } from "express-validator";
import { protect } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import { uploadStudentPDFs } from "../middleware/studentPdfUploadMiddleware.js";
import {
  createStudent,
  deleteStudent,
  getStudentById,
  listStudentsAdmin,
  listStudentsForParent,
  listStudentsForTeacher,
  updateStudent,
  notifyParentByEmail,
} from "../controllers/studentController.js";
import { isValidNIC, isValidPhone } from "../utils/validators.js";

const router = express.Router();

const isObjectId = (value) => mongoose.Types.ObjectId.isValid(String(value || ""));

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
    next(new Error("Parent details could not be read. Please check the information and try again."));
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
    next(new Error("Support details could not be read. Please check the information and try again."));
  }
};

const validateCategorySpecificFields = (profilePath = "profileExtensions", optional = false) => {
  const chain = body(profilePath);
  if (optional) chain.optional();

  return chain.custom((value, { req }) => {
    const cat = req.body.category;
    const ext = value || {};

    if (!cat) return true;

    if (cat === "OTHER" && !String(req.body.categoryOther || "").trim()) {
      throw new Error("Please describe the selected category.");
    }

    if (cat === "AUTISM_SPECTRUM_DISORDER_ASD") {
      if (!ext.communicationMode) throw new Error("Please select a communication mode.");
      if (!ext.sensoryTriggers || !String(ext.sensoryTriggers).trim()) {
        throw new Error("Please enter the sensory triggers.");
      }
    }

    if (cat === "ADHD") {
      const attentionSpan = Number(ext.attentionSpanMinutes);
      if (!Number.isFinite(attentionSpan) || attentionSpan <= 0) {
        throw new Error("Please enter an attention span greater than zero.");
      }
      if (!ext.reinforcementType) {
        throw new Error("Please select a reinforcement type.");
      }
    }

    if (cat === "SPEECH_LANGUAGE_DISORDERS") {
      if (!ext.speechLevel) throw new Error("Please select a speech level.");
      if (!ext.therapyFrequency) throw new Error("Please select a therapy frequency.");
    }

    if (cat === "SPECIFIC_LEARNING_DISABILITIES") {
      if (!ext.readingLevel || !String(ext.readingLevel).trim()) {
        throw new Error("Please enter the reading level.");
      }
    }

    return true;
  });
};

const createStudentValidators = [
  body("fullName").trim().notEmpty().withMessage("Please enter the student's full name."),
  body("dob")
    .isISO8601()
    .withMessage("Please enter a valid date of birth.")
    .custom((value) => new Date(value) <= new Date())
    .withMessage("Please enter a date of birth that is not in the future."),
  body("gender")
    .isIn(["MALE", "FEMALE", "OTHER"])
    .withMessage("Please select a valid gender."),
  body("studentClass").trim().notEmpty().withMessage("Please enter the class."),
  body("assignedTeacher")
    .notEmpty()
    .withMessage("Please select an assigned teacher.")
    .bail()
    .custom((value) => isObjectId(value))
    .withMessage("The selected teacher is not valid."),
  body("parentInfo.parentUser")
    .notEmpty()
    .withMessage("Please select a parent account.")
    .bail()
    .custom((value) => isObjectId(value))
    .withMessage("The selected parent account is not valid."),
  body("parentInfo.name")
    .trim()
    .notEmpty()
    .withMessage("Please enter the parent's name."),
  body("parentInfo.phone")
    .custom((value) => isValidPhone(String(value || "").trim()))
    .withMessage("Please enter a parent phone number with 9 to 12 digits."),
  body("parentInfo.email")
    .isEmail()
    .withMessage("Please enter a valid parent email address."),
  body("parentInfo.nic")
    .custom((value) => isValidNIC(String(value || "").trim()))
    .withMessage("Please enter a valid Sri Lankan NIC number."),
  body("parentInfo.job")
    .trim()
    .notEmpty()
    .withMessage("Please enter the parent's occupation."),
  body("parentInfo.address")
    .trim()
    .notEmpty()
    .withMessage("Please enter the parent's address."),
  body("category")
    .isIn([
      "SPECIFIC_LEARNING_DISABILITIES",
      "AUTISM_SPECTRUM_DISORDER_ASD",
      "ADHD",
      "SPEECH_LANGUAGE_DISORDERS",
      "OTHER",
    ])
    .withMessage("Please select a valid category."),
  validateCategorySpecificFields("profileExtensions"),
  body("primaryChallenges")
    .trim()
    .notEmpty()
    .withMessage("Please enter the student's main challenges."),
  body("strengths")
    .trim()
    .notEmpty()
    .withMessage("Please enter the student's strengths."),
  body("termFeeAmount")
    .optional({ values: "falsy" })
    .custom((value) => Number.isFinite(Number(value)) && Number(value) >= 0)
    .withMessage("Please enter a valid term fee amount of 0 or more."),
];

const updateStudentValidators = [
  param("id")
    .custom((value) => isObjectId(value))
    .withMessage("The selected student is not valid."),
  body("fullName")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Please enter the student's full name."),
  body("dob")
    .optional()
    .isISO8601()
    .withMessage("Please enter a valid date of birth.")
    .bail()
    .custom((value) => new Date(value) <= new Date())
    .withMessage("Please enter a date of birth that is not in the future."),
  body("gender")
    .optional()
    .isIn(["MALE", "FEMALE", "OTHER"])
    .withMessage("Please select a valid gender."),
  body("studentClass")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Please enter the class."),
  body("assignedTeacher")
    .optional()
    .notEmpty()
    .withMessage("Please select an assigned teacher.")
    .bail()
    .custom((value) => isObjectId(value))
    .withMessage("The selected teacher is not valid."),
  body("parentInfo.parentUser")
    .optional()
    .notEmpty()
    .withMessage("Please select a parent account.")
    .bail()
    .custom((value) => isObjectId(value))
    .withMessage("The selected parent account is not valid."),
  body("parentInfo.name")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Please enter the parent's name."),
  body("parentInfo.phone")
    .optional()
    .custom((value) => isValidPhone(String(value || "").trim()))
    .withMessage("Please enter a parent phone number with 9 to 12 digits."),
  body("parentInfo.email")
    .optional()
    .isEmail()
    .withMessage("Please enter a valid parent email address."),
  body("parentInfo.nic")
    .optional()
    .custom((value) => isValidNIC(String(value || "").trim()))
    .withMessage("Please enter a valid Sri Lankan NIC number."),
  body("parentInfo.job")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Please enter the parent's occupation."),
  body("parentInfo.address")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Please enter the parent's address."),
  body("category")
    .optional()
    .isIn([
      "SPECIFIC_LEARNING_DISABILITIES",
      "AUTISM_SPECTRUM_DISORDER_ASD",
      "ADHD",
      "SPEECH_LANGUAGE_DISORDERS",
      "OTHER",
    ])
    .withMessage("Please select a valid category."),
  body("categoryOther")
    .optional()
    .trim(),
  validateCategorySpecificFields("profileExtensions", true),
  body("primaryChallenges")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Please enter the student's main challenges."),
  body("strengths")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Please enter the student's strengths."),
  body("termFeeAmount")
    .optional({ values: "falsy" })
    .custom((value) => Number.isFinite(Number(value)) && Number(value) >= 0)
    .withMessage("Please enter a valid term fee amount of 0 or more."),
];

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
    param("id")
      .custom((value) => isObjectId(value))
      .withMessage("The selected student is not valid."),
    body("message").trim().notEmpty().withMessage("Please enter a message."),
    body("subject").optional().trim(),
  ],
  validate,
  notifyParentByEmail
);

/**
 * ADMIN: Create student + upload PDFs (optional)
 */
router.post(
  "/",
  allowRoles("ADMIN"),
  uploadStudentPDFs.array("emergencyUploads", 5),
  parseParentInfo,
  parseProfileExtensions,
  createStudentValidators,
  validate,
  createStudent
);

/**
 * ADMIN: Update student
 */
router.put(
  "/:id",
  allowRoles("ADMIN"),
  parseParentInfo,
  parseProfileExtensions,
  updateStudentValidators,
  validate,
  updateStudent
);

/**
 * ADMIN: Delete student
 */
router.delete(
  "/:id",
  allowRoles("ADMIN"),
  [
    param("id")
      .custom((value) => isObjectId(value))
      .withMessage("The selected student is not valid."),
  ],
  validate,
  deleteStudent
);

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
router.get(
  "/:id",
  allowRoles("ADMIN", "TEACHER", "PARENT"),
  [
    param("id")
      .custom((value) => isObjectId(value))
      .withMessage("The selected student is not valid."),
  ],
  validate,
  getStudentById
);

export default router;
