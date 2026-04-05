// src/routes/userRoutes.js
import express from "express";
import mongoose from "mongoose";
import { body, param } from "express-validator";
import { validate } from "../middleware/validateMiddleware.js";
import { protect } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";
import {
  createUser,
  getUserById,
  listUsers,
  resetPassword,
  updateUser,
  deleteUser,
} from "../controllers/userController.js";
import { isStrongPassword, isValidPhone } from "../utils/validators.js";

const router = express.Router();

const isObjectId = (value) => mongoose.Types.ObjectId.isValid(String(value || ""));

// Admin-only access for all routes below
router.use(protect, allowRoles("ADMIN"));

// List users (supports filters/pagination in controller)
router.get("/", listUsers);

// Get a single user by id
router.get(
  "/:id",
  [
    param("id")
      .custom((value) => isObjectId(value))
      .withMessage("The selected user is not valid."),
  ],
  validate,
  getUserById
);

// Create user (Teacher/Parent/Admin)
router.post(
  "/",
  [
    body("fullName").trim().notEmpty().withMessage("Please enter the full name."),
    body("email").isEmail().withMessage("Please enter a valid email address."),
    body("phone")
      .optional({ values: "falsy" })
      .custom((value) => isValidPhone(value))
      .withMessage("Please enter a phone number with 9 to 12 digits."),
    body("password")
      .custom((value) => isStrongPassword(value))
      .withMessage(
        "Password must be at least 8 characters and include an uppercase letter, a number, and a special character."
      ),
    body("role")
      .isIn(["ADMIN", "TEACHER", "PARENT"])
      .withMessage("Please select a valid role."),
  ],
  validate,
  createUser
);

// Update user (Admin updates role/isActive/phone/fullName etc.)
router.put(
  "/:id",
  [
    param("id")
      .custom((value) => isObjectId(value))
      .withMessage("The selected user is not valid."),
    body("fullName")
      .optional()
      .trim()
      .notEmpty()
      .withMessage("Please enter the full name."),
    body("role")
      .optional()
      .isIn(["ADMIN", "TEACHER", "PARENT"])
      .withMessage("Please select a valid role."),
    body("isActive")
      .optional()
      .isBoolean()
      .withMessage("Please choose a valid account status."),
    body("phone")
      .optional({ values: "falsy" })
      .custom((value) => isValidPhone(value))
      .withMessage("Please enter a phone number with 9 to 12 digits."),
  ],
  validate,
  updateUser
);

// Admin resets password for a user
router.put(
  "/:id/reset-password",
  [
    param("id")
      .custom((value) => isObjectId(value))
      .withMessage("The selected user is not valid."),
    body("newPassword")
      .custom((value) => isStrongPassword(value))
      .withMessage(
        "Password must be at least 8 characters and include an uppercase letter, a number, and a special character."
      ),
  ],
  validate,
  resetPassword
);

// Delete user (Teacher/Parent only; controller blocks ADMIN + linked users)
router.delete(
  "/:id",
  [
    param("id")
      .custom((value) => isObjectId(value))
      .withMessage("The selected user is not valid."),
  ],
  validate,
  deleteUser
);

export default router;
