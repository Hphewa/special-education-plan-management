import { useEffect, useState } from "react";
import api from "../../lib/api.js";
import { useAuth } from "../../context/AuthContext.jsx";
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
} from "../../components/ui.jsx";
import { formatDate, safeMessage } from "../../lib/utils.js";

const initialAssignForm = {
  iepId: "",
  studentId: "",
  activityId: "",
  goalId: "",
  dueDate: "",
  activityMode: "HOMEWORK",
};

export default function AssignmentsPage() {
  const { user } = useAuth();
  const isTeacher = user.role === "TEACHER";
  const [items, setItems] = useState([]);
  const [plans, setPlans] = useState([]);
  const [activities, setActivities] = useState([]);
  const [form, setForm] = useState(initialAssignForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    try {
      if (isTeacher) {
        const [assignmentsRes, plansRes, activitiesRes] = await Promise.all([
          api.get(`/student-activities/teacher/${user._id}`),
          api.get("/iep-plans"),
          api.get("/activities"),
        ]);
        setItems(assignmentsRes.data.data || []);
        setPlans(plansRes.data.data || []);
        setActivities(activitiesRes.data.data?.items || []);
      } else {
        const response = await api.get(`/student-activities/parent/${user._id}`);
        setItems(response.data.data?.items || []);
      }
      setError("");
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [isTeacher, user._id]);

  const selectedPlan = plans.find((plan) => plan._id === form.iepId);

  useEffect(() => {
    if (!selectedPlan) return;
    setForm((current) => ({
      ...current,
      studentId: selectedPlan.studentId,
      goalId: selectedPlan.goals?.[0]?._id || "",
    }));
  }, [selectedPlan]);

  async function handleAssign(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      await api.post("/student-activities/assign-to-iep", form);
      setNotice("Activity assigned to IEP goal.");
      setForm(initialAssignForm);
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function doTickDone(id) {
    try {
      await api.patch(`/student-activities/${id}/tick-done`);
      await load();
    } catch (err) {
      setError(safeMessage(err));
    }
  }

  async function doMarkComplete(id) {
    try {
      await api.patch(`/student-activities/${id}/mark-complete`);
      await load();
    } catch (err) {
      setError(safeMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow={isTeacher ? "Teacher" : "Parent"}
        title={isTeacher ? "Assignments and tracking" : "Home assignments"}
        subtitle="Turn IEP goals into real learning actions, and keep progress moving between school and home."
      />
      <div className={isTeacher ? "grid gap-6 xl:grid-cols-[0.95fr_1.05fr]" : "space-y-6"}>
        {isTeacher ? (
          <Card>
            <h2 className="section-title text-2xl font-bold">Assign activity</h2>
            <form className="mt-5 space-y-4" onSubmit={handleAssign}>
              <Field label="IEP plan">
                <Select value={form.iepId} onChange={(e) => setForm({ ...form, iepId: e.target.value })} required>
                  <option value="">Select plan</option>
                  {plans.map((plan) => <option key={plan._id} value={plan._id}>{plan.planTitle}</option>)}
                </Select>
              </Field>
              <Field label="Activity">
                <Select value={form.activityId} onChange={(e) => setForm({ ...form, activityId: e.target.value })} required>
                  <option value="">Select activity</option>
                  {activities.map((activity) => <option key={activity._id} value={activity._id}>{activity.title}</option>)}
                </Select>
              </Field>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Goal">
                  <Select value={form.goalId} onChange={(e) => setForm({ ...form, goalId: e.target.value })} required>
                    <option value="">Select goal</option>
                    {(selectedPlan?.goals || []).map((goal) => <option key={goal._id} value={goal._id}>{goal.goalTitle}</option>)}
                  </Select>
                </Field>
                <Field label="Mode">
                  <Select value={form.activityMode} onChange={(e) => setForm({ ...form, activityMode: e.target.value })}>
                    <option value="HOMEWORK">Homework</option>
                    <option value="SCHOOL">School</option>
                  </Select>
                </Field>
                <Field label="Due date">
                  <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} required />
                </Field>
              </div>
              {notice ? <Notice tone="success">{notice}</Notice> : null}
              {error ? <Notice tone="error">{error}</Notice> : null}
              <Button type="submit" disabled={submitting}>
                {submitting ? "Assigning..." : "Assign activity"}
              </Button>
            </form>
          </Card>
        ) : null}

        <Card>
          <h2 className="section-title text-2xl font-bold">Assignment stream</h2>
          <div className="mt-5 space-y-4">
            {loading ? (
              <p className="text-sm text-slate-500">Loading assignments...</p>
            ) : items.length === 0 ? (
              <EmptyState title="No assignments found" text="Assignments will appear here when teachers publish them." />
            ) : (
              items.map((item) => (
                <div key={item._id} className="rounded-[24px] bg-white/75 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-lg font-bold">{item.activityId?.title || "Activity"}</p>
                      <p className="text-sm text-slate-600">{item.studentId?.fullName || ""} | Due {formatDate(item.dueDate)}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge tone="blue">{item.activityMode}</Badge>
                      <Badge tone={item.status === "COMPLETED" ? "green" : "orange"}>{item.status}</Badge>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-3">
                    {isTeacher && item.status !== "COMPLETED" ? (
                      <Button variant="accent" onClick={() => doMarkComplete(item._id)}>Mark complete</Button>
                    ) : null}
                    {!isTeacher && item.status !== "COMPLETED" ? (
                      <Button onClick={() => doTickDone(item._id)}>Tick done</Button>
                    ) : null}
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
