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
