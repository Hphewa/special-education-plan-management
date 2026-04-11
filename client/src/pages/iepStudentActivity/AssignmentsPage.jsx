import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../../lib/api.js";
import { useAuth } from "../../context/useAuth.jsx";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  LoadingBlock,
  Notice,
  PageIntro,
  Select,
} from "../../components/ui.jsx";
import { formatDate, safeMessage } from "../../lib/utils.js";
import { fetchActivities, getActivityTypeChipClass, getActivityTypeTone, titleize as titleizeActivity } from "../iepActivity/activityShared.js";
import {
  ACTIVITY_MODES,
  ACTIVITY_STATUSES,
  assignActivity,
  canSubmitQuiz,
  canSubmitWork,
  canTickDone,
  createAssignForm,
  deleteAssignmentPermanent,
  fetchAdminAssignments,
  fetchParentAssignments,
  fetchTeacherAssignments,
  formatDateInput,
  getStatusTone,
  tickDone,
  titleize,
  updateAssignment,
  validateAssignmentForm,
} from "./studentActivityShared.js";

export default function AssignmentsPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const isTeacher = user?.role === "TEACHER";
  const isParent = user?.role === "PARENT";
  const isAdmin = user?.role === "ADMIN";

  const [items, setItems] = useState([]);
  const [plans, setPlans] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [workingId, setWorkingId] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({
    search: "",
    studentId: "ALL",
    status: "ALL",
    iepId: "ALL",
    activityMode: "ALL",
  });
  const [form, setForm] = useState(() => ({
    ...createAssignForm(),
    iepId: searchParams.get("iepId") || "",
    studentId: searchParams.get("studentId") || "",
    activityId: searchParams.get("activityId") || "",
    goalId: searchParams.get("goalId") || "",
  }));
  const [editingId, setEditingId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (isTeacher) {
        const [assignmentsRes, plansRes, activitiesRes] = await Promise.all([
          fetchTeacherAssignments(user._id, {
            status: filters.status === "ALL" ? undefined : filters.status,
            studentId: filters.studentId === "ALL" ? undefined : filters.studentId,
          }),
          api.get("/iep-plans"),
          fetchActivities({ limit: 50 }),
        ]);
        setItems(assignmentsRes || []);
        setPlans(plansRes.data.data || []);
        setActivities(activitiesRes.items || []);
      } else if (isParent) {
        const assignmentsRes = await fetchParentAssignments(user._id, {
          status: filters.status === "ALL" ? undefined : filters.status,
        });
        setItems(assignmentsRes.items || []);
      } else if (isAdmin) {
        const [assignmentsRes, plansRes] = await Promise.all([
          fetchAdminAssignments({
            status: filters.status === "ALL" ? undefined : filters.status,
            studentId: filters.studentId === "ALL" ? undefined : filters.studentId,
            iepId: filters.iepId === "ALL" ? undefined : filters.iepId,
            activityMode: filters.activityMode === "ALL" ? undefined : filters.activityMode,
            limit: 50,
          }),
          api.get("/iep-plans"),
        ]);
        setItems(assignmentsRes.items || []);
        setPlans(plansRes.data.data || []);
      }
      setError("");
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters.activityMode, filters.iepId, filters.status, filters.studentId, isAdmin, isParent, isTeacher, user._id]);

  useEffect(() => {
    load();
  }, [load]);

  const selectedPlan = useMemo(
    () => plans.find((plan) => plan._id === form.iepId),
    [form.iepId, plans]
  );

  useEffect(() => {
    if (!selectedPlan) return;
    setForm((current) => ({
      ...current,
      studentId: selectedPlan.studentId || current.studentId,
      goalId:
        current.goalId && selectedPlan.goals?.some((goal) => goal._id === current.goalId)
          ? current.goalId
          : selectedPlan.goals?.[0]?._id || "",
    }));
  }, [selectedPlan]);

  const teacherStudents = useMemo(() => {
    const map = new Map();
    plans.forEach((plan) => {
      if (!map.has(plan.studentId)) {
        map.set(plan.studentId, {
          _id: plan.studentId,
          fullName: plan.studentName,
        });
      }
    });
    return Array.from(map.values());
  }, [plans]);

  const studentNameById = useMemo(() => {
    const map = new Map();

    plans.forEach((plan) => {
      if (plan.studentId && plan.studentName) {
        map.set(String(plan.studentId), plan.studentName);
      }
    });

    items.forEach((item) => {
      const studentId = item?.studentId?._id || item?.studentId;
      const studentName = item?.studentId?.fullName;
      if (studentId && studentName) {
        map.set(String(studentId), studentName);
      }
    });

    return map;
  }, [items, plans]);

  const planById = useMemo(() => {
    const map = new Map();
    plans.forEach((plan) => {
      map.set(String(plan._id), plan);
    });
    return map;
  }, [plans]);

  const filterStudents = useMemo(() => {
    if (isTeacher) return teacherStudents;

    const map = new Map();

    plans.forEach((plan) => {
      if (plan.studentId && plan.studentName) {
        map.set(String(plan.studentId), {
          _id: String(plan.studentId),
          fullName: plan.studentName,
        });
      }
    });

    items.forEach((item) => {
      const studentId = item?.studentId?._id || item?.studentId;
      const studentName = item?.studentId?.fullName || studentNameById.get(String(studentId));
      if (studentId && studentName && !map.has(String(studentId))) {
        map.set(String(studentId), {
          _id: String(studentId),
          fullName: studentName,
        });
      }
    });

    return Array.from(map.values());
  }, [isTeacher, items, plans, studentNameById, teacherStudents]);

  const filteredPlanOptions = useMemo(() => {
    if (!(isTeacher || isAdmin)) return [];
    if (filters.studentId === "ALL") return plans;
    return plans.filter((plan) => String(plan.studentId) === String(filters.studentId));
  }, [filters.studentId, isAdmin, isTeacher, plans]);

  const filteredItems = useMemo(
    () =>
      items.filter((item) => {
        const searchText = String(filters.search || "").trim().toLowerCase();
        const activityTitle = String(item?.activityId?.title || "").toLowerCase();
        const studentName = String(getStudentName(item) || "").toLowerCase();
        const activityType = String(item?.activityId?.type || "").toLowerCase();

        if (searchText) {
          const matchesSearch =
            activityTitle.includes(searchText) ||
            studentName.includes(searchText) ||
            activityType.includes(searchText);
          if (!matchesSearch) return false;
        }

        if (filters.activityMode !== "ALL" && String(item?.activityMode || "") !== String(filters.activityMode)) {
          return false;
        }

        if (filters.iepId !== "ALL" && String(item.iepId?._id || item.iepId) !== String(filters.iepId)) {
          return false;
        }
        return true;
      }),
    [filters.activityMode, filters.iepId, filters.search, items]
  );

  useEffect(() => {
    if (filters.iepId === "ALL") return;
    const iepStillAvailable = filteredPlanOptions.some((plan) => String(plan._id) === String(filters.iepId));
    if (!iepStillAvailable) {
      setFilters((current) => ({ ...current, iepId: "ALL" }));
    }
  }, [filteredPlanOptions, filters.iepId]);

  function getStudentName(item) {
    const studentId = item?.studentId?._id || item?.studentId;
    const plan = planById.get(String(item?.iepId?._id || item?.iepId));
    return item?.studentId?.fullName || studentNameById.get(String(studentId)) || plan?.studentName || "";
  }

  const selectedActivity = useMemo(
    () => activities.find((activity) => activity._id === form.activityId),
    [activities, form.activityId]
  );

  function resetForm() {
    setForm(createAssignForm());
    setEditingId("");
  }

  function startEdit(item) {
    setEditingId(item._id);
    setForm({
      iepId: item.iepId,
      studentId: item.studentId?._id || item.studentId,
      activityId: item.activityId?._id || item.activityId,
      goalId: item.goalId,
      dueDate: formatDateInput(item.dueDate),
      activityMode: item.activityMode || "HOMEWORK",
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationError = validateAssignmentForm(form, selectedPlan);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      if (editingId) {
        await updateAssignment(editingId, {
          dueDate: form.dueDate,
          activityMode: form.activityMode,
          goalId: form.goalId,
        });
        setNotice("Assignment updated.");
      } else {
        await assignActivity(form);
        setNotice("Activity assigned to the selected IEP goal.");
      }
      resetForm();
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTickDone(id) {
    setWorkingId(id);
    setError("");
    try {
      await tickDone(id);
      setNotice("Assignment updated.");
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorkingId("");
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Permanently delete this assignment? This is allowed only while it is still in Assigned status.")) return;
    setWorkingId(id);
    try {
      await deleteAssignmentPermanent(id);
      setNotice("Assignment permanently deleted.");
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorkingId("");
    }
  }

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow={isTeacher ? "Teacher" : isParent ? "Parent" : "Admin"}
        title={isTeacher ? "Assigned activities" : isParent ? "Home assignments" : "Assignment audit"}
        subtitle={
          isTeacher
            ? "Assign library activities to IEP goals, then keep school and homework workflows moving with the right completion rules."
            : isParent
              ? "See your child’s homework activities and open each one for the correct submission or quiz flow."
              : "Review all assigned activities across teachers, students, and activity modes."
        }
      />

      {isTeacher ? (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="section-title text-2xl font-bold text-slate-900">
                {editingId ? "Update assignment" : "Assign activity to IEP"}
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Connect a reusable library activity to an IEP goal with due date and homework or school mode.
              </p>
            </div>
            {editingId ? (
              <Button variant="ghost" onClick={resetForm}>
                Cancel edit
              </Button>
            ) : null}
          </div>

          <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <Field label="IEP plan">
                <Select
                  value={form.iepId}
                  onChange={(event) => setForm((current) => ({ ...current, iepId: event.target.value }))}
                  required
                >
                  <option value="">Select IEP plan</option>
                  {plans.map((plan) => (
                    <option key={plan._id} value={plan._id}>
                      {plan.planTitle} | {plan.studentName}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Activity">
                <Select
                  value={form.activityId}
                  onChange={(event) => setForm((current) => ({ ...current, activityId: event.target.value }))}
                  required
                  disabled={Boolean(editingId)}
                >
                  <option value="">Select activity</option>
                  {activities.map((activity) => (
                    <option key={activity._id} value={activity._id}>
                      {activity.title}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Goal">
                <Select
                  value={form.goalId}
                  onChange={(event) => setForm((current) => ({ ...current, goalId: event.target.value }))}
                  required
                >
                  <option value="">Select goal</option>
                  {(selectedPlan?.goals || []).map((goal) => (
                    <option key={goal._id} value={goal._id}>
                      {goal.goalTitle}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Due date">
                <Input
                  type="date"
                  value={form.dueDate}
                  onChange={(event) => setForm((current) => ({ ...current, dueDate: event.target.value }))}
                  min={selectedPlan?.startDate ? formatDateInput(selectedPlan.startDate) : undefined}
                  max={selectedPlan?.endDate ? formatDateInput(selectedPlan.endDate) : undefined}
                  required
                />
              </Field>

              <Field label="Activity mode">
                <Select
                  value={form.activityMode}
                  onChange={(event) => setForm((current) => ({ ...current, activityMode: event.target.value }))}
                >
                  {ACTIVITY_MODES.map((mode) => (
                    <option key={mode} value={mode}>
                      {titleize(mode)}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Student">
                <Input
                  value={selectedPlan?.studentName || teacherStudents.find((student) => student._id === form.studentId)?.fullName || ""}
                  readOnly
                  placeholder="Auto-filled from the selected IEP plan"
                />
              </Field>
            </div>

            {selectedActivity ? (
              <div className="rounded-[24px] bg-white/75 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-bold text-slate-900">{selectedActivity.title}</p>
                    <p className="mt-2 text-sm text-slate-600">{selectedActivity.description}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge tone="custom" className={`shadow-sm ${getActivityTypeChipClass(selectedActivity.type)}`}>
                      {titleizeActivity(selectedActivity.type)}
                    </Badge>
                    <Badge tone={selectedActivity.requirements?.some((requirement) => requirement.needsUpload) ? "orange" : "green"}>
                      {selectedActivity.requirements?.some((requirement) => requirement.needsUpload)
                        ? "Upload required"
                        : "No upload"}
                    </Badge>
                  </div>
                </div>
              </div>
            ) : null}

            {selectedPlan?.startDate && selectedPlan?.endDate ? (
              <Notice>
                Due date must be between {formatDate(selectedPlan.startDate)} and {formatDate(selectedPlan.endDate)} for this IEP plan.
              </Notice>
            ) : null}

            {notice ? <Notice tone="success">{notice}</Notice> : null}
            {error ? <Notice tone="error">{error}</Notice> : null}

            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={submitting}>
                {submitting ? "Saving..." : editingId ? "Update assignment" : "Assign activity"}
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      <Card>
        <div className={isParent ? "flex flex-col gap-4 md:flex-row md:items-end" : "grid gap-4 md:grid-cols-2 xl:grid-cols-4"}>
          <div className={isParent ? "md:min-w-0 md:flex-1" : ""}>
            <p className="mb-2 text-sm font-semibold text-slate-800">Search</p>
            <Input
              value={filters.search}
              onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))}
              placeholder="Search by activity, student, or type"
            />
          </div>

          {(isTeacher || isAdmin) ? (
            <div>
              <p className="mb-2 text-sm font-semibold text-slate-800">Student</p>
              <Select
                value={filters.studentId}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    studentId: event.target.value,
                    iepId: "ALL",
                  }))
                }
              >
                <option value="ALL">All students</option>
                {filterStudents.map((student) => (
                  <option key={student._id} value={student._id}>
                    {student.fullName}
                  </option>
                ))}
              </Select>
            </div>
          ) : <div />}

          <div className={isParent ? "md:w-[220px] lg:w-[260px]" : ""}>
            <p className="mb-2 text-sm font-semibold text-slate-800">Status</p>
            <Select
              value={filters.status}
              onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}
            >
              <option value="ALL">All statuses</option>
              {ACTIVITY_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {titleize(status)}
                </option>
              ))}
            </Select>
          </div>

          {(isTeacher || isAdmin) ? (
            <div>
              <p className="mb-2 text-sm font-semibold text-slate-800">IEP plan</p>
              <Select
                value={filters.iepId}
                onChange={(event) => setFilters((current) => ({ ...current, iepId: event.target.value }))}
              >
                <option value="ALL">All IEP plans</option>
                {filteredPlanOptions.map((plan) => (
                  <option key={plan._id} value={plan._id}>
                    {plan.planTitle}
                  </option>
                ))}
              </Select>
            </div>
          ) : <div />}

          {(isAdmin || isParent) ? (
            <div className={isParent ? "md:w-[220px] lg:w-[260px]" : ""}>
              <p className="mb-2 text-sm font-semibold text-slate-800">Mode</p>
              <Select
                value={filters.activityMode}
                onChange={(event) => setFilters((current) => ({ ...current, activityMode: event.target.value }))}
              >
                <option value="ALL">All modes</option>
                {ACTIVITY_MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {titleize(mode)}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}
        </div>
      </Card>

      {error && !isTeacher ? <Notice tone="error">{error}</Notice> : null}

      {loading ? (
        <LoadingBlock text="Loading assignments..." />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          title="No assignments found"
          text={isTeacher ? "Assign an activity to an IEP goal to get started." : "Assignments will appear here when they become available."}
          showIcon={false}
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {filteredItems.map((item) => {
            const student = getStudentName(item);
            const canQuickTick = canTickDone({ item, role: user.role });
            const showQuizHint = canSubmitQuiz({ item, role: user.role });
            const showUploadHint = canSubmitWork({ item, role: user.role });

            return (
              <Card key={item._id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-bold text-slate-900">{item.activityId?.title || "Assigned activity"}</p>
                    <p className="mt-2 text-sm text-slate-600">
                      {student ? `${student} | ` : ""}Due {formatDate(item.dueDate)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge tone="blue">{titleize(item.activityMode)}</Badge>
                    <Badge tone={getStatusTone(item.status)}>{titleize(item.status)}</Badge>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge tone="custom" className={`shadow-sm ${getActivityTypeChipClass(item.activityId?.type)}`}>
                    {titleizeActivity(item.activityId?.type)}
                  </Badge>
                  <Badge tone={item.activityId?.requirements?.some((requirement) => requirement.needsUpload) ? "orange" : "green"}>
                    {item.activityId?.requirements?.some((requirement) => requirement.needsUpload)
                      ? "Upload required"
                      : "No upload"}
                  </Badge>
                </div>

                {showUploadHint ? (
                  <p className="mt-4 text-sm text-slate-600">
                    This assignment expects file submissions before completion.
                  </p>
                ) : null}
                {showQuizHint ? (
                  <p className="mt-4 text-sm text-slate-600">
                    This assignment uses the quiz submission flow.
                  </p>
                ) : null}

                <div className="mt-5 flex flex-wrap gap-3">
                  <Link to={`/assignments/${item._id}`}>
                    <Button variant="secondary">View details</Button>
                  </Link>
                  {(isTeacher || isAdmin) ? (
                    <>
                      {isTeacher ? (
                        <Button variant="ghost" onClick={() => startEdit(item)} disabled={item.status === "COMPLETED"}>
                          Edit
                        </Button>
                      ) : null}
                      <Button
                        variant="danger"
                        onClick={() => handleDelete(item._id)}
                        disabled={workingId === item._id || item.status !== "ASSIGNED"}
                      >
                        Delete
                      </Button>
                    </>
                  ) : null}
                  {canQuickTick ? (
                    <Button onClick={() => handleTickDone(item._id)} disabled={workingId === item._id}>
                      {workingId === item._id ? "Updating..." : "Tick done"}
                    </Button>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
