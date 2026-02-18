import express from "express";
import {
  createActivity,
  getActivities,
  getActivityById,
  updateActivity,
  deactivateActivity,
  uploadActivityResource,
} from "../controllers/activityController.js";

import { protect } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";
import { uploadSingle } from "../middleware/uploadMiddleware.js";

const router = express.Router();

// Teacher only
router.post("/", protect, allowRoles("TEACHER"), createActivity);
router.get("/", protect, getActivities);
router.get("/:id", protect, getActivityById);
router.put("/:id", protect, allowRoles("TEACHER"), updateActivity);
router.delete("/:id", protect, allowRoles("TEACHER"), deactivateActivity);

// NEW: upload resource file into activity
router.post(
  "/:id/resources/upload",
  protect,
  allowRoles("TEACHER"),
  uploadSingle,              // multer reads form-data file
  uploadActivityResource
);

export default router;
