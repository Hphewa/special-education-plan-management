import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../../lib/api.js";
import { Button, Card, EmptyState, Notice, PageIntro } from "../../components/ui.jsx";
import IEPPlanForm from "./IEPPlanForm.jsx";
import { fetchActivities } from "../iepActivity/activityShared.js";
import {
  assignActivity,
  deleteAssignmentPermanent,
  updateAssignment,
} from "../iepStudentActivity/studentActivityShared.js";
import {
  buildGoalActivityAssignments,
  buildPlanPayload,
  createInitialForm,
  formFromPlan,
  validateGoalActivityAssignments,
  validatePlanForm,
} from "./iepPlanFormHelpers.js";
import { safeMessage } from "../../lib/utils.js";

function getAllowedStatusOptions(currentStatus) {
  if (currentStatus === "ACTIVE") return ["ACTIVE", "CLOSED"];
  if (currentStatus === "CLOSED") return ["CLOSED"];
  return ["DRAFT", "ACTIVE", "CLOSED"];
}

export default function IEPPlanEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [activities, setActivities] = useState([]);
  const [plan, setPlan] = useState(null);
  const [existingAssignments, setExistingAssignments] = useState([]);
  const [form, setForm] = useState(createInitialForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [planResponse, studentResponse, assignmentsResponse, activitiesResponse] = await Promise.all([
          api.get(`/iep-plans/${id}`),
          api.get("/students/my/teacher"),
          api.get(`/student-activities/by-iep/${id}`),
          fetchActivities({ limit: 100 }),
        ]);
        const fetchedPlan = planResponse.data.data;
        const assignments = assignmentsResponse.data.data || [];
        const linkedActivitiesByGoal = assignments.reduce((accumulator, assignment) => {
          const goalKey = String(assignment.goalId);
          if (!accumulator[goalKey]) accumulator[goalKey] = [];
          accumulator[goalKey].push({
            assignmentId: assignment._id,
            activityId: assignment.activityId?._id || assignment.activityId || "",
            dueDate: assignment.dueDate ? new Date(assignment.dueDate).toISOString().slice(0, 10) : "",
            activityMode: assignment.activityMode || "HOMEWORK",
          });
          return accumulator;
        }, {});

        setPlan(fetchedPlan);
        setExistingAssignments(assignments);
        setForm(formFromPlan(fetchedPlan, linkedActivitiesByGoal));
        setStudents(studentResponse.data || []);
        setActivities(activitiesResponse.items || []);
        setError("");
      } catch (err) {
        setError(safeMessage(err));
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [id]);

  const statusOptions = useMemo(() => getAllowedStatusOptions(plan?.planStatus), [plan?.planStatus]);
  const lockedGoalIds = useMemo(
    () =>
      new Set(
        (plan?.goals || [])
          .filter((goal) => Array.isArray(goal.progressHistory) && goal.progressHistory.length > 0)
          .map((goal) => String(goal._id))
      ),
    [plan?.goals]
  );

  async function handleSubmit(event) {
    event.preventDefault();
    const validationError = validatePlanForm(form, plan?.planStatus, plan?.startDate);
    if (validationError) {
      setError(validationError);
      setNotice("");
      return;
    }

    const assignmentValidationError = validateGoalActivityAssignments(form);
    if (assignmentValidationError) {
      setError(assignmentValidationError);
      setNotice("");
      return;
    }

    setSubmitting(true);
    setError("");
    setNotice("");

    try {
      const planResponse = await api.put(`/iep-plans/${id}`, buildPlanPayload(form));
      const updatedPlan = planResponse.data.data;
      const desiredAssignments = buildGoalActivityAssignments(form, updatedPlan);
      const existingById = new Map(existingAssignments.map((assignment) => [assignment._id, assignment]));
      const desiredIds = new Set(desiredAssignments.map((assignment) => assignment.assignmentId).filter(Boolean));

      for (const desired of desiredAssignments) {
        if (desired.assignmentId) {
          const existing = existingById.get(desired.assignmentId);
          const existingActivityId = existing?.activityId?._id || existing?.activityId;
          const activityChanged = String(existingActivityId || "") !== String(desired.activityId);

          if (activityChanged) {
            await deleteAssignmentPermanent(desired.assignmentId);
            await assignActivity({
              iepId: desired.iepId,
              studentId: desired.studentId,
              goalId: desired.goalId,
              activityId: desired.activityId,
              dueDate: desired.dueDate,
              activityMode: desired.activityMode,
            });
            continue;
          }

          const dueDateChanged =
            existing?.dueDate
              ? new Date(existing.dueDate).toISOString().slice(0, 10) !== desired.dueDate
              : true;
          const modeChanged = existing?.activityMode !== desired.activityMode;
          const goalChanged = String(existing?.goalId || "") !== String(desired.goalId);

          if (dueDateChanged || modeChanged || goalChanged) {
            await updateAssignment(desired.assignmentId, {
              dueDate: desired.dueDate,
              activityMode: desired.activityMode,
              goalId: desired.goalId,
            });
          }
        } else {
          await assignActivity({
            iepId: desired.iepId,
            studentId: desired.studentId,
            goalId: desired.goalId,
            activityId: desired.activityId,
            dueDate: desired.dueDate,
            activityMode: desired.activityMode,
          });
        }
      }

      for (const assignment of existingAssignments) {
        if (!desiredIds.has(assignment._id)) {
          await deleteAssignmentPermanent(assignment._id);
        }
      }

      setNotice("IEP plan and linked activities updated.");
      setTimeout(() => navigate(`/iep-plans/${id}`), 600);
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <Notice>Loading plan editor...</Notice>
    );
  }

  if (error && !plan) {
    return (
      <EmptyState title="Edit unavailable" text={error} />
    );
  }

  const isClosed = plan?.planStatus === "CLOSED";

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Teacher"
        title="Edit IEP plan"
        subtitle="This update page follows your backend rules for teacher-owned plans, status transitions, and goal validation."
        actions={
          <Link to={`/iep-plans/${id}`}>
            <Button variant="secondary">Back to plan</Button>
          </Link>
        }
      />

      <Card className="p-6 md:p-8">
        {notice ? <Notice tone="success">{notice}</Notice> : null}
        {error ? <Notice tone="error">{error}</Notice> : null}
        {isClosed ? <Notice>This plan is CLOSED. Your backend blocks any further updates.</Notice> : null}

        {!isClosed ? (
          <IEPPlanForm
            form={form}
            setForm={setForm}
            students={students}
            activities={activities}
            submitting={submitting}
            loadingStudents={false}
            loadingActivities={false}
            submitLabel="Update plan"
            onSubmit={handleSubmit}
            statusOptions={statusOptions}
            enableActivityAssignments
            lockedGoalIds={lockedGoalIds}
            isActivePlan={plan?.planStatus === "ACTIVE"}
            onCancel={
              <Link to={`/iep-plans/${id}`}>
                <Button variant="secondary">Cancel</Button>
              </Link>
            }
          />
        ) : null}
      </Card>
    </div>
  );
}
