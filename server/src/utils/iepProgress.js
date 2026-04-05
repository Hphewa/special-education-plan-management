export const calcProgressPercent = (baseline, target, current) => {
  const denom = target - baseline;
  if (denom <= 0) return 0;

  const raw = ((current - baseline) / denom) * 100;
  const clamped = Math.max(0, Math.min(100, raw));
  return Math.round(clamped * 10) / 10; // 1 decimal
};

export const calcGoalStatus = (progressPercent) => {
  if (progressPercent <= 0) return "Not Started";
  if (progressPercent >= 100) return "Achieved";
  return "In Progress";
};

export const deriveCurrentValueFromHistory = (goal = {}) => {
  const baselineValue = Number(goal?.baselineValue ?? 0);
  const history = Array.isArray(goal?.progressHistory) ? goal.progressHistory : [];
  const totalDelta = history.reduce((sum, entry) => sum + (Number(entry?.delta) || 0), 0);
  return baselineValue + totalDelta;
};

export const syncGoalProgressFields = (goal) => {
  if (!goal) return goal;

  const currentValue = deriveCurrentValueFromHistory(goal);
  const progressPercent = calcProgressPercent(goal.baselineValue, goal.targetValue, currentValue);
  const goalStatus = calcGoalStatus(progressPercent);

  goal.currentValue = currentValue;
  goal.progressPercent = progressPercent;
  goal.goalStatus = goalStatus;

  return goal;
};

export const syncPlanGoalProgressFields = (plan) => {
  if (!plan || !Array.isArray(plan.goals)) return plan;
  plan.goals.forEach((goal) => syncGoalProgressFields(goal));
  return plan;
};
