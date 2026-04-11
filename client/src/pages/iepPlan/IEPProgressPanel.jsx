import { useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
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
                className="h-full rounded-full bg-[linear-gradient(90deg,#7CC7B5,#B6D95D)] transition-all duration-700"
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

function ChartTooltip({ active, payload, language, copy }) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  const deltaNum = Number(point.delta);

  return (
    <div className="rounded-[16px] border border-slate-200/80 bg-white/98 p-3.5 shadow-[0_12px_32px_rgba(15,23,42,0.14)] backdrop-blur-sm">
      <p className="text-sm font-semibold text-slate-900">
        {point.date ? formatDateTime(point.date) : copy.start}
      </p>
      <div className="mt-2.5 space-y-1.5 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-slate-500">{copy.source}:</span>
          <span className="font-medium text-slate-800">
            {translateIEPEnum(language, "progressSource", point.source)}
          </span>
        </div>
        {point.isRecordedUpdate ? (
          <div className="flex items-center gap-2">
            <span className="text-slate-500">{copy.delta}:</span>
            <span
              className={[
                "font-semibold",
                deltaNum > 0 ? "text-emerald-600" : deltaNum < 0 ? "text-rose-500" : "text-slate-600",
              ].join(" ")}
            >
              {deltaNum > 0 ? "+" : ""}
              {deltaNum}
            </span>
          </div>
        ) : null}
        <div className="flex items-center gap-2">
          <span className="text-slate-500">{copy.resultingValue}:</span>
          <span className="text-base font-bold text-slate-900">{point.value}</span>
        </div>
        {point.note ? (
          <div className="mt-1 border-t border-slate-100 pt-1.5 text-slate-500 italic">
            {point.note}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function CustomDot(props) {
  const { cx, cy, payload } = props;
  if (cx == null || cy == null) return null;

  if (payload.isRecordedUpdate) {
    return (
      <g key={`dot-update-${cx}-${cy}`}>
        <circle cx={cx} cy={cy} r={7} fill="#2563EB" fillOpacity={0.15} />
        <circle cx={cx} cy={cy} r={5} fill="#2563EB" stroke="#ffffff" strokeWidth={2} />
      </g>
    );
  }

  return (
    <g key={`dot-baseline-${cx}-${cy}`}>
      <circle cx={cx} cy={cy} r={7} fill="#7CC7B5" fillOpacity={0.2} />
      <circle cx={cx} cy={cy} r={5} fill="#ffffff" stroke="#7CC7B5" strokeWidth={2.5} />
    </g>
  );
}

function CustomActiveDot(props) {
  const { cx, cy } = props;
  if (cx == null || cy == null) return null;
  return (
    <g>
      <circle cx={cx} cy={cy} r={10} fill="#2563EB" fillOpacity={0.12} />
      <circle cx={cx} cy={cy} r={6} fill="#2563EB" stroke="#ffffff" strokeWidth={2.5} />
    </g>
  );
}

function GoalStepChartCard({ goal, planGoal, language, copy }) {
  const chartPoints = useMemo(() => buildGoalStepChartData(goal, planGoal), [goal, planGoal]);
  const goalTitle = goal.displayGoalTitle || goal.goalTitle;
  const targetValue = Number(goal.targetValue ?? goal.baselineValue ?? 0);
  const baselineValue = Number(goal.baselineValue ?? 0);
  const currentValue = Number(goal.currentValue ?? baselineValue);
  const recordedUpdates = chartPoints.filter((p) => p.isRecordedUpdate).length;
  const remainingValue = targetValue - currentValue;

  const chartData = chartPoints.map((point, index) => ({
    ...point,
    xLabel: point.date
      ? formatDate(point.date)
      : index === 0
        ? copy.start
        : copy.currentPoint,
  }));

  const yValues = chartData.map((p) => Number(p.value || 0));
  const yMin = Math.min(...yValues, targetValue);
  const yMax = Math.max(...yValues, targetValue);
  const yPad = Math.max(5, Math.ceil((yMax - yMin || 10) * 0.18));
  const domainMin = yMin - yPad;
  const domainMax = yMax + yPad;

  const areaGradientId = `area-fill-${goal.goalId}`;
  const strokeGradientId = `area-stroke-${goal.goalId}`;

  const progressPct = clampPercent(goal.progressPercent);

  return (
    <div className="rounded-[28px] border border-white/70 bg-white/75 p-5 shadow-[0_14px_30px_rgba(148,163,184,0.08)]">
      {/* ── Header ── */}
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
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-sm font-bold text-slate-700">
            {progressPct}%
          </span>
        </div>
      </div>

      {/* ── Chart card ── */}
      <div className="mt-5 rounded-[24px] border border-slate-200/60 bg-gradient-to-b from-slate-50/95 to-white/90 p-5">
        {/* Top bar: title + legend */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
            {copy.progressJourneyGraph}
          </p>
          <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full border-2 border-[#7CC7B5] bg-white" />
              {copy.baseline}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#2563EB]" />
              {copy.recordedUpdates}
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className="inline-block h-0 w-5 border-t-2 border-dashed"
                style={{ borderColor: "#F59E0B" }}
              />
              {copy.target}
            </span>
          </div>
        </div>

        {recordedUpdates === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">{copy.noRecordedUpdates}</p>
        ) : null}

        {/* Recharts Area Chart */}
        <ResponsiveContainer width="100%" height={230}>
          <AreaChart data={chartData} margin={{ top: 10, right: 16, left: -4, bottom: 24 }}>
            {/* Gradient defs */}
            <defs>
              <linearGradient id={areaGradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7CC7B5" stopOpacity={0.28} />
                <stop offset="85%" stopColor="#7CC7B5" stopOpacity={0.03} />
              </linearGradient>
              <linearGradient id={strokeGradientId} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#7CC7B5" />
                <stop offset="100%" stopColor="#5B7BE0" />
              </linearGradient>
            </defs>

            {/* Grid */}
            <CartesianGrid
              strokeDasharray="4 4"
              stroke="#E2E8F0"
              vertical={false}
            />

            {/* Axes */}
            <XAxis
              dataKey="xLabel"
              tick={{ fontSize: 11, fill: "#94A3B8" }}
              tickLine={false}
              axisLine={{ stroke: "#E2E8F0" }}
              dy={10}
              interval="preserveStartEnd"
            />
            <YAxis
              domain={[domainMin, domainMax]}
              tick={{ fontSize: 11, fill: "#94A3B8" }}
              tickLine={false}
              axisLine={false}
              width={40}
              tickCount={5}
            />

            {/* Tooltip */}
            <RechartsTooltip
              content={<ChartTooltip language={language} copy={copy} />}
              cursor={{ stroke: "#CBD5E1", strokeWidth: 1, strokeDasharray: "4 2" }}
            />

            {/* Target reference line */}
            <ReferenceLine
              y={targetValue}
              stroke="#F59E0B"
              strokeDasharray="7 4"
              strokeWidth={1.8}
              label={{
                value: `${copy.target}: ${targetValue}`,
                position: "insideTopRight",
                fontSize: 11,
                fill: "#B45309",
                fontWeight: 600,
                dy: -6,
              }}
            />

            {/* Area + Line */}
            <Area
              type="monotone"
              dataKey="value"
              stroke={`url(#${strokeGradientId})`}
              strokeWidth={3}
              fill={`url(#${areaGradientId})`}
              dot={<CustomDot />}
              activeDot={<CustomActiveDot />}
              isAnimationActive
              animationDuration={800}
              animationEasing="ease-out"
            />
          </AreaChart>
        </ResponsiveContainer>

        {/* ── 5 stat chips ── */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {[
            { label: copy.baseline, value: baselineValue, color: "text-teal-700" },
            { label: copy.current, value: currentValue, color: "text-blue-700" },
            { label: copy.target, value: targetValue, color: "text-amber-700" },
            {
              label: copy.remaining,
              value: remainingValue,
              color: remainingValue <= 0 ? "text-emerald-600" : "text-rose-600",
            },
            { label: copy.recordedUpdates, value: recordedUpdates, color: "text-slate-700" },
          ].map(({ label, value, color }) => (
            <div
              key={label}
              className="rounded-[20px] bg-white/80 px-4 py-3 shadow-[0_2px_8px_rgba(148,163,184,0.08)]"
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                {label}
              </p>
              <p className={`mt-2 text-2xl font-bold ${color}`}>{value}</p>
            </div>
          ))}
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
