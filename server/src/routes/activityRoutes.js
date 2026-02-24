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
import { validateObjectId } from "../middleware/validateObjectId.js"; // ✅ ADD

/**
 * express.Router() → Controller

Controllers define routes/endpoints:

“When request comes to /students, do this”
 */
const router = express.Router();

// Teacher only
router.post("/", protect, allowRoles("TEACHER"), createActivity);

router.get("/", protect, getActivities);

router.get("/:id", protect, validateObjectId("id", "params"), getActivityById); // ✅ ADD

router.put("/:id", protect, allowRoles("TEACHER"), validateObjectId("id", "params"), updateActivity); // ✅ ADD

router.delete("/:id", protect, allowRoles("TEACHER"), validateObjectId("id", "params"), deactivateActivity); // ✅ ADD

router.post(
  "/:id/resources/upload",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("id", "params"), // ✅ ADD
  uploadSingle,
  uploadActivityResource
);

export default router;