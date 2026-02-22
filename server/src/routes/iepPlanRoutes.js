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

const router = express.Router();

// All routes require login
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

/**
 * TEACHER + PARENT can view single plan
 */
router.get("/:id", authorize("TEACHER", "PARENT"), getIEPPlanById);

export default router;
