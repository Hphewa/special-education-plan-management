import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../lib/api.js";
import { Button, Card, Notice, PageIntro } from "../../components/ui.jsx";
import IEPPlanForm from "./IEPPlanForm.jsx";
import {
  buildGoalActivityAssignments,
  buildPlanPayload,
  createInitialForm,
  validateGoalActivityAssignments,
  validatePlanForm,
} from "./iepPlanFormHelpers.js";
import { safeMessage } from "../../lib/utils.js";

export default function IEPPlanCreatePage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [activities, setActivities] = useState([]);
  const [form, setForm] = useState(createInitialForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [studentsResponse, activitiesResponse] = await Promise.all([
          api.get("/students/my/teacher"),
          api.get("/activities"),
        ]);
        setStudents(studentsResponse.data || []);
        setActivities(activitiesResponse.data.data?.items || []);
        setError("");
      } catch (err) {
        setError(safeMessage(err));
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    const planValidationError = validatePlanForm(form);
    if (planValidationError) {
      setError(planValidationError);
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

    let createdPlan = null;

    try {
      const planResponse = await api.post("/iep-plans", buildPlanPayload(form));
      createdPlan = planResponse.data.data;

      const assignments = buildGoalActivityAssignments(form, createdPlan);
      if (assignments.length > 0) {
        const results = await Promise.allSettled(
          assignments.map((assignment) => api.post("/student-activities/assign-to-iep", assignment))
        );

        const failures = results.filter((result) => result.status === "rejected");
        if (failures.length > 0) {
          const successCount = results.length - failures.length;
          setNotice(
            successCount > 0
              ? `IEP plan created and ${successCount} activity links saved.`
              : "IEP plan created, but activity linking did not finish."
          );
          setError(
            `${safeMessage(failures[0].reason)} Complete the remaining activity links from the Assignments page.`
          );
          return;
        }
      }

      setNotice(
        assignments.length > 0
          ? `IEP plan created and ${assignments.length} activit${assignments.length === 1 ? "y" : "ies"} linked.`
          : "IEP plan created."
      );
      setForm(createInitialForm());
      setTimeout(() => navigate("/iep-plans"), 600);
    } catch (err) {
      if (createdPlan?._id) {
        setNotice("IEP plan created, but activity linking did not finish.");
        setError(`${safeMessage(err)} Complete the remaining activity links from the Assignments page.`);
      } else {
        setError(safeMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(250,223,188,0.55),_transparent_42%),linear-gradient(180deg,_#fcfaf5_0%,_#f7f0e5_100%)] px-4 py-6 md:px-8 md:py-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <PageIntro
          eyebrow="Teacher"
          title="Create IEP plan"
          subtitle="Create the IEP, then link reusable activities to each goal in the same flow."
          actions={
            <Link to="/iep-plans">
              <Button variant="secondary">Back to plans</Button>
            </Link>
          }
        />

        <Card className="p-6 md:p-8">
          {loading ? <Notice>Loading assigned students and activities...</Notice> : null}
          {notice ? <Notice tone="success">{notice}</Notice> : null}
          {error ? <Notice tone="error">{error}</Notice> : null}

          <IEPPlanForm
            form={form}
            setForm={setForm}
            students={students}
            activities={activities}
            submitting={submitting}
            loadingStudents={loading}
            loadingActivities={loading}
            submitLabel="Create plan"
            onSubmit={handleSubmit}
            statusOptions={["DRAFT", "ACTIVE"]}
            enableActivityAssignments
            onCancel={
              <Link to="/iep-plans">
                <Button variant="secondary">Cancel</Button>
              </Link>
            }
          />
        </Card>
      </div>
    </div>
  );
}
