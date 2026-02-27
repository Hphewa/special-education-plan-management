// server/src/utils/iepAnalytics.js
export function buildGoalAnalytics(goal) {
  const history = Array.isArray(goal.progressHistory) ? goal.progressHistory : [];

  // achieved %
  const achievedPercent = Number(goal.progressPercent || 0);

  // weekly trend (last 6 weeks)
  const now = new Date();
  const weeks = [];
  for (let w = 5; w >= 0; w--) {
    const start = new Date(now);
    start.setDate(start.getDate() - w * 7);
    start.setHours(0, 0, 0, 0);

    const end = new Date(start);
    end.setDate(end.getDate() + 7);

    const weekDelta = history
      .filter((h) => {
        const d = new Date(h.date);
        return d >= start && d < end;
      })
      .reduce((sum, h) => sum + (Number(h.delta) || 0), 0);

    weeks.push({
      weekStart: start.toISOString().slice(0, 10),
      weekDelta: Math.round(weekDelta * 10) / 10,
    });
  }

  // last activity evidence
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
    weeklyTrend: weeks,
    lastUpdate: lastEvent ? lastEvent.date : null,
  };
}

export function buildPlanAnalytics(plan) {
  const goals = plan.goals || [];
  const goalAnalytics = goals.map(buildGoalAnalytics);

  const achievedCount = goalAnalytics.filter((g) => g.goalStatus === "Achieved").length;
  const total = goalAnalytics.length;

  const overallAchievedPercent = total === 0 ? 0 : Math.round((achievedCount / total) * 100);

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