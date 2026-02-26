// server/src/services/iepProgressService.js
import IEPPlan from "../models/iepPlanModel.js";
import { calcProgressPercent, calcGoalStatus } from "../utils/iepProgress.js";

export async function applyIEPProgress({
  iepId,
  goalId,
  delta,
  source,
  activityId = null,
  studentActivityId = null,
  note = "",
}) {
  const plan = await IEPPlan.findById(iepId);
  if (!plan || !plan.isActive) return { ok: false, code: 404, message: "IEP Plan not found" };

  const goal = plan.goals.id(goalId);
  if (!goal) return { ok: false, code: 404, message: "Goal not found in plan" };

  // ✅ Prevent weird updates
  const safeDelta = Number(delta);
  if (!Number.isFinite(safeDelta) || safeDelta <= 0) {
    return { ok: false, code: 400, message: "delta must be a positive number" };
  }

  // ✅ update goal values
  const currentBase = goal.currentValue ?? goal.baselineValue ?? 0;
  goal.currentValue = currentBase + safeDelta;

  goal.progressPercent = calcProgressPercent(goal.baselineValue, goal.targetValue, goal.currentValue);
  goal.goalStatus = calcGoalStatus(goal.progressPercent);

  // ✅ log evidence for analytics + PDF
  goal.progressHistory = goal.progressHistory || [];
  goal.progressHistory.push({
    date: new Date(),
    delta: safeDelta,
    source,
    activityId,
    studentActivityId,
    note,
  });

  await plan.save();
  return { ok: true, plan, goal };
}

/**
 * Optional: compute delta more “quality education” way
 */
export function computeDelta({ activityType, quizScore, fixed = 1 }) {
  if (activityType === "QUIZ") return Math.max(0, Number(quizScore) || 0);
  return Math.max(0, Number(fixed) || 1);
}