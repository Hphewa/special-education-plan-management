// iepPlanRoutes.js

import express from "express";
import {
  createIEPPlan,
  getIEPPlans,
  getIEPPlanById,
  updateIEPPlan,
  deleteIEPPlan,
} from "../controllers/iepPlanController.js";

import { protect, authorize } from "../middleware/authMiddleware.js";
import { validateObjectId } from "../middleware/validateObjectId.js";

const router = express.Router();

router.use(protect);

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

export default router;
