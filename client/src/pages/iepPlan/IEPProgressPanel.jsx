import { Badge, Button, Card, EmptyState, Notice } from "../../components/ui.jsx";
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

function buildTrendSeries(goals = []) {
  const byWeek = new Map();

  goals.forEach((goal) => {
    (goal.weeklyTrend || []).forEach((point) => {
      const key = point.weekStart;
      const current = byWeek.get(key) || { weekStart: key, totalDelta: 0 };
      current.totalDelta += Number(point.weekDelta || 0);
      byWeek.set(key, current);
    });
  });

  return Array.from(byWeek.values())
    .sort((a, b) => a.weekStart.localeCompare(b.weekStart))
    .map((point) => ({
      ...point,
      totalDelta: Math.round(point.totalDelta * 10) / 10,
    }));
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

function GoalProgressChart({ goals }) {
  const maxBars = Math.max(...goals.map((goal) => Number(goal.progressPercent || 0)), 100);

  return (
    <div className="space-y-4">
      {goals.map((goal) => {
        const progress = clampPercent(goal.progressPercent);
        const width = maxBars === 0 ? 0 : Math.max(6, (progress / maxBars) * 100);

        return (
          <div key={goal.goalId} className="rounded-[24px] bg-white/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">{goal.goalTitle}</p>
                <p className="mt-1 text-xs uppercase tracking-[0.16em] text-slate-500">
                  {goal.goalCategory} | {goal.measurementUnit}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={getGoalTone(goal.goalStatus)}>{goal.goalStatus}</Badge>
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
              <p>Baseline: {goal.baselineValue}</p>
              <p>Current: {goal.currentValue}</p>
              <p>Target: {goal.targetValue}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ProgressTrendChart({ series }) {
  if (!series.length) {
    return <p className="text-sm text-slate-500">No weekly trend data yet.</p>;
  }

  const values = series.map((point) => point.totalDelta);
  const maxValue = Math.max(...values, 1);
  const minValue = Math.min(...values, 0);
  const range = maxValue - minValue || 1;
  const width = 640;
  const height = 220;
  const paddingX = 32;
  const paddingY = 24;

  const points = series
    .map((point, index) => {
      const x =
        paddingX + (index * (width - paddingX * 2)) / Math.max(series.length - 1, 1);
      const y =
        height -
        paddingY -
        ((point.totalDelta - minValue) / range) * (height - paddingY * 2);
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-[24px] bg-white/70 p-4">
        <svg viewBox={`0 0 ${width} ${height}`} className="min-w-[620px]">
          <defs>
            <linearGradient id="trendLine" x1="0%" x2="100%" y1="0%" y2="0%">
              <stop offset="0%" stopColor="#7CC7B5" />
              <stop offset="100%" stopColor="#E3B23C" />
            </linearGradient>
          </defs>

          <line
            x1={paddingX}
            y1={height - paddingY}
            x2={width - paddingX}
            y2={height - paddingY}
            stroke="#CBD5E1"
            strokeWidth="1.5"
          />
          <line
            x1={paddingX}
            y1={paddingY}
            x2={paddingX}
            y2={height - paddingY}
            stroke="#CBD5E1"
            strokeWidth="1.5"
          />

          <polyline
            fill="none"
            stroke="url(#trendLine)"
            strokeWidth="4"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={points}
          />

          {series.map((point, index) => {
            const x =
              paddingX + (index * (width - paddingX * 2)) / Math.max(series.length - 1, 1);
            const y =
              height -
              paddingY -
              ((point.totalDelta - minValue) / range) * (height - paddingY * 2);

            return (
              <g key={point.weekStart}>
                <circle cx={x} cy={y} r="5" fill="#F59E0B" stroke="#fff" strokeWidth="2" />
                <text x={x} y={height - 6} textAnchor="middle" fontSize="11" fill="#64748B">
                  {formatDate(point.weekStart)}
                </text>
                <text x={x} y={Math.max(16, y - 10)} textAnchor="middle" fontSize="11" fill="#0F172A">
                  {point.totalDelta > 0 ? "+" : ""}
                  {point.totalDelta}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {series.map((point) => (
          <div key={point.weekStart} className="rounded-[22px] bg-white/70 p-4">
            <p className="text-xs uppercase tracking-[0.16em] text-slate-500">{formatDate(point.weekStart)}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {point.totalDelta > 0 ? "+" : ""}
              {point.totalDelta}
            </p>
            <p className="mt-1 text-sm text-slate-600">Net weekly progress change across all goals.</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProgressTimeline({ entries }) {
  if (!entries.length) {
    return <p className="text-sm text-slate-500">No goal history has been recorded yet.</p>;
  }

  return (
    <div className="space-y-4">
      {entries.map((entry) => (
        <div key={entry.id} className="rounded-[24px] bg-white/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-900">{entry.goalTitle}</p>
              <p className="mt-1 text-xs uppercase tracking-[0.14em] text-slate-500">
                {entry.source.replace(/_/g, " ")}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={getGoalTone(entry.goalStatus)}>{entry.goalStatus}</Badge>
              <span className="text-sm font-semibold text-slate-700">
                {entry.delta > 0 ? "+" : ""}
                {entry.delta}
              </span>
            </div>
          </div>

          <div className="mt-3 grid gap-2 text-sm text-slate-600 md:grid-cols-2">
            <p>{formatDateTime(entry.date)}</p>
            <p>Current goal value: {entry.currentValue}</p>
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
}) {
  if (loading) {
    return <Notice>Loading progress insights...</Notice>;
  }

  if (error && !summary) {
    return <EmptyState title="Progress unavailable" text={error} />;
  }

  if (!summary) {
    return <EmptyState title="No progress data" text="Progress analytics will appear after the plan loads." />;
  }

  const averageProgress = getAverageGoalProgress(summary.goals || []);
  const trendSeries = buildTrendSeries(summary.goals || []);
  const historyEntries = buildHistoryEntries(plan);
  const overallPercent = clampPercent(summary.overallAchievedPercent);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 xl:grid-cols-[280px_1fr]">
        <Card className="bg-[linear-gradient(160deg,rgba(255,255,255,0.92),rgba(232,245,234,0.88))]">
          <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Overall goal completion</p>
          <div className="mt-5 flex items-center justify-center">
            <div
              className="flex h-40 w-40 items-center justify-center rounded-full"
              style={{
                background: `conic-gradient(#7CC7B5 ${overallPercent}%, #E2E8F0 ${overallPercent}% 100%)`,
              }}
            >
              <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-white">
                <span className="text-3xl font-extrabold text-slate-900">{overallPercent}%</span>
                <span className="mt-1 text-xs uppercase tracking-[0.16em] text-slate-500">Achieved</span>
              </div>
            </div>
          </div>
          <div className="mt-5 space-y-2 text-sm text-slate-600">
            <p>{summary.achievedGoals} achieved goals</p>
            <p>{summary.totalGoals} total goals</p>
            <p>Average goal progress {averageProgress}%</p>
          </div>
          <div className="mt-5">
            <Button variant="secondary" onClick={onDownloadReport} disabled={downloadingReport}>
              {downloadingReport ? "Preparing report..." : "Download PDF report"}
            </Button>
          </div>
        </Card>

        <div className="grid gap-4 md:grid-cols-3">
          <Card className="bg-[linear-gradient(145deg,rgba(255,255,255,0.92),rgba(231,243,255,0.82))]">
            <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Average progress</p>
            <p className="mt-4 text-4xl font-extrabold text-slate-900">{averageProgress}%</p>
            <p className="mt-2 text-sm text-slate-600">Average `progressPercent` across all goals.</p>
          </Card>
          <Card className="bg-[linear-gradient(145deg,rgba(255,255,255,0.92),rgba(255,243,221,0.88))]">
            <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Latest plan status</p>
            <p className="mt-4 text-4xl font-extrabold text-slate-900">{summary.planStatus}</p>
            <p className="mt-2 text-sm text-slate-600">
              {summary.studentName} | {summary.academicYear}
            </p>
          </Card>
          <Card className="bg-[linear-gradient(145deg,rgba(255,255,255,0.92),rgba(243,236,255,0.88))]">
            <p className="text-xs uppercase tracking-[0.18em] text-slate-500">Tracked goals</p>
            <p className="mt-4 text-4xl font-extrabold text-slate-900">{summary.totalGoals}</p>
            <p className="mt-2 text-sm text-slate-600">Each goal includes trend data for the last 6 weeks.</p>
          </Card>
        </div>
      </div>

      <Card>
        <h2 className="section-title text-2xl font-bold text-slate-900">Goal progress comparison</h2>
        <p className="mt-2 text-sm text-slate-600">
          Compare how close each goal is to its target and which goals have already been achieved.
        </p>
        <div className="mt-5">
          <GoalProgressChart goals={summary.goals || []} />
        </div>
      </Card>

      <Card>
        <h2 className="section-title text-2xl font-bold text-slate-900">Weekly progress graph</h2>
        <p className="mt-2 text-sm text-slate-600">
          This graph combines each goal&apos;s weekly trend so you can spot strong weeks and stalls quickly.
        </p>
        <div className="mt-5">
          <ProgressTrendChart series={trendSeries} />
        </div>
      </Card>

      <Card>
        <h2 className="section-title text-2xl font-bold text-slate-900">Progress history timeline</h2>
        <p className="mt-2 text-sm text-slate-600">
          Every recorded delta is shown here with its source so the progress trail is transparent.
        </p>
        <div className="mt-5">
          <ProgressTimeline entries={historyEntries} />
        </div>
      </Card>
    </div>
  );
}
