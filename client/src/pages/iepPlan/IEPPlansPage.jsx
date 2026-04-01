import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../lib/api.js";
import { useAuth } from "../../context/useAuth.jsx";
import { Badge, Button, Card, EmptyState, Input, Notice, PageIntro, Select } from "../../components/ui.jsx";
import { formatDate, safeMessage } from "../../lib/utils.js";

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

  async function handleDelete(id) {
    if (!window.confirm("Delete this IEP plan and its linked assigned activities?")) return;

    setWorkingId(id);
    try {
      await api.delete(`/iep-plans/${id}`);
      await load();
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
      const matchesStatus = adminStatus === "ALL" ? true : plan.planStatus === adminStatus;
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
        counts: { DRAFT: 0, ACTIVE: 0, CLOSED: 0 },
      };

      existing.plans.push(plan);
      if (existing.counts[plan.planStatus] !== undefined) {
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
              </Select>
            </div>
          </div>
        </Card>
      ) : null}

      {error ? <Notice tone="error">{error}</Notice> : null}

      <Card>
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
                              <Badge tone={plan.planStatus === "ACTIVE" ? "green" : plan.planStatus === "CLOSED" ? "slate" : "orange"}>
                                {plan.planStatus}
                              </Badge>
                            </div>
                            <p className="mt-3 text-sm text-slate-500">
                              {formatDate(plan.startDate)} to {formatDate(plan.endDate)}
                            </p>
                            <div className="mt-4 flex flex-wrap gap-2">
                              <Badge tone="blue">{plan.priorityAreas?.length || 0} priority areas</Badge>
                              <Badge tone="slate">{plan.goals?.length || 0} goals</Badge>
                            </div>
                            <div className="mt-4">
                              <Link to={`/iep-plans/${plan._id}`}>
                                <Button variant="secondary">Open plan</Button>
                              </Link>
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
            />
          ) : (
            plans.map((plan) => (
              <div key={plan._id} className="rounded-[24px] bg-white/75 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-lg font-bold">{plan.planTitle}</p>
                    <p className="text-sm text-slate-600">
                      {plan.studentName} | {plan.academicYear}
                    </p>
                  </div>
                  <Badge tone={plan.planStatus === "ACTIVE" ? "green" : "orange"}>{plan.planStatus}</Badge>
                </div>
                <p className="mt-3 text-sm text-slate-500">
                  {formatDate(plan.startDate)} to {formatDate(plan.endDate)}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge tone="blue">{plan.priorityAreas?.length || 0} priority areas</Badge>
                  <Badge tone="slate">{plan.goals?.length || 0} goals</Badge>
                </div>
                <div className="mt-4 flex flex-wrap gap-3">
                  <Link to={`/iep-plans/${plan._id}`}>
                    <Button variant="secondary">View</Button>
                  </Link>
                  {canManagePlans && plan.planStatus === "DRAFT" ? (
                    <Button
                      variant="accent"
                      onClick={() => handleActivate(plan._id)}
                      disabled={workingId === plan._id}
                    >
                      {workingId === plan._id ? "Activating draft..." : "Activate draft"}
                    </Button>
                  ) : null}
                  {canManagePlans ? (
                    <>
                      <Link to={`/iep-plans/${plan._id}/edit`}>
                        <Button disabled={plan.planStatus === "CLOSED"}>Edit</Button>
                      </Link>
                      <Button
                        variant="danger"
                        onClick={() => handleDelete(plan._id)}
                        disabled={workingId === plan._id}
                      >
                        {workingId === plan._id ? "Deleting..." : "Delete"}
                      </Button>
                    </>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
