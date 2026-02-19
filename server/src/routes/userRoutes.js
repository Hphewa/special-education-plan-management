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
} from "../controllers/userController.js";

const router = express.Router();

// Admin only
router.use(protect, allowRoles("ADMIN"));

router.get("/", listUsers);

router.get("/:id", getUserById);

router.post(
  "/",
  [
    body("fullName").notEmpty().withMessage("Full name required"),
    body("email").isEmail().withMessage("Valid email required"),
    body("password")
      .isLength({ min: 6 })
      .withMessage("Password min 6 characters"),
    body("role")
      .isIn(["ADMIN", "TEACHER", "PARENT"])
      .withMessage("Invalid role"),
  ],
  validate,
  createUser
);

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
  ],
  validate,
  updateUser
);

router.put(
  "/:id/reset-password",
  [
    body("newPassword")
      .isLength({ min: 6 })
      .withMessage("Password min 6 characters"),
  ],
  validate,
  resetPassword
);

export default router;
