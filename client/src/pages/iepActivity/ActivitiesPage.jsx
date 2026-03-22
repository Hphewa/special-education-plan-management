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
import { safeMessage } from "../../lib/utils.js";

const initialForm = {
  title: "",
  description: "",
  steps: "",
  type: "READING",
};

export default function ActivitiesPage() {
  const [activities, setActivities] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    try {
      const response = await api.get("/activities");
      setActivities(response.data.data?.items || []);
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
      await api.post("/activities", {
        title: form.title,
        description: form.description,
        steps: form.steps,
        type: form.type,
        requirements: [],
        resources: [],
        quiz:
          form.type === "QUIZ"
            ? {
                questions: [
                  {
                    q: "Sample question",
                    options: [{ text: "A" }, { text: "B" }, { text: "C" }, { text: "D" }],
                    correctIndexes: [0],
                  },
                  {
                    q: "Sample question 2",
                    options: [{ text: "A" }, { text: "B" }, { text: "C" }, { text: "D" }],
                    correctIndexes: [1],
                  },
                  {
                    q: "Sample question 3",
                    options: [{ text: "A" }, { text: "B" }, { text: "C" }, { text: "D" }],
                    correctIndexes: [2],
                  },
                ],
              }
            : { questions: [] },
      });
      setNotice("Activity created.");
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
        title="Activity builder"
        subtitle="Create reusable learning activities and quizzes that can be assigned to IEP goals."
      />
      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Card>
          <h2 className="section-title text-2xl font-bold">Create activity</h2>
          <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
            <Field label="Title">
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </Field>
            <Field label="Description">
              <Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
            </Field>
            <Field label="Steps">
              <Textarea rows={3} value={form.steps} onChange={(e) => setForm({ ...form, steps: e.target.value })} required />
            </Field>
            <Field label="Type">
              <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="READING">Reading</option>
                <option value="LISTENING">Listening</option>
                <option value="DRAWING">Drawing</option>
                <option value="SPEAKING">Speaking</option>
                <option value="QUIZ">Quiz</option>
                <option value="PRACTICE">Practice</option>
                <option value="OTHER">Other</option>
              </Select>
            </Field>
            {notice ? <Notice tone="success">{notice}</Notice> : null}
            {error ? <Notice tone="error">{error}</Notice> : null}
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create activity"}
            </Button>
          </form>
        </Card>

        <Card>
          <h2 className="section-title text-2xl font-bold">Activity library</h2>
          <div className="mt-5 space-y-4">
            {loading ? (
              <p className="text-sm text-slate-500">Loading activities...</p>
            ) : activities.length === 0 ? (
              <EmptyState title="No activities yet" text="Build the first activity and then assign it inside an IEP plan." />
            ) : (
              activities.map((activity) => (
                <div key={activity._id} className="rounded-[24px] bg-white/75 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-lg font-bold">{activity.title}</p>
                      <p className="text-sm text-slate-600">{activity.description}</p>
                    </div>
                    <Badge tone="orange">{activity.type}</Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
