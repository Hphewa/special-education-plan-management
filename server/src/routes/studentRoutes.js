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

const router = express.Router();

router.use(protect);

// Admin: full CRUD
router.get("/", allowRoles("ADMIN"), listStudentsAdmin);

router.post(
  "/",
  allowRoles("ADMIN"),
  [
    body("fullName").notEmpty().withMessage("Student full name required"),
    body("dob").notEmpty().withMessage("DOB required"),
    body("gender")
      .isIn(["MALE", "FEMALE", "OTHER"])
      .withMessage("Invalid gender"),
    body("studentClass").notEmpty().withMessage("Class required"),
    body("assignedTeacher")
      .notEmpty()
      .withMessage("Assigned teacher required"),
    body("parentInfo.parentUser")
      .notEmpty()
      .withMessage("Parent user id required"),
    body("parentInfo.name")
      .notEmpty()
      .withMessage("Parent name required"),
    body("parentInfo.phone")
      .notEmpty()
      .withMessage("Parent phone required"),
    body("parentInfo.nic")
      .notEmpty()
      .withMessage("Parent NIC required"),
    body("parentInfo.job")
      .notEmpty()
      .withMessage("Parent job required"),
    body("category").notEmpty().withMessage("Category required"),
    body("primaryChallenges")
      .notEmpty()
      .withMessage("Primary challenges required"),
    body("strengths").notEmpty().withMessage("Strengths required"),
  ],
  validate,
  createStudent
);

router.put("/:id", allowRoles("ADMIN"), validate, updateStudent);

router.delete("/:id", allowRoles("ADMIN"), deleteStudent);

// Teacher / Parent views
router.get("/my/teacher", allowRoles("TEACHER"), listStudentsForTeacher);

router.get("/my/parent", allowRoles("PARENT"), listStudentsForParent);

// Shared (Admin/Teacher/Parent with access check)
router.get(
  "/:id",
  allowRoles("ADMIN", "TEACHER", "PARENT"),
  getStudentById
);

export default router;
