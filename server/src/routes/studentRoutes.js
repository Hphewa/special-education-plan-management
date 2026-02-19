// src/routes/studentRoutes.js
import express from "express";
import { body } from "express-validator";
import { protect } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";

import {
  createStudent,
  deleteStudent,
  getStudentById,
  listStudentsAdmin,
  listStudentsForParent,
  listStudentsForTeacher,
  updateStudent,
} from "../controllers/studentController.js";

// UPDATED: custom validators for NIC + phone
import { isValidNIC, isValidPhone } from "../utils/validators.js";

const router = express.Router();

// All student routes are protected (must be logged in)
router.use(protect);

/**
 * ADMIN: View all students
 */
router.get("/", allowRoles("ADMIN"), listStudentsAdmin);

/**
 * ADMIN: Create student (Full profile + link Parent + assign Teacher)
 * UPDATED validations:
 * - fullName trimmed
 * - dob must be valid date & not future
 * - parent phone numeric
 * - parent email required (because studentModel now requires it)
 * - NIC format validation
 * - parent address required (because studentModel now requires it)
 */
router.post(
  "/",
  allowRoles("ADMIN"),
  [
    // UPDATED: trim() added
    body("fullName").trim().notEmpty().withMessage("Student full name required"),

    // UPDATED: DOB must be date + not future
    body("dob")
      .isISO8601()
      .withMessage("DOB must be a valid date")
      .custom((v) => new Date(v) <= new Date())
      .withMessage("DOB cannot be in the future"),

    body("gender")
      .isIn(["MALE", "FEMALE", "OTHER"])
      .withMessage("Invalid gender"),

    body("studentClass").trim().notEmpty().withMessage("Class required"),

    // Teacher assignment required (role check happens in controller)
    body("assignedTeacher").notEmpty().withMessage("Assigned teacher required"),

    // Parent linkage required
    body("parentInfo.parentUser").notEmpty().withMessage("Parent user id required"),

    body("parentInfo.name").trim().notEmpty().withMessage("Parent name required"),

    // UPDATED: phone numeric validation
    body("parentInfo.phone")
      .custom(isValidPhone)
      .withMessage("Parent phone must be numeric (9-12 digits)"),

    // UPDATED: required because studentModel added parentInfo.email
    body("parentInfo.email")
      .isEmail()
      .withMessage("Valid parent email required"),

    // UPDATED: NIC format validation
    body("parentInfo.nic")
      .custom(isValidNIC)
      .withMessage("Invalid NIC format"),

    body("parentInfo.job").trim().notEmpty().withMessage("Parent job required"),

    // UPDATED: required because studentModel added parentInfo.address
    body("parentInfo.address").trim().notEmpty().withMessage("Parent address required"),

    body("category").trim().notEmpty().withMessage("Category required"),
    body("primaryChallenges").trim().notEmpty().withMessage("Primary challenges required"),
    body("strengths").trim().notEmpty().withMessage("Strengths required"),
  ],
  validate,
  createStudent
);

/**
 * ADMIN: Update student
 * (Role/ownership checks for teacher/parent updates are in controller)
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
