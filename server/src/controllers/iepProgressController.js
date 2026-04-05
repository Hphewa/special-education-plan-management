// server/src/controllers/iepProgressController.js
import mongoose from "mongoose";
import IEPPlan from "../models/iepPlanModel.js";
import Student from "../models/studentModel.js";
import StudentActivity from "../models/studentActivityModel.js";
import { successResponse } from "../utils/response.js";
import { buildPlanAnalytics } from "../utils/iepAnalytics.js";
import { generateIEPProgressPdfBuffer } from "../utils/pdf/iepProgressReportPdf.js";
import { syncPlanGoalProgressFields } from "../utils/iepProgress.js";

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const buildParentStudentFilter = (parentUserId) => ({
  $or: [{ parentId: parentUserId }, { "parentInfo.parentUser": parentUserId }],
});

async function ensureProgressAccess(plan, user) {
  if (user.role === "ADMIN") return { ok: true };

  if (user.role === "TEACHER") {
    if (String(plan.createdByTeacherId) !== String(user._id)) {
      return { ok: false, code: 403, message: "Access denied" };
    }
    return { ok: true };
  }

  if (user.role === "PARENT") {
    if (plan.planStatus !== "ACTIVE") {
      return { ok: false, code: 403, message: "Plan not accessible until activated by teacher" };
    }

    const ownsStudent = await Student.exists({
      _id: plan.studentId,
      ...buildParentStudentFilter(user._id),
    });

    if (!ownsStudent) {
      return { ok: false, code: 403, message: "Access denied (not your child)" };
    }

    return { ok: true };
  }

  return { ok: false, code: 403, message: "Access denied" };
}

export const getIEPProgressSummary = async (req, res, next) => {
  try {
    const { iepId } = req.params;
    if (!isValidObjectId(iepId)) return res.status(400).json({ message: "Invalid iepId" });

    const plan = await IEPPlan.findById(iepId);
    if (!plan || !plan.isActive) return res.status(404).json({ message: "IEP Plan not found" });

    const access = await ensureProgressAccess(plan, req.user);
    if (!access.ok) {
      return res.status(access.code).json({ message: access.message });
    }

    syncPlanGoalProgressFields(plan);
    await plan.save();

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

    const access = await ensureProgressAccess(plan, req.user);
    if (!access.ok) {
      return res.status(access.code).json({ message: access.message });
    }

    syncPlanGoalProgressFields(plan);
    await plan.save();

    const activities = await StudentActivity.find({ iepId, isActive: { $ne: false } })
      .populate("activityId", "title type quiz requirements")
      .sort({ createdAt: 1 });

    const analytics = buildPlanAnalytics(plan);

    const activitiesByGoal = {};
    for (const a of activities) {
      const key = String(a.goalId);
      if (!activitiesByGoal[key]) activitiesByGoal[key] = [];

      const activityDoc = a.activityId;
      const quizOutOf =
        activityDoc?.type === "QUIZ" ? activityDoc.quiz?.questions?.length || 0 : 0;

      activitiesByGoal[key].push({
        activityTitle: activityDoc?.title || "Unknown Activity",
        activityType: activityDoc?.type || "OTHER",
        activityMode: a.activityMode,
        status: a.status,
        dueDate: a.dueDate,
        completedAt: a.status === "COMPLETED" ? a.updatedAt : null,
        quizScore: a.quizAttempt?.score ?? null,
        quizOutOf,
        submissions: (a.submissions || []).map((s) => ({
          label: s.requirementLabel,
          note: s.note,
          submittedAt: s.submittedAt,
          fileType: s.fileType,
        })),
        feedback: a.teacherFeedback?.comment || "",
        feedbackDate: a.teacherFeedback?.markedAt || null,
      });
    }

    const pdfBuffer = await generateIEPProgressPdfBuffer({
      plan,
      analytics,
      activitiesByGoal,
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="IEP-Progress-${iepId}.pdf"`);
    return res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
};
