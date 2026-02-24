// src/routes/authRoutes.js
import express from "express";
import { body } from "express-validator";
import { validate } from "../middleware/validateMiddleware.js";
import { protect } from "../middleware/authMiddleware.js";
import {
  login,
  me,
  forgotPassword,
  resetPassword,
  changeMyPassword,
} from "../controllers/authController.js";

// UPDATE: strong password validation helper
import { isStrongPassword } from "../utils/validators.js";

const router = express.Router();

// LOGIN
router.post(
  "/login",
  [
    body("email").isEmail().withMessage("Valid email required"),
    body("password").notEmpty().withMessage("Password required"),
  ],
  validate,
  login
);

// ME (get logged-in user)
router.get("/me", protect, me);

// CHANGE PASSWORD (logged-in user)
router.put(
  "/change-password",
  protect,
  [
    body("currentPassword").notEmpty().withMessage("Current password required"),

    // UPDATE: strong password rule
    body("newPassword")
      .custom((v) => isStrongPassword(v))
      .withMessage("Password must be 8+ chars, include uppercase, number, special char"),
  ],
  validate,
  changeMyPassword
);

// FORGOT PASSWORD (send email)
router.post(
  "/forgot-password",
  [body("email").isEmail().withMessage("Valid email required")],
  validate,
  forgotPassword
);

// RESET PASSWORD (token + strong password)
router.post(
  "/reset-password",
  [
    body("email").isEmail().withMessage("Valid email required"),
    body("token").notEmpty().withMessage("Token required"),

    // UPDATE: strong password rule
    body("newPassword")
      .custom((v) => isStrongPassword(v))
      .withMessage("Password must be 8+ chars, include uppercase, number, special char"),
  ],
  validate,
  resetPassword
);

export default router;
