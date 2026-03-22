import { useEffect, useState } from "react";
import api from "../../lib/api.js";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Notice,
  PageIntro,
  Select,
  Textarea,
} from "../../components/ui.jsx";
import { formatDate, parseTags, safeMessage } from "../../lib/utils.js";

const initialForm = {
  planTitle: "",
  studentId: "",
  academicYear: "",
  startDate: "",
  endDate: "",
  strengths: "",
  challenges: "",
};

export default function IEPPlansPage() {
  const [plans, setPlans] = useState([]);
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    try {
      const [planRes, studentRes] = await Promise.all([
        api.get("/iep-plans"),
        api.get("/students/my/teacher"),
      ]);
      setPlans(planRes.data.data || []);
      setStudents(studentRes.data || []);
      setError("");
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      await api.post("/iep-plans", {
        planTitle: form.planTitle,
        studentId: form.studentId,
        academicYear: form.academicYear,
        startDate: form.startDate,
        endDate: form.endDate,
        strengths: parseTags(form.strengths),
        challenges: parseTags(form.challenges),
        goals: [
          {
            goalTitle: "Core literacy support",
            goalDescription: "Improve learning target over time.",
            goalCategory: "Reading",
            baselineValue: 0,
            targetValue: 5,
            measurementUnit: "Score",
            measurementMethod: "Observation",
            reviewDate: form.endDate || form.startDate,
          },
        ],
      });
      setNotice("IEP plan created.");
      setForm(initialForm);
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Teacher"
        title="IEP plans"
        subtitle="Create structured plans, connect them to students, and keep plan history visible for future assignments."
      />
      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Card>
          <h2 className="section-title text-2xl font-bold">Create plan</h2>
          <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
            <Field label="Plan title">
              <Input value={form.planTitle} onChange={(e) => setForm({ ...form, planTitle: e.target.value })} required />
            </Field>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Student">
                <Select value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })} required>
                  <option value="">Select student</option>
                  {students.map((student) => <option key={student._id} value={student._id}>{student.fullName}</option>)}
                </Select>
              </Field>
              <Field label="Academic year">
                <Input value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} placeholder="2025/2026" required />
              </Field>
              <Field label="Start date">
                <Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} required />
              </Field>
              <Field label="End date">
                <Input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} required />
              </Field>
            </div>
            <Field label="Strengths">
              <Textarea rows={2} value={form.strengths} onChange={(e) => setForm({ ...form, strengths: e.target.value })} />
            </Field>
            <Field label="Challenges">
              <Textarea rows={2} value={form.challenges} onChange={(e) => setForm({ ...form, challenges: e.target.value })} />
            </Field>
            {notice ? <Notice tone="success">{notice}</Notice> : null}
            {error ? <Notice tone="error">{error}</Notice> : null}
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create plan"}
            </Button>
          </form>
        </Card>

        <Card>
          <h2 className="section-title text-2xl font-bold">Plan library</h2>
          <div className="mt-5 space-y-4">
            {loading ? (
              <p className="text-sm text-slate-500">Loading plans...</p>
            ) : plans.length === 0 ? (
              <EmptyState title="No plans yet" text="Create the first IEP plan to start assigning goals and activities." />
            ) : (
              plans.map((plan) => (
                <div key={plan._id} className="rounded-[24px] bg-white/75 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-lg font-bold">{plan.planTitle}</p>
                      <p className="text-sm text-slate-600">{plan.studentName} | {plan.academicYear}</p>
                    </div>
                    <Badge tone={plan.planStatus === "ACTIVE" ? "green" : "orange"}>{plan.planStatus}</Badge>
                  </div>
                  <p className="mt-3 text-sm text-slate-500">{formatDate(plan.startDate)} to {formatDate(plan.endDate)}</p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
