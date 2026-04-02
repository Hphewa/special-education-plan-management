import { useMemo, useState } from "react";
import { Badge, Button, Card, EmptyState, Notice } from "../../components/ui.jsx";
import { getIEPCopy, translateIEPEnum } from "../../lib/iepUiCopy.js";
import { formatDate, formatDateTime } from "../../lib/utils.js";

function clampPercent(value) {
  const next = Number(value || 0);
  return Math.max(0, Math.min(100, Math.round(next)));
}

function getAverageGoalProgress(goals = []) {
  if (!goals.length) return 0;
  const total = goals.reduce((sum, goal) => sum + Number(goal.progressPercent || 0), 0);
  return Math.round(total / goals.length);
}

function buildHistoryEntries(plan) {
  const goals = Array.isArray(plan?.goals) ? plan.goals : [];

  return goals
    .flatMap((goal) =>
      (goal.progressHistory || []).map((entry, index) => ({
        id: `${goal._id || goal.goalTitle}-${entry.date}-${index}`,
        goalTitle: goal.goalTitle,
        goalStatus: goal.goalStatus,
        currentValue: goal.currentValue,
        delta: Number(entry.delta || 0),
        source: entry.source || "UPDATE",
        note: entry.note || "",
        date: entry.date,
      }))
    )
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}

function getGoalTone(status) {
  if (status === "Achieved") return "green";
  if (status === "In Progress") return "orange";
  return "slate";
}

function clampVisualValue(value, min, max) {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function buildGoalStepChartData(goal, planGoal) {
  const baselineValue = Number(goal.baselineValue ?? 0);
  const history = Array.isArray(planGoal?.progressHistory) ? [...planGoal.progressHistory] : [];

  history.sort((a, b) => new Date(a.date) - new Date(b.date));

  const points = [
    {
      label: "BASELINE",
      date: planGoal?.createdAt || history[0]?.date || null,
      value: baselineValue,
      source: "BASELINE",
      delta: 0,
      note: "",
      isRecordedUpdate: false,
    },
  ];

  let runningValue = baselineValue;

  history.forEach((entry) => {
    runningValue += Number(entry.delta || 0);
    points.push({
      label: "UPDATE",
      date: entry.date,
      value: runningValue,
      source: entry.source || "UPDATE",
      delta: Number(entry.delta || 0),
      note: entry.note || "",
      isRecordedUpdate: true,
    });
  });

  return points;
}

function GoalProgressChart({ goals, language, copy }) {
  const maxBars = Math.max(...goals.map((goal) => Number(goal.progressPercent || 0)), 100);

  return (
    <div className="space-y-4">
      {goals.map((goal) => {
        const progress = clampPercent(goal.progressPercent);
        const width = maxBars === 0 || progress === 0 ? 0 : (progress / maxBars) * 100;
        const goalTitle = goal.displayGoalTitle || goal.goalTitle;

        return (
          <div key={goal.goalId} className="rounded-[24px] bg-white/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">{goalTitle}</p>
                <p className="mt-1 text-xs uppercase tracking-[0.16em] text-slate-500">
                  {translateIEPEnum(language, "goalCategory", goal.goalCategory)} |{" "}
                  {translateIEPEnum(language, "measurementUnit", goal.measurementUnit)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={getGoalTone(goal.goalStatus)}>
                  {translateIEPEnum(language, "goalStatus", goal.goalStatus)}
                </Badge>
                <span className="text-sm font-semibold text-slate-700">{progress}%</span>
              </div>
            </div>

            <div className="mt-4 h-4 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[linear-gradient(90deg,#7CC7B5,#B6D95D)]"
                style={{ width: `${width}%` }}
              />
            </div>

            <div className="mt-3 grid gap-2 text-xs text-slate-500 md:grid-cols-3">
              <p>{copy.baseline}: {goal.baselineValue}</p>
              <p>{copy.current}: {goal.currentValue}</p>
              <p>{copy.target}: {goal.targetValue}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function GoalStepChartCard({ goal, planGoal, language, copy }) {
  const [activePoint, setActivePoint] = useState(null);
  const chartPoints = useMemo(() => buildGoalStepChartData(goal, planGoal), [goal, planGoal]);
  const goalTitle = goal.displayGoalTitle || goal.goalTitle;
  const targetValue = Number(goal.targetValue ?? goal.baselineValue ?? 0);
  const baselineValue = Number(goal.baselineValue ?? 0);
  const currentValue = Number(goal.currentValue ?? baselineValue);
  const recordedUpdates = chartPoints.filter((point) => point.isRecordedUpdate).length;
  const yValues = [...chartPoints.map((point) => Number(point.value || 0)), targetValue, currentValue];
  const minValue = Math.min(...yValues);
  const maxValue = Math.max(...yValues);
  const valuePadding = Math.max(4, Math.ceil((maxValue - minValue || 10) * 0.15));
  const domainMin = minValue - valuePadding;
  const domainMax = maxValue + valuePadding;
  const remainingValue = targetValue - currentValue;
  const width = 720;
  const height = 250;
  const paddingLeft = 54;
  const paddingRight = 28;
  const paddingTop = 24;
  const paddingBottom = 42;
  const innerWidth = width - paddingLeft - paddingRight;
  const innerHeight = height - paddingTop - paddingBottom;

  const pointsWithCoords = chartPoints.map((point, index) => {
    const x =
      paddingLeft + (index * innerWidth) / Math.max(chartPoints.length - 1, 1);
    const safeValue = clampVisualValue(Number(point.value || 0), domainMin, domainMax);
    const y =
      paddingTop + ((domainMax - safeValue) / Math.max(domainMax - domainMin, 1)) * innerHeight;

    return { ...point, x, y };
  });

  const stepPath = pointsWithCoords.reduce((segments, point, index) => {
    if (index === 0) {
      return `M ${point.x} ${point.y}`;
    }

    const previous = pointsWithCoords[index - 1];
    return `${segments} L ${point.x} ${previous.y} L ${point.x} ${point.y}`;
  }, "");
  const finalPoint = pointsWithCoords[pointsWithCoords.length - 1];
  const extendedStepPath = finalPoint
    ? `${stepPath} L ${width - paddingRight} ${finalPoint.y}`
    : "";

  const targetY =
    paddingTop +
    ((domainMax - clampVisualValue(targetValue, domainMin, domainMax)) /
      Math.max(domainMax - domainMin, 1)) *
      innerHeight;

  const yTicks = Array.from({ length: 4 }, (_, index) => {
    const value = domainMin + ((domainMax - domainMin) * index) / 3;
    const y =
      paddingTop + ((domainMax - value) / Math.max(domainMax - domainMin, 1)) * innerHeight;
    return { value: Math.round(value * 10) / 10, y };
  });

  return (
    <div className="rounded-[28px] border border-white/70 bg-white/75 p-5 shadow-[0_14px_30px_rgba(148,163,184,0.08)]">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xl font-bold text-slate-900">{goalTitle}</p>
          <p className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-500">
            {translateIEPEnum(language, "goalCategory", goal.goalCategory)} |{" "}
            {translateIEPEnum(language, "measurementUnit", goal.measurementUnit)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={getGoalTone(goal.goalStatus)}>
            {translateIEPEnum(language, "goalStatus", goal.goalStatus)}
          </Badge>
          <span className="text-sm font-semibold text-slate-700">{clampPercent(goal.progressPercent)}%</span>
        </div>
      </div>

      <div className="mt-5 rounded-[24px] border border-slate-200/70 bg-[linear-gradient(180deg,rgba(248,250,252,0.96),rgba(255,255,255,0.92))] p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
            {copy.progressJourneyGraph}
          </p>
          {recordedUpdates === 0 ? (
            <p className="text-xs font-medium text-slate-500">{copy.noRecordedUpdates}</p>
          ) : null}
        </div>

        <div className="relative overflow-x-auto">
          <svg viewBox={`0 0 ${width} ${height}`} className="min-w-[680px]">
            <defs>
              <linearGradient id={`step-line-${goal.goalId}`} x1="0%" x2="100%" y1="0%" y2="0%">
                <stop offset="0%" stopColor="#7CC7B5" />
                <stop offset="100%" stopColor="#5B7BE0" />
              </linearGradient>
            </defs>

            {yTicks.map((tick) => (
              <g key={`${goal.goalId}-tick-${tick.value}`}>
                <line
                  x1={paddingLeft}
                  y1={tick.y}
                  x2={width - paddingRight}
                  y2={tick.y}
                  stroke="#E2E8F0"
                  strokeWidth="1"
                />
                <text
                  x={paddingLeft - 10}
                  y={tick.y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#64748B"
                >
                  {tick.value}
                </text>
              </g>
            ))}

            <line
              x1={paddingLeft}
              y1={targetY}
              x2={width - paddingRight}
              y2={targetY}
              stroke="#F59E0B"
              strokeWidth="1.5"
              strokeDasharray="6 6"
            />
            <text
              x={width - paddingRight}
              y={targetY - 8}
              textAnchor="end"
              fontSize="11"
              fill="#B45309"
            >
              {copy.target}: {targetValue}
            </text>

            <line
              x1={paddingLeft}
              y1={paddingTop}
              x2={paddingLeft}
              y2={height - paddingBottom}
              stroke="#CBD5E1"
              strokeWidth="1.5"
            />
            <line
              x1={paddingLeft}
              y1={height - paddingBottom}
              x2={width - paddingRight}
              y2={height - paddingBottom}
              stroke="#CBD5E1"
              strokeWidth="1.5"
            />

            <path
              d={extendedStepPath}
              fill="none"
              stroke={`url(#step-line-${goal.goalId})`}
              strokeWidth="4"
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {pointsWithCoords.map((point, index) => (
              <g key={`${goal.goalId}-point-${index}`}>
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={point.isRecordedUpdate ? 5.5 : 4}
                  fill={point.isRecordedUpdate ? "#2563EB" : "#FFFFFF"}
                  stroke={point.isRecordedUpdate ? "#FFFFFF" : "#7CC7B5"}
                  strokeWidth="2.5"
                  onMouseEnter={() => setActivePoint(point)}
                  onMouseLeave={() => setActivePoint(null)}
                />
                <text
                  x={point.x}
                  y={height - 12}
                  textAnchor="middle"
                  fontSize="11"
                  fill="#64748B"
                >
                  {point.date ? formatDate(point.date) : index === 0 ? copy.start : copy.currentPoint}
                </text>
              </g>
            ))}
          </svg>

          {activePoint ? (
            <div className="pointer-events-none absolute right-4 top-4 max-w-[240px] rounded-[18px] border border-slate-200 bg-white/95 p-3 shadow-[0_18px_40px_rgba(15,23,42,0.16)] backdrop-blur">
              <p className="text-sm font-semibold text-slate-900">
                {activePoint.date ? formatDateTime(activePoint.date) : copy.start}
              </p>
              <div className="mt-2 space-y-1 text-xs text-slate-600">
                <p>
                  {copy.source}: {translateIEPEnum(language, "progressSource", activePoint.source)}
                </p>
                <p>
                  {copy.delta}: {activePoint.delta > 0 ? "+" : ""}
                  {activePoint.delta}
                </p>
                <p>{copy.resultingValue}: {activePoint.value}</p>
                {activePoint.note ? <p>{copy.note}: {activePoint.note}</p> : null}
              </div>
            </div>
          ) : null}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <div className="rounded-[20px] bg-white/80 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{copy.baseline}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{baselineValue}</p>
          </div>
          <div className="rounded-[20px] bg-white/80 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{copy.current}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{currentValue}</p>
          </div>
          <div className="rounded-[20px] bg-white/80 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{copy.target}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{targetValue}</p>
          </div>
          <div className="rounded-[20px] bg-white/80 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{copy.remaining}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{remainingValue}</p>
          </div>
          <div className="rounded-[20px] bg-white/80 px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{copy.recordedUpdates}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{recordedUpdates}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function GoalJourneyGraph({ summaryGoals, planGoals, language, copy }) {
  return (
    <div className="space-y-5">
      {summaryGoals.map((goal) => {
        const planGoal = (planGoals || []).find((item) => String(item._id) === String(goal.goalId));
        return (
          <GoalStepChartCard
            key={goal.goalId}
            goal={goal}
            planGoal={planGoal}
            language={language}
            copy={copy}
          />
        );
      })}
    </div>
  );
}

function ProgressTimeline({ entries, language, copy }) {
  if (!entries.length) {
    return <p className="text-sm text-slate-500">{copy.noGoalHistory}</p>;
  }

  return (
    <div className="space-y-4">
      {entries.map((entry) => (
        <div key={entry.id} className="rounded-[24px] bg-white/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-900">{entry.goalTitle}</p>
              <p className="mt-1 text-xs uppercase tracking-[0.14em] text-slate-500">
                {translateIEPEnum(language, "progressSource", entry.source)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={getGoalTone(entry.goalStatus)}>
                {translateIEPEnum(language, "goalStatus", entry.goalStatus)}
              </Badge>
              <span className="text-sm font-semibold text-slate-700">
                {entry.delta > 0 ? "+" : ""}
                {entry.delta}
              </span>
            </div>
          </div>

          <div className="mt-3 grid gap-2 text-sm text-slate-600 md:grid-cols-2">
            <p>{formatDateTime(entry.date)}</p>
            <p>{copy.currentGoalValue}: {entry.currentValue}</p>
          </div>

          {entry.note ? <p className="mt-3 text-sm text-slate-600">{entry.note}</p> : null}
        </div>
      ))}
    </div>
  );
}

export default function IEPProgressPanel({
  summary,
  plan,
  loading,
  error,
  onDownloadReport,
  downloadingReport,
  language = "en",
}) {
  const progressCopy = getIEPCopy(language).progress;

  if (loading) {
    return <Notice>{progressCopy.noProgressInsights}</Notice>;
  }

  if (error && !summary) {
    return <EmptyState title={progressCopy.noProgressDataTitle} text={error} />;
  }

  if (!summary) {
    return <EmptyState title={progressCopy.noProgressDataTitle} text={progressCopy.noProgressDataText} />;
  }

  const averageProgress = getAverageGoalProgress(summary.goals || []);
  const historyEntries = buildHistoryEntries(plan);
  const overallPercent = clampPercent(summary.overallAchievedPercent);
  const planGoals = Array.isArray(plan?.goals) ? plan.goals : [];
  const localizedSummaryGoals = (summary.goals || []).map((goal, index) => {
    const localizedGoal =
      planGoals.find((planGoal) => String(planGoal._id) === String(goal.goalId)) || planGoals[index];

    return {
      ...goal,
      displayGoalTitle: localizedGoal?.goalTitle || goal.goalTitle,
    };
  });

  return (
    <div className="space-y-6">
      <div className="grid gap-4 xl:grid-cols-[280px_1fr]">
        <Card className="bg-[linear-gradient(160deg,rgba(255,255,255,0.92),rgba(232,245,234,0.88))]">
          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{progressCopy.overallGoalCompletion}</p>
          <div className="mt-5 flex items-center justify-center">
            <div
              className="flex h-40 w-40 items-center justify-center rounded-full"
              style={{
                background: `conic-gradient(#7CC7B5 ${overallPercent}%, #E2E8F0 ${overallPercent}% 100%)`,
              }}
            >
              <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-white">
                <span className="text-3xl font-extrabold text-slate-900">{overallPercent}%</span>
                <span className="mt-1 text-xs uppercase tracking-[0.16em] text-slate-500">{progressCopy.achieved}</span>
              </div>
            </div>
          </div>
          <div className="mt-5 space-y-2 text-sm text-slate-600">
            <p>{summary.achievedGoals} {progressCopy.achievedGoals}</p>
            <p>{summary.totalGoals} {progressCopy.totalGoals}</p>
            <p>{progressCopy.averageGoalProgress} {averageProgress}%</p>
          </div>
          <div className="mt-5">
            <Button variant="secondary" onClick={onDownloadReport} disabled={downloadingReport}>
              {downloadingReport ? progressCopy.preparingReport : progressCopy.downloadReport}
            </Button>
          </div>
        </Card>

        <div className="grid gap-4 md:grid-cols-3">
          <Card className="bg-[linear-gradient(145deg,rgba(255,255,255,0.92),rgba(231,243,255,0.82))]">
            <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{progressCopy.averageProgress}</p>
            <p className="mt-4 text-4xl font-extrabold text-slate-900">{averageProgress}%</p>
            <p className="mt-2 text-sm text-slate-600">{progressCopy.averageProgressHint}</p>
          </Card>
          <Card className="bg-[linear-gradient(145deg,rgba(255,255,255,0.92),rgba(255,243,221,0.88))]">
            <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{progressCopy.latestPlanStatus}</p>
            <p className="mt-4 text-4xl font-extrabold text-slate-900">
              {translateIEPEnum(language, "planStatus", summary.planStatus)}
            </p>
            <p className="mt-2 text-sm text-slate-600">
              {summary.studentName} | {summary.academicYear}
            </p>
          </Card>
          <Card className="bg-[linear-gradient(145deg,rgba(255,255,255,0.92),rgba(243,236,255,0.88))]">
            <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{progressCopy.trackedGoals}</p>
            <p className="mt-4 text-4xl font-extrabold text-slate-900">{summary.totalGoals}</p>
            <p className="mt-2 text-sm text-slate-600">{progressCopy.trackedGoalsHint}</p>
          </Card>
        </div>
      </div>

      <Card>
        <h2 className="section-title text-2xl font-bold text-slate-900">{progressCopy.goalProgressComparison}</h2>
        <p className="mt-2 text-sm text-slate-600">{progressCopy.goalProgressComparisonHint}</p>
        <div className="mt-5">
          <GoalProgressChart goals={localizedSummaryGoals} language={language} copy={progressCopy} />
        </div>
      </Card>

      <Card>
        <h2 className="section-title text-2xl font-bold text-slate-900">{progressCopy.progressJourneyGraph}</h2>
        <p className="mt-2 text-sm text-slate-600">{progressCopy.progressJourneyGraphHint}</p>
        <div className="mt-5">
          <GoalJourneyGraph
            summaryGoals={localizedSummaryGoals}
            planGoals={planGoals}
            language={language}
            copy={progressCopy}
          />
        </div>
      </Card>

      <Card>
        <h2 className="section-title text-2xl font-bold text-slate-900">{progressCopy.progressHistoryTimeline}</h2>
        <p className="mt-2 text-sm text-slate-600">{progressCopy.progressHistoryTimelineHint}</p>
        <div className="mt-5">
          <ProgressTimeline entries={historyEntries} language={language} copy={progressCopy} />
        </div>
      </Card>
    </div>
  );
}
