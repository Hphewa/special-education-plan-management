// server/src/utils/iepAnalytics.js
export function buildGoalAnalytics(goal) {
  const history = Array.isArray(goal.progressHistory) ? goal.progressHistory : [];
  const achievedPercent = Number(goal.progressPercent || 0);
  const lastEvent = history.length ? history[history.length - 1] : null;

  return {
    goalId: goal._id,
    goalTitle: goal.goalTitle,
    goalCategory: goal.goalCategory,
    measurementUnit: goal.measurementUnit,
    baselineValue: goal.baselineValue,
    targetValue: goal.targetValue,
    currentValue: goal.currentValue,
    progressPercent: achievedPercent,
    goalStatus: goal.goalStatus,
    lastUpdate: lastEvent ? lastEvent.date : null,
  };
}

export function buildPlanAnalytics(plan) {
  const goals = plan.goals || [];
  const goalAnalytics = goals.map(buildGoalAnalytics);

  const achievedCount = goalAnalytics.filter((g) => g.goalStatus === "Achieved").length;
  const total = goalAnalytics.length;
  const totalProgress = goalAnalytics.reduce(
    (sum, goal) => sum + Number(goal.progressPercent || 0),
    0
  );

  const overallAchievedPercent = total === 0 ? 0 : Math.round(totalProgress / total);

  return {
    planId: plan._id,
    planTitle: plan.planTitle,
    studentName: plan.studentName,
    academicYear: plan.academicYear,
    planStatus: plan.planStatus,
    overallAchievedPercent,
    achievedGoals: achievedCount,
    totalGoals: total,
    goals: goalAnalytics,
  };
}
