import express from "express";
import {
  createActivity,
  getActivities,
  getActivityById,
  updateActivity,
  deactivateActivity,
  deleteActivityPermanently,
  uploadActivityResource,
  updateActivityResource,
  deleteActivityResource,
  replaceActivityResourceFile,
} from "../controllers/activityController.js";

import { protect } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";
import { uploadSingle } from "../middleware/uploadMiddleware.js";
import { validateObjectId } from "../middleware/validateObjectId.js";

const router = express.Router();

// Activity CRUD
router.post("/", protect, allowRoles("TEACHER"), createActivity);
router.get("/", protect, allowRoles("TEACHER", "ADMIN"), getActivities);
router.get(
  "/:id",
  protect,
  allowRoles("TEACHER", "ADMIN"),
  validateObjectId("id", "params"),
  getActivityById
);
router.put("/:id", protect, allowRoles("TEACHER"), validateObjectId("id", "params"), updateActivity);
router.delete("/:id", protect, allowRoles("TEACHER"), validateObjectId("id", "params"), deactivateActivity);

// Resource CRUD
router.post(
  "/:id/resources/upload",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("id", "params"),
  uploadSingle,
  uploadActivityResource
);

router.patch(
  "/:id/resources/:resourceId",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("id", "params"),
  validateObjectId("resourceId", "params"),
  updateActivityResource
);

router.delete(
  "/:id/resources/:resourceId",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("id", "params"),
  validateObjectId("resourceId", "params"),
  deleteActivityResource
);

router.delete(
  "/:id/permanent",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("id", "params"),
  deleteActivityPermanently
);

router.put(
  "/:id/resources/:resourceId/replace-file",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("id", "params"),
  validateObjectId("resourceId", "params"),
  uploadSingle,
  replaceActivityResourceFile
);

export default router;