import express from "express";
import IEPPlan from "../models/iepPlanModel.js";
import { protect } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// create mock iep plan (Teacher only) for testing
router.post("/mock", protect, allowRoles("TEACHER"), async (req, res, next) => {
  try {
    const { studentId, title } = req.body;
    const plan = await IEPPlan.create({ studentId, title: title || "Mock IEP Plan" });
    res.status(201).json(plan);
  } catch (err) {
    next(err);
  }
});

export default router;
