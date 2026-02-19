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

const router = express.Router();

router.post(
  "/login",
  [
    body("email").isEmail().withMessage("Valid email required"),
    body("password").notEmpty().withMessage("Password required"),
  ],
  validate,
  login
);

router.get("/me", protect, me);

// logged-in user changes own password
router.put(
  "/change-password",
  protect,
  [
    body("currentPassword")
      .notEmpty()
      .withMessage("Current password required"),
    body("newPassword")
      .isLength({ min: 6 })
      .withMessage("New password min 6 characters"),
  ],
  validate,
  changeMyPassword
);

// forgot password (public)
router.post(
  "/forgot-password",
  [body("email").isEmail().withMessage("Valid email required")],
  validate,
  forgotPassword
);

// reset password (public)
router.post(
  "/reset-password",
  [
    body("email").isEmail().withMessage("Valid email required"),
    body("token").notEmpty().withMessage("Token required"),
    body("newPassword")
      .isLength({ min: 6 })
      .withMessage("New password min 6 characters"),
  ],
  validate,
  resetPassword
);

export default router;
