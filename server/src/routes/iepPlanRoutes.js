// iepPlanRoutes.js

import express from "express";
import {
  createIEPPlan,
  getIEPPlans,
  getIEPPlanById,
  updateIEPPlan,
  deleteIEPPlan,
  getReviewOptions, // ✅ ADD
} from "../controllers/iepPlanController.js";

import { protect, authorize } from "../middleware/authMiddleware.js";
import { validateObjectId } from "../middleware/validateObjectId.js";

import { getTranslatedIEPPlan } from "../controllers/iepPlanController.js";

const router = express.Router();

router.use(protect);


/**
 * ✅ NEW: Teacher fetch plans by selected students (for review meeting linking)
 * GET /api/iep-plans/review-options?studentIds=id1,id2
 */
router.get("/review-options", authorize("TEACHER"), getReviewOptions);

/**
 * TEACHER only routes
 */
router.post("/", authorize("TEACHER"), createIEPPlan);
router.get("/", authorize("TEACHER"), getIEPPlans);
router.put("/:id", authorize("TEACHER"), updateIEPPlan);
router.delete("/:id", authorize("TEACHER"), deleteIEPPlan);

// Teacher create
router.post(
  "/",
  authorize("TEACHER"),
  validateObjectId("studentId", "body"),
  createIEPPlan
);


// Teacher + Admin list
router.get(
  "/",
  authorize("TEACHER", "ADMIN"),
  getIEPPlans
);

// Teacher + Parent + Admin view single
router.get(
  "/:id",
  authorize("TEACHER", "PARENT", "ADMIN"),
  validateObjectId("id", "params"),
  getIEPPlanById
);

// Teacher update
router.put(
  "/:id",
  authorize("TEACHER"),
  validateObjectId("id", "params"),
  updateIEPPlan
);

// Teacher delete
router.delete(
  "/:id",
  authorize("TEACHER"),
  validateObjectId("id", "params"),
  deleteIEPPlan
);

router.get(
  "/:id/translate",
  authorize("TEACHER", "PARENT", "ADMIN"),
  validateObjectId("id", "params"),
  getTranslatedIEPPlan
);

export default router;
