import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../lib/api.js";
import { Button, Card, Notice, PageIntro } from "../../components/ui.jsx";
import IEPPlanForm from "./IEPPlanForm.jsx";
import { buildPlanPayload, createInitialForm, validatePlanForm } from "./iepPlanFormHelpers.js";
import { safeMessage } from "../../lib/utils.js";

export default function IEPPlanCreatePage() {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(createInitialForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadStudents() {
      setLoading(true);
      try {
        const response = await api.get("/students/my/teacher");
        setStudents(response.data || []);
        setError("");
      } catch (err) {
        setError(safeMessage(err));
      } finally {
        setLoading(false);
      }
    }

    loadStudents();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    const validationError = validatePlanForm(form);
    if (validationError) {
      setError(validationError);
      setNotice("");
      return;
    }

    setSubmitting(true);
    setError("");
    setNotice("");

    try {
      await api.post("/iep-plans", buildPlanPayload(form));
      setNotice("IEP plan created.");
      setForm(createInitialForm());
      setTimeout(() => navigate("/iep-plans"), 600);
    } catch (err) {
      setError(safeMessage(err));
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
          subtitle="This page is separate from the main workspace navigation so the plan can be created in a focused full-page flow."
          actions={
            <Link to="/iep-plans">
              <Button variant="secondary">Back to plans</Button>
            </Link>
          }
        />

        <Card className="p-6 md:p-8">
          {loading ? <Notice>Loading assigned students...</Notice> : null}
          {notice ? <Notice tone="success">{notice}</Notice> : null}
          {error ? <Notice tone="error">{error}</Notice> : null}

          <IEPPlanForm
            form={form}
            setForm={setForm}
            students={students}
            submitting={submitting}
            loadingStudents={loading}
            submitLabel="Create plan"
            onSubmit={handleSubmit}
            statusOptions={["DRAFT", "ACTIVE"]}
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
