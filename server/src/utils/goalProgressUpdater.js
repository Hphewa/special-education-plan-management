import IEPPlan from "../models/iepPlanModel.js";
import { calcProgressPercent, calcGoalStatus } from "./iepProgress.js";

export const applyActivityProgressToGoal = async ({ iepId, goalId, delta }) => {
  const plan = await IEPPlan.findById(iepId);
  if (!plan || !plan.isActive) return { ok: false, message: "IEP Plan not found" };

  const goal = plan.goals.id(goalId);
  if (!goal) return { ok: false, message: "Goal not found in plan" };

  goal.currentValue = (goal.currentValue ?? goal.baselineValue) + delta;

  goal.progressPercent = calcProgressPercent(goal.baselineValue, goal.targetValue, goal.currentValue);
  goal.goalStatus = calcGoalStatus(goal.progressPercent);

  await plan.save();
  return { ok: true, plan };
};
