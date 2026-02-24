// src/routes/userRoutes.js
import express from "express";
import { body } from "express-validator";
import { validate } from "../middleware/validateMiddleware.js";
import { protect } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";
import {
  createUser,
  getUserById,
  listUsers,
  resetPassword,
  updateUser,
  deleteUser, // NEW: allow admin to delete Teacher/Parent users
} from "../controllers/userController.js";

//  CHANGE: custom validation helpers (you must create this file)
import { isStrongPassword, isValidPhone } from "../utils/validators.js";

const router = express.Router();

// Admin-only access for all routes below
router.use(protect, allowRoles("ADMIN"));

// List users (supports filters/pagination in controller)
router.get("/", listUsers);

// Get a single user by id
router.get("/:id", getUserById);

// Create user (Teacher/Parent/Admin)
router.post(
  "/",
  [
    // CHANGE: trim + not empty
    body("fullName").trim().notEmpty().withMessage("Full name required"),

    body("email").isEmail().withMessage("Valid email required"),

    // CHANGE: phone validation (only digits, 9–12 length)
    body("phone")
      .optional()
      .custom((v) => isValidPhone(v))
      .withMessage("Phone must be numeric (9-12 digits)"),

    // CHANGE: strong password rule
    body("password")
      .custom((v) => isStrongPassword(v))
      .withMessage(
        "Password must be 8+ chars, include uppercase, number, special char"
      ),

    body("role")
      .isIn(["ADMIN", "TEACHER", "PARENT"])
      .withMessage("Invalid role"),
  ],
  validate,
  createUser
);

// Update user (Admin updates role/isActive/phone/fullName etc.)
router.put(
  "/:id",
  [
    body("role")
      .optional()
      .isIn(["ADMIN", "TEACHER", "PARENT"])
      .withMessage("Invalid role"),

    body("isActive")
      .optional()
      .isBoolean()
      .withMessage("isActive must be boolean"),

    // CHANGE: validate phone on update too
    body("phone")
      .optional()
      .custom((v) => isValidPhone(v))
      .withMessage("Phone must be numeric (9-12 digits)"),
  ],
  validate,
  updateUser
);

// Admin resets password for a user
router.put(
  "/:id/reset-password",
  [
    // CHANGE: strong password for reset too
    body("newPassword")
      .custom((v) => isStrongPassword(v))
      .withMessage(
        "Password must be 8+ chars, include uppercase, number, special char"
      ),
  ],
  validate,
  resetPassword
);

// NEW: Delete user (Teacher/Parent only; controller blocks ADMIN + linked users)
router.delete("/:id", deleteUser);

export default router;