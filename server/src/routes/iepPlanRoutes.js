// server/src/routes/iepPlanRoutes.js

import express from "express";
import {
  createIEPPlan,
  getIEPPlans,
  getIEPPlanById,
  updateIEPPlan,
  deleteIEPPlan,
  deleteIEPPlanPermanent,
  getReviewOptions,
} from "../controllers/iepPlanController.js";

import { protect, authorize } from "../middleware/authMiddleware.js";
import { validateObjectId } from "../middleware/validateObjectId.js";
import { readLang } from "../middleware/langMiddleware.js";

const router = express.Router();

//  all routes protected
router.use(protect);

/**
 *  Teacher fetch plans by selected students (for review meeting linking)
 * GET /api/iep-plans/review-options?studentIds=id1,id2
 */
router.get("/review-options", authorize("TEACHER"), getReviewOptions);

/**

 *  Create plan (TEACHER only)
 * POST /api/iep-plans
feature/meeting-module-V3
 */
router.post(
  "/",
  authorize("TEACHER"),
  validateObjectId("studentId", "body"),
  createIEPPlan
);

/**

 *  List plans (TEACHER + ADMIN + PARENT)
 * GET /api/iep-plans
feature/meeting-module-V3
 */
router.get("/", authorize("TEACHER", "ADMIN", "PARENT"), getIEPPlans);

/**

 *  View single plan (TEACHER + PARENT + ADMIN)
 * GET /api/iep-plans/:id?lang=si
feature/meeting-module-V3
 */
router.get(
  "/:id",
  authorize("TEACHER", "PARENT", "ADMIN"),
  validateObjectId("id", "params"),
  readLang,
  getIEPPlanById
);

/**
 * Update plan (TEACHER only)
 * PUT /api/iep-plans/:id
 */
router.put("/:id", authorize("TEACHER"), validateObjectId("id", "params"), updateIEPPlan);

/**
 * Delete plan (TEACHER only)
 * DELETE /api/iep-plans/:id
 */
router.delete("/:id", authorize("TEACHER"), validateObjectId("id", "params"), deleteIEPPlan);

/**
 * Permanently delete plan (ADMIN only)
 * DELETE /api/iep-plans/:id/permanent
 */
router.delete(
  "/:id/permanent",
  authorize("ADMIN"),
  validateObjectId("id", "params"),
  deleteIEPPlanPermanent
);


export default router;
