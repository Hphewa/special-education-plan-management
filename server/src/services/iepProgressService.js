// server/src/services/iepProgressService.js
import IEPPlan from "../models/iepPlanModel.js";
import { syncGoalProgressFields } from "../utils/iepProgress.js";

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

  const safeDelta = Number(delta);
  if (!Number.isFinite(safeDelta) || safeDelta <= 0) {
    return { ok: false, code: 400, message: "delta must be a positive number" };
  }

  goal.progressHistory = goal.progressHistory || [];
  goal.progressHistory.push({
    date: new Date(),
    delta: safeDelta,
    source,
    activityId,
    studentActivityId,
    note,
  });
  syncGoalProgressFields(goal);

  await plan.save();
  return { ok: true, plan, goal };
}

export async function revertIEPProgress({
  iepId,
  goalId,
  studentActivityId = null,
  activityId = null,
}) {
  const plan = await IEPPlan.findById(iepId);
  if (!plan || !plan.isActive) return { ok: false, code: 404, message: "IEP Plan not found" };

  const goal = plan.goals.id(goalId);
  if (!goal) return { ok: false, code: 404, message: "Goal not found in plan" };

  const history = Array.isArray(goal.progressHistory) ? goal.progressHistory : [];

  const matchedEntries = history.filter((entry) => {
    if (studentActivityId && String(entry.studentActivityId || "") === String(studentActivityId)) {
      return true;
    }
    if (activityId && String(entry.activityId || "") === String(activityId)) {
      return true;
    }
    return false;
  });

  if (matchedEntries.length === 0) {
    return { ok: true, plan, goal, removedDelta: 0 };
  }

  goal.progressHistory = history.filter((entry) => {
    if (studentActivityId && String(entry.studentActivityId || "") === String(studentActivityId)) {
      return false;
    }
    if (activityId && String(entry.activityId || "") === String(activityId)) {
      return false;
    }
    return true;
  });

  const removedDelta = matchedEntries.reduce((sum, entry) => sum + (Number(entry.delta) || 0), 0);
  syncGoalProgressFields(goal);

  await plan.save();
  return { ok: true, plan, goal, removedDelta };
}

export function computeDelta({ activityType, quizScore, fixed = 1 }) {
  if (activityType === "QUIZ") return Math.max(0, Number(quizScore) || 0);
  return Math.max(0, Number(fixed) || 1);
}
