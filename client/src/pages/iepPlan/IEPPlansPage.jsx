import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../lib/api.js";
import { Badge, Button, Card, EmptyState, Notice, PageIntro } from "../../components/ui.jsx";
import { formatDate, safeMessage } from "../../lib/utils.js";

export default function IEPPlansPage() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState("");
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    try {
      const response = await api.get("/iep-plans");
      setPlans(response.data.data || []);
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

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Teacher"
        title="IEP plans"
        subtitle="Manage your existing plans here. New plans are created in a dedicated full-page workflow."
        actions={
          <Link to="/iep-plans/create">
            <Button>Create IEP plan</Button>
          </Link>
        }
      />

      {error ? <Notice tone="error">{error}</Notice> : null}

      <Card>
        <h2 className="section-title text-2xl font-bold">Plan library</h2>
        <div className="mt-5 space-y-4">
          {loading ? (
            <p className="text-sm text-slate-500">Loading plans...</p>
          ) : plans.length === 0 ? (
            <EmptyState title="No plans yet" text="Use the create page to add your first IEP plan." />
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
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
