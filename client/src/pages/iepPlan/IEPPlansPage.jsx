import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../lib/api.js";
import { useAuth } from "../../context/useAuth.jsx";
import { Badge, Button, Card, EmptyState, Input, Notice, PageIntro, Select } from "../../components/ui.jsx";
import { safeMessage } from "../../lib/utils.js";

const planDateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

function formatPlanDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return planDateFormatter.format(date);
}

function formatPlanDateRange(startDate, endDate) {
  return `${formatPlanDate(startDate)} - ${formatPlanDate(endDate)}`;
}

function formatCountLabel(count, singular) {
  const safeCount = Number(count || 0);
  return `${safeCount} ${singular}${safeCount === 1 ? "" : "s"}`;
}

function clampPercent(value) {
  const percent = Number(value || 0);
  return Math.max(0, Math.min(100, Math.round(percent)));
}

function getGoalProgressMetrics(goals = []) {
  const totalGoals = goals.length;
  const achievedGoals = goals.filter((goal) => goal?.goalStatus === "Achieved").length;
  const inProgressGoals = goals.filter((goal) => goal?.goalStatus === "In Progress").length;
  const goalsWithProgress = goals.filter((goal) => goal?.progressPercent !== null && goal?.progressPercent !== undefined);
  const averageProgress = goalsWithProgress.length
    ? Math.round(
        goalsWithProgress.reduce((sum, goal) => sum + Number(goal.progressPercent || 0), 0) / goalsWithProgress.length
      )
    : 0;

  return {
    totalGoals,
    achievedGoals,
    inProgressGoals,
    averageProgress: clampPercent(averageProgress),
  };
}

function getNextReviewDate(goals = []) {
  const reviewDates = goals
    .map((goal) => goal?.reviewDate)
    .filter(Boolean)
    .map((value) => new Date(value))
    .filter((date) => !Number.isNaN(date.getTime()))
    .sort((a, b) => a - b);

  return reviewDates[0] || null;
}

function getProgressSummary(plan) {
  const goals = Array.isArray(plan?.goals) ? plan.goals : [];
  const metrics = getGoalProgressMetrics(goals);
  const hasGoalData = metrics.totalGoals > 0;

  return {
    ...metrics,
    label: hasGoalData ? `${metrics.averageProgress}% complete` : "Progress not available yet",
    detail: hasGoalData
      ? `${metrics.inProgressGoals} of ${metrics.totalGoals} goals in progress`
      : "No goal progress recorded",
  };
}

function PlanSummaryCard({ plan, canManagePlans, workingId, onActivate }) {
  const priorityCount = Array.isArray(plan?.priorityAreas) ? plan.priorityAreas.length : 0;
  const goals = Array.isArray(plan?.goals) ? plan.goals : [];
  const goalsCount = goals.length;
  const progress = getProgressSummary(plan);
  const nextReviewDate = getNextReviewDate(goals);
  const statusTone =
    plan.planStatus === "ACTIVE" ? "green" : plan.planStatus === "CLOSED" ? "slate" : "orange";

  return (
    <div className="rounded-[24px] bg-white/75 p-5 sm:p-6">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(260px,0.9fr)]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-3 lg:hidden">
            <Badge tone={statusTone}>{plan.planStatus}</Badge>
          </div>

          <p className="text-xl font-bold text-slate-900 sm:text-2xl">{plan.planTitle}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
            <span className="text-base font-semibold text-slate-900 sm:text-lg">
              {plan.studentName || "Unknown student"}
            </span>
            <span className="hidden text-slate-300 sm:inline">|</span>
            <span>{plan.academicYear || "-"}</span>
          </div>

          <div className="mt-4 grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
            <div className="rounded-[20px] bg-white/70 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Duration</p>
              <p className="mt-2 font-medium text-slate-800">{formatPlanDateRange(plan.startDate, plan.endDate)}</p>
            </div>
            <div className="rounded-[20px] bg-white/70 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Progress summary</p>
              <p className="mt-2 font-medium text-slate-800">{progress.detail}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Badge tone="blue">{formatCountLabel(priorityCount, "Priority Area")}</Badge>
            <Badge tone="slate">{formatCountLabel(goalsCount, "Goal")}</Badge>
          </div>
        </div>

        <div className="rounded-[22px] bg-[linear-gradient(145deg,rgba(255,255,255,0.92),rgba(231,243,255,0.72))] p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Status</p>
              <div className="mt-2 hidden lg:block">
                <Badge tone={statusTone}>{plan.planStatus}</Badge>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Completion</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{progress.averageProgress}%</p>
            </div>
          </div>

          <div className="mt-4">
            <div className="h-2.5 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-[linear-gradient(90deg,#7CC7B5,#5B7BE0)] transition-all"
                style={{ width: `${progress.averageProgress}%` }}
              />
            </div>
            <p className="mt-2 text-sm font-medium text-slate-700">{progress.label}</p>
          </div>

          <div className="mt-4 grid gap-3 text-sm text-slate-600 sm:grid-cols-2 lg:grid-cols-1">
            <div className="rounded-[18px] bg-white/70 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Goals achieved</p>
              <p className="mt-2 font-medium text-slate-800">
                {goalsCount > 0 ? `${progress.achievedGoals} of ${goalsCount}` : "Not available"}
              </p>
            </div>
            <div className="rounded-[18px] bg-white/70 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Next review</p>
              <p className="mt-2 font-medium text-slate-800">
                {nextReviewDate ? formatPlanDate(nextReviewDate) : "Review date not set"}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <Link to={`/iep-plans/${plan._id}`}>
          <Button variant="secondary">Open Plan</Button>
        </Link>
        <Link to={`/iep-plans/${plan._id}/progress`}>
          <Button>Track Progress</Button>
        </Link>
        {canManagePlans && plan.planStatus === "DRAFT" ? (
          <Button variant="accent" onClick={() => onActivate(plan._id)} disabled={workingId === plan._id}>
            {workingId === plan._id ? "Activating draft..." : "Activate draft"}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export default function IEPPlansPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const isTeacher = user?.role === "TEACHER";
  const isParent = user?.role === "PARENT";
  const canManagePlans = isTeacher;

  const [plans, setPlans] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState("");
  const [adminQuery, setAdminQuery] = useState("");
  const [adminStatus, setAdminStatus] = useState("ALL");
  const [expandedStudentId, setExpandedStudentId] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (isAdmin) {
        const [plansRes, studentsRes] = await Promise.all([api.get("/iep-plans"), api.get("/students")]);
        setPlans(plansRes.data.data || []);
        setStudents(studentsRes.data || []);
      } else {
        const response = await api.get("/iep-plans");
        setPlans(response.data.data || []);
      }
      setError("");
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleActivate(id) {
    setWorkingId(id);
    setError("");
    try {
      const response = await api.put(`/iep-plans/${id}`, { planStatus: "ACTIVE" });
      const updatedPlan = response.data.data;
      setPlans((current) => current.map((plan) => (plan._id === id ? updatedPlan : plan)));
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorkingId("");
    }
  }

  const groupedPlans = useMemo(() => {
    if (!isAdmin) return [];

    const studentsById = new Map(students.map((student) => [String(student._id), student]));
    const query = adminQuery.trim().toLowerCase();

    const filteredPlans = plans.filter((plan) => {
      const matchesStatus =
        adminStatus === "ALL"
          ? true
          : adminStatus === "ARCHIVED"
            ? plan.isActive === false
            : plan.isActive !== false && plan.planStatus === adminStatus;
      if (!matchesStatus) return false;

      if (!query) return true;

      const text = [plan.planTitle, plan.studentName, plan.academicYear, plan.planStatus]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return text.includes(query);
    });

    const groupsMap = new Map();
    for (const plan of filteredPlans) {
      const studentId = String(plan.studentId || `unknown-${plan.studentName || plan._id}`);
      const student = studentsById.get(studentId);

      const existing = groupsMap.get(studentId) || {
        studentId,
        studentName: student?.fullName || plan.studentName || "Unknown student",
        studentCode: student?.studentCode || "-",
        studentClass: student?.studentClass || "-",
        teacherName: student?.assignedTeacher?.fullName || "-",
        plans: [],
        counts: { DRAFT: 0, ACTIVE: 0, CLOSED: 0, ARCHIVED: 0 },
      };

      existing.plans.push(plan);
      if (plan.isActive === false) {
        existing.counts.ARCHIVED += 1;
      } else if (existing.counts[plan.planStatus] !== undefined) {
        existing.counts[plan.planStatus] += 1;
      }
      groupsMap.set(studentId, existing);
    }

    return Array.from(groupsMap.values())
      .map((group) => ({
        ...group,
        plans: group.plans.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
      }))
      .sort((a, b) => a.studentName.localeCompare(b.studentName));
  }, [adminQuery, adminStatus, isAdmin, plans, students]);

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow={isAdmin ? "Admin" : isParent ? "Parent" : "Teacher"}
        title="IEP plans"
        subtitle={
          isAdmin
            ? "Read all teacher-created IEP plans in a student-wise view."
            : isParent
              ? "Read active IEP plans for your children."
              : "Manage your existing plans here. New plans are created in a dedicated full-page workflow."
        }
        actions={
          canManagePlans ? (
            <Link to="/iep-plans/create">
              <Button>Create IEP plan</Button>
            </Link>
          ) : null
        }
      />

      {isAdmin ? (
        <Card>
          <div className="grid gap-4 md:grid-cols-[1fr_220px]">
            <div>
              <p className="mb-2 text-sm font-semibold text-slate-800">Search</p>
              <Input
                value={adminQuery}
                onChange={(event) => setAdminQuery(event.target.value)}
                placeholder="Search by title, student, year, or status"
              />
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold text-slate-800">Status</p>
              <Select value={adminStatus} onChange={(event) => setAdminStatus(event.target.value)}>
                <option value="ALL">All statuses</option>
                <option value="DRAFT">DRAFT</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="CLOSED">CLOSED</option>
                <option value="ARCHIVED">ARCHIVED</option>
              </Select>
            </div>
          </div>
        </Card>
      ) : null}

      {error ? <Notice tone="error">{error}</Notice> : null}

      <Card style={{ background: "#F7F4FF" }}>
        <h2 className="section-title text-2xl font-bold">{isAdmin ? "Student-wise plan library" : "Plan library"}</h2>
        <div className="mt-5 space-y-4">
          {loading ? (
            <p className="text-sm text-slate-500">Loading plans...</p>
          ) : isAdmin ? (
            groupedPlans.length === 0 ? (
              <EmptyState title="No plans found" text="No plans match your current filters." />
            ) : (
              groupedPlans.map((group) => {
                const isExpanded = expandedStudentId === group.studentId;
                return (
                  <div key={group.studentId} className="rounded-[24px] bg-white/75 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">{group.studentCode}</p>
                        <p className="mt-2 text-xl font-bold">{group.studentName}</p>
                        <p className="mt-1 text-sm text-slate-600">
                          {group.studentClass} | Teacher: {group.teacherName}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Badge tone="slate">{group.plans.length} total</Badge>
                        <Badge tone="orange">{group.counts.DRAFT} draft</Badge>
                        <Badge tone="green">{group.counts.ACTIVE} active</Badge>
                        <Badge tone="blue">{group.counts.CLOSED} closed</Badge>
                        <Badge tone="rose">{group.counts.ARCHIVED} archived</Badge>
                      </div>
                    </div>

                    <div className="mt-4">
                      <Button
                        variant="secondary"
                        onClick={() => setExpandedStudentId(isExpanded ? "" : group.studentId)}
                      >
                        {isExpanded ? "Hide plans" : "View plans"}
                      </Button>
                    </div>

                    {isExpanded ? (
                      <div className="mt-4 space-y-3">
                        {group.plans.map((plan) => (
                          <div key={plan._id} className="rounded-[20px] bg-white/85 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div>
                                <p className="text-lg font-bold">{plan.planTitle}</p>
                                <p className="text-sm text-slate-600">{plan.academicYear}</p>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <Badge
                                  tone={
                                    plan.planStatus === "ACTIVE"
                                      ? "green"
                                      : plan.planStatus === "CLOSED"
                                        ? "slate"
                                        : "orange"
                                  }
                                >
                                  {plan.planStatus}
                                </Badge>
                                {plan.isActive === false ? <Badge tone="rose">ARCHIVED</Badge> : null}
                              </div>
                            </div>
                            <p className="mt-3 text-sm text-slate-500">
                              {formatPlanDateRange(plan.startDate, plan.endDate)}
                            </p>
                            <div className="mt-4 flex flex-wrap gap-2">
                              <Badge tone="blue">
                                {formatCountLabel(plan.priorityAreas?.length || 0, "Priority Area")}
                              </Badge>
                              <Badge tone="slate">{formatCountLabel(plan.goals?.length || 0, "Goal")}</Badge>
                            </div>
                            <div className="mt-4">
                              <div className="flex flex-wrap gap-3">
                                <Link to={`/iep-plans/${plan._id}`}>
                                  <Button variant="secondary">Open Plan</Button>
                                </Link>
                                <Link to={`/iep-plans/${plan._id}/progress`}>
                                  <Button>Track Progress</Button>
                                </Link>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })
            )
          ) : plans.length === 0 ? (
            <EmptyState
              title="No plans yet"
              text={isParent ? "No active plans are visible for your linked children." : "Use the create page to add your first IEP plan."}
              showIcon={false}
            />
          ) : (
            plans.map((plan) => (
              <PlanSummaryCard
                key={plan._id}
                plan={plan}
                canManagePlans={canManagePlans}
                workingId={workingId}
                onActivate={handleActivate}
              />
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
