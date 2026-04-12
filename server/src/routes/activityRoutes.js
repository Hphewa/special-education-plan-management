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
  uploadActivityQuizMedia,
  deleteActivityQuizMedia,
} from "../controllers/activityController.js"; //These functions do the real work (DB save, fetch, update, etc.)

import { protect } from "../middleware/authMiddleware.js"; // block if no valid login token
import { allowRoles } from "../middleware/roleMiddleware.js"; //block if user role is not allowed
import { uploadSingle } from "../middleware/uploadMiddleware.js"; // reads uploaded file from request and makes it available
import { validateObjectId } from "../middleware/validateObjectId.js"; // ensure req.params.id is a valid MongoDB ObjectId

const router = express.Router();

// Activity CRUD

router.post("/", protect, allowRoles("TEACHER"), createActivity); // creates a new activity record in DB.
router.get("/", protect, allowRoles("TEACHER", "ADMIN"), getActivities); // returns activities list

router.get(
  "/:id",
  protect,
  allowRoles("TEACHER", "ADMIN"),
  validateObjectId("id", "params"),
  getActivityById
); // returns one activity

router.put("/:id", protect, allowRoles("TEACHER"), validateObjectId("id", "params"), updateActivity); // usually means “update full object”
router.delete("/:id", protect, allowRoles("TEACHER"), validateObjectId("id", "params"), deactivateActivity); // soft delete (deactivate, not actual DB delete)

router.delete(
  "/:id/permanent",
  protect,
  allowRoles("TEACHER", "ADMIN"),
  validateObjectId("id", "params"),
  deleteActivityPermanently
); // actual DB delete with role-aware safety checks

// Resource CRUD
router.post(
  "/:id/resources/upload",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("id", "params"),
  uploadSingle,
  uploadActivityResource
); //attach PDF/image/audio/video to an activity.

router.patch(
  "/:id/resources/:resourceId",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("id", "params"),
  validateObjectId("resourceId", "params"),
  updateActivityResource
); // update resource URL/thumbnail (for YOUTUBE/LINK) or instructions (for FILE)

router.delete(
  "/:id/resources/:resourceId",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("id", "params"),
  validateObjectId("resourceId", "params"),
  deleteActivityResource
); // delete resource from activity (and delete file from cloud if it's a FILE resource)


router.put(
  "/:id/resources/:resourceId/replace-file",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("id", "params"),
  validateObjectId("resourceId", "params"),
  uploadSingle,
  replaceActivityResourceFile
); // replace FILE resource with a new uploaded file (delete old file from cloud, update URL and file info in DB)

router.post(
  "/:id/quiz-media/upload",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("id", "params"),
  uploadSingle,
  uploadActivityQuizMedia
); // Upload media (image) for a quiz question or option.

router.delete(
  "/:id/quiz-media",
  protect,
  allowRoles("TEACHER"),
  validateObjectId("id", "params"),
  deleteActivityQuizMedia
); // Delete quiz media (image) from an activity (and delete file from cloud)

export default router;
