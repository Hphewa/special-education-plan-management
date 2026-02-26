// server/src/controllers/iepProgressController.js
import mongoose from "mongoose";
import IEPPlan from "../models/iepPlanModel.js";
import { successResponse } from "../utils/response.js";
import { buildPlanAnalytics } from "../utils/iepAnalytics.js";
import { generateIEPProgressPdfBuffer } from "../utils/pdf/iepProgressReportPdf.js";

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

export const getIEPProgressSummary = async (req, res, next) => {
  try {
    const { iepId } = req.params;
    if (!isValidObjectId(iepId)) return res.status(400).json({ message: "Invalid iepId" });

    const plan = await IEPPlan.findById(iepId);
    if (!plan || !plan.isActive) return res.status(404).json({ message: "IEP Plan not found" });

    // ✅ teacher ownership rule
    if (req.user.role === "TEACHER" && String(plan.createdByTeacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "Access denied" });
    }

    // ✅ parent rule (only ACTIVE + own child) — you can reuse your existing checks if needed
    if (req.user.role === "PARENT" && plan.planStatus !== "ACTIVE") {
      return res.status(403).json({ message: "Plan not accessible until activated by teacher" });
    }

    const analytics = buildPlanAnalytics(plan);
    return successResponse(res, 200, "IEP progress summary", analytics);
  } catch (err) {
    next(err);
  }
};

export const downloadIEPProgressPdf = async (req, res, next) => {
  try {
    const { iepId } = req.params;
    if (!isValidObjectId(iepId)) return res.status(400).json({ message: "Invalid iepId" });

    const plan = await IEPPlan.findById(iepId);
    if (!plan || !plan.isActive) return res.status(404).json({ message: "IEP Plan not found" });

    if (req.user.role === "TEACHER" && String(plan.createdByTeacherId) !== String(req.user._id)) {
      return res.status(403).json({ message: "Access denied" });
    }

    if (req.user.role === "PARENT" && plan.planStatus !== "ACTIVE") {
      return res.status(403).json({ message: "Plan not accessible until activated by teacher" });
    }

    const analytics = buildPlanAnalytics(plan);

    const pdfBuffer = await generateIEPProgressPdfBuffer({ plan, analytics });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="IEP-Progress-${iepId}.pdf"`);
    return res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
};