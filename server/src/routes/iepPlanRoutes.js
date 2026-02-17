import express from "express";
import {
  createIEPPlan,
  getIEPPlans,
  getIEPPlanById,
  updateIEPPlan,
  deleteIEPPlan,
} from "../controllers/iepPlanController.js";

import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

// All routes require login
router.use(protect);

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
