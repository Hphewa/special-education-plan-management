import express from "express";
import {
  createActivity,
  getActivities,
  getActivityById,
  updateActivity,
  deactivateActivity,
} from "../controllers/activityController.js";

import { protect } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Teacher only
router.post("/", protect, allowRoles("TEACHER"), createActivity);
router.get("/", protect, getActivities);
router.get("/:id", protect, getActivityById);
router.put("/:id", protect, allowRoles("TEACHER"), updateActivity);
router.delete("/:id", protect, allowRoles("TEACHER"), deactivateActivity);

export default router;
