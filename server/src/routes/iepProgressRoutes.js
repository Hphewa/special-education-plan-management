import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";
import { validateObjectId } from "../middleware/validateObjectId.js";
import { getIEPProgressSummary, downloadIEPProgressPdf } from "../controllers/iepProgressController.js";

const router = express.Router();

router.use(protect);

// teacher + parent + admin can view summary (your controller checks access too)
router.get(
  "/:iepId/summary",
  allowRoles("TEACHER", "PARENT", "ADMIN"),
  validateObjectId("iepId", "params"),
  getIEPProgressSummary
);

router.get(
  "/:iepId/report.pdf",
  allowRoles("TEACHER", "PARENT", "ADMIN"),
  validateObjectId("iepId", "params"),
  downloadIEPProgressPdf
);

export default router;