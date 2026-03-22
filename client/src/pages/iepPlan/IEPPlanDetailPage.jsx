import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../../lib/api.js";
import { Badge, Button, Card, EmptyState, Notice, PageIntro } from "../../components/ui.jsx";
import { formatDate, safeMessage } from "../../lib/utils.js";

export default function IEPPlanDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadPlan() {
      setLoading(true);
      try {
        const response = await api.get(`/iep-plans/${id}`);
        setPlan(response.data.data);
        setError("");
      } catch (err) {
        setError(safeMessage(err));
      } finally {
        setLoading(false);
      }
    }

    loadPlan();
  }, [id]);

  async function handleDelete() {
    if (!window.confirm("Delete this IEP plan and its linked assigned activities?")) return;

    setWorking(true);
    try {
      await api.delete(`/iep-plans/${id}`);
      navigate("/iep-plans");
    } catch (err) {
      setError(safeMessage(err));
      setWorking(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(250,223,188,0.55),_transparent_42%),linear-gradient(180deg,_#fcfaf5_0%,_#f7f0e5_100%)] px-4 py-6 md:px-8 md:py-10">
        <div className="mx-auto max-w-5xl">
          <Notice>Loading plan...</Notice>
        </div>
      </div>
    );
  }

  if (error && !plan) {
    return (
      <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(250,223,188,0.55),_transparent_42%),linear-gradient(180deg,_#fcfaf5_0%,_#f7f0e5_100%)] px-4 py-6 md:px-8 md:py-10">
        <div className="mx-auto max-w-5xl">
          <EmptyState title="Plan unavailable" text={error} />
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
          title={plan.planTitle}
          subtitle="Teacher read view for the full IEP plan payload stored in your backend."
          actions={
            <>
              <Link to="/iep-plans">
                <Button variant="secondary">Back to plans</Button>
              </Link>
              <Link to={`/iep-plans/${id}/edit`}>
                <Button disabled={isClosed}>Edit plan</Button>
              </Link>
              <Button variant="danger" onClick={handleDelete} disabled={working}>
                {working ? "Deleting..." : "Delete plan"}
              </Button>
            </>
          }
        />

        {error ? <Notice tone="error">{error}</Notice> : null}
        {isClosed ? <Notice>This plan is CLOSED. Your backend does not allow further updates.</Notice> : null}

        <Card>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm text-slate-500">{plan.studentName}</p>
              <p className="mt-1 text-lg font-bold">{plan.academicYear}</p>
              <p className="mt-1 text-sm text-slate-500">
                {formatDate(plan.startDate)} to {formatDate(plan.endDate)}
              </p>
            </div>
            <Badge tone={plan.planStatus === "ACTIVE" ? "green" : plan.planStatus === "CLOSED" ? "slate" : "orange"}>
              {plan.planStatus}
            </Badge>
          </div>
        </Card>

        <Card>
          <h2 className="section-title text-2xl font-bold">Strengths and challenges</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="rounded-[24px] bg-white/70 p-5">
              <p className="text-sm font-semibold text-slate-700">Strengths</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {(plan.strengths || []).length > 0 ? (
                  plan.strengths.map((item, index) => <Badge key={`${item}-${index}`} tone="green">{item}</Badge>)
                ) : (
                  <p className="text-sm text-slate-500">No strengths recorded.</p>
                )}
              </div>
            </div>
            <div className="rounded-[24px] bg-white/70 p-5">
              <p className="text-sm font-semibold text-slate-700">Challenges</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {(plan.challenges || []).length > 0 ? (
                  plan.challenges.map((item, index) => <Badge key={`${item}-${index}`} tone="orange">{item}</Badge>)
                ) : (
                  <p className="text-sm text-slate-500">No challenges recorded.</p>
                )}
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="section-title text-2xl font-bold">Priority areas</h2>
          <div className="mt-5 space-y-3">
            {(plan.priorityAreas || []).length > 0 ? (
              plan.priorityAreas.map((item, index) => (
                <div key={`${item.category}-${index}`} className="rounded-[24px] bg-white/70 p-5">
                  <p className="text-sm font-semibold text-slate-700">{item.category}</p>
                  <p className="mt-2 text-sm text-slate-600">{item.description}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">No priority areas recorded.</p>
            )}
          </div>
        </Card>

        <Card>
          <h2 className="section-title text-2xl font-bold">Goals</h2>
          <div className="mt-5 space-y-4">
            {(plan.goals || []).length > 0 ? (
              plan.goals.map((goal, index) => (
                <div key={goal._id || index} className="rounded-[24px] bg-white/70 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-lg font-bold">{goal.goalTitle}</p>
                      <p className="text-sm text-slate-600">{goal.goalCategory}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge tone="blue">{goal.measurementUnit}</Badge>
                      <Badge tone={goal.goalStatus === "Achieved" ? "green" : goal.goalStatus === "In Progress" ? "orange" : "slate"}>
                        {goal.goalStatus}
                      </Badge>
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-slate-600">{goal.goalDescription || "No goal description provided."}</p>
                  <div className="mt-4 grid gap-3 text-sm text-slate-600 md:grid-cols-2">
                    <p>Baseline: {goal.baselineValue}</p>
                    <p>Target: {goal.targetValue}</p>
                    <p>Current: {goal.currentValue}</p>
                    <p>Progress: {goal.progressPercent}%</p>
                    <p>Method: {goal.measurementMethod}</p>
                    <p>Review date: {formatDate(goal.reviewDate)}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">No goals recorded.</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
