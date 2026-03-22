import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../../lib/api.js";
import { Button, Card, EmptyState, Notice, PageIntro } from "../../components/ui.jsx";
import IEPPlanForm from "./IEPPlanForm.jsx";
import { buildPlanPayload, createInitialForm, formFromPlan, validatePlanForm } from "./iepPlanFormHelpers.js";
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
  const [plan, setPlan] = useState(null);
  const [form, setForm] = useState(createInitialForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [planResponse, studentResponse] = await Promise.all([
          api.get(`/iep-plans/${id}`),
          api.get("/students/my/teacher"),
        ]);
        const fetchedPlan = planResponse.data.data;
        setPlan(fetchedPlan);
        setForm(formFromPlan(fetchedPlan));
        setStudents(studentResponse.data || []);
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

  async function handleSubmit(event) {
    event.preventDefault();
    const validationError = validatePlanForm(form, plan?.planStatus);
    if (validationError) {
      setError(validationError);
      setNotice("");
      return;
    }

    setSubmitting(true);
    setError("");
    setNotice("");

    try {
      await api.put(`/iep-plans/${id}`, buildPlanPayload(form));
      setNotice("IEP plan updated.");
      setTimeout(() => navigate(`/iep-plans/${id}`), 600);
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(250,223,188,0.55),_transparent_42%),linear-gradient(180deg,_#fcfaf5_0%,_#f7f0e5_100%)] px-4 py-6 md:px-8 md:py-10">
        <div className="mx-auto max-w-5xl">
          <Notice>Loading plan editor...</Notice>
        </div>
      </div>
    );
  }

  if (error && !plan) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(250,223,188,0.55),_transparent_42%),linear-gradient(180deg,_#fcfaf5_0%,_#f7f0e5_100%)] px-4 py-6 md:px-8 md:py-10">
        <div className="mx-auto max-w-5xl">
          <EmptyState title="Edit unavailable" text={error} />
        </div>
      </div>
    );
  }

  const isClosed = plan?.planStatus === "CLOSED";

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(250,223,188,0.55),_transparent_42%),linear-gradient(180deg,_#fcfaf5_0%,_#f7f0e5_100%)] px-4 py-6 md:px-8 md:py-10">
      <div className="mx-auto max-w-5xl space-y-6">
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
              submitting={submitting}
              loadingStudents={false}
              submitLabel="Update plan"
              onSubmit={handleSubmit}
              statusOptions={statusOptions}
              onCancel={
                <Link to={`/iep-plans/${id}`}>
                  <Button variant="secondary">Cancel</Button>
                </Link>
              }
            />
          ) : null}
        </Card>
      </div>
    </div>
  );
}
