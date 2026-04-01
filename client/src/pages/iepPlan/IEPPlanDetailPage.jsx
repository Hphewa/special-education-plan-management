import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../../lib/api.js";
import { useAuth } from "../../context/useAuth.jsx";
import { Badge, Button, Card, EmptyState, Notice, PageIntro, Select } from "../../components/ui.jsx";
import { formatDate, safeMessage } from "../../lib/utils.js";

export default function IEPPlanDetailPage() {
  const { user } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();
  const isTeacher = user?.role === "TEACHER";
  const isParent = user?.role === "PARENT";
  const isAdmin = user?.role === "ADMIN";
  const [plan, setPlan] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingActivities, setLoadingActivities] = useState(false);
  const [working, setWorking] = useState(false);
  const [workingActivityId, setWorkingActivityId] = useState("");
  const [language, setLanguage] = useState("en");
  const [error, setError] = useState("");

  const loadPlan = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get(`/iep-plans/${id}`, {
        params: isParent ? { lang: language } : undefined,
      });
      setPlan(response.data.data);
      setError("");
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id, isParent, language]);

  const loadActivities = useCallback(async () => {
    setLoadingActivities(true);
    try {
      const response = await api.get(`/student-activities/by-iep/${id}`, {
        params: isParent ? { lang: language } : undefined,
      });
      setActivities(response.data.data || []);
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setLoadingActivities(false);
    }
  }, [id, isParent, language]);

  useEffect(() => {
    loadPlan();
  }, [loadPlan]);

  useEffect(() => {
    if (isParent || isTeacher || isAdmin) {
      loadActivities();
    }
  }, [isAdmin, isParent, isTeacher, loadActivities]);

  async function handleActivate() {
    setWorking(true);
    setError("");
    try {
      const response = await api.put(`/iep-plans/${id}`, { planStatus: "ACTIVE" });
      setPlan(response.data.data);
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorking(false);
    }
  }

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

  async function handleTickDone(activityId) {
    setWorkingActivityId(activityId);
    setError("");
    try {
      await api.patch(`/student-activities/${activityId}/tick-done`);
      await loadActivities();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorkingActivityId("");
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
  const hasCanonicalPlanShape = Boolean(plan?.planTitle && plan?.academicYear && Array.isArray(plan?.goals));

  function renderLocalizedValue(value) {
    if (value === null || value === undefined || value === "") return "-";
    if (Array.isArray(value)) {
      if (value.length === 0) return "-";
      return (
        <div className="space-y-2">
          {value.map((item, index) => (
            <div key={`arr-${index}`} className="rounded-xl bg-white/60 p-3">
              {typeof item === "object" && item !== null ? (
                <div className="space-y-2">
                  {Object.entries(item).map(([k, v]) => (
                    <p key={k} className="text-sm text-slate-700">
                      <span className="font-semibold">{k}:</span> {typeof v === "object" && v !== null ? JSON.stringify(v) : String(v)}
                    </p>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-700">{String(item)}</p>
              )}
            </div>
          ))}
        </div>
      );
    }
    if (typeof value === "object") {
      return (
        <div className="space-y-2">
          {Object.entries(value).map(([k, v]) => (
            <p key={k} className="text-sm text-slate-700">
              <span className="font-semibold">{k}:</span> {typeof v === "object" && v !== null ? JSON.stringify(v) : String(v)}
            </p>
          ))}
        </div>
      );
    }
    return String(value);
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(250,223,188,0.55),_transparent_42%),linear-gradient(180deg,_#fcfaf5_0%,_#f7f0e5_100%)] px-4 py-6 md:px-8 md:py-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <PageIntro
          eyebrow={isParent ? "Parent" : "Teacher"}
          title={plan.planTitle}
          subtitle={
            isParent
              ? "Parent view for your child's IEP plan and linked homework updates."
              : "Teacher read view for the full IEP plan payload stored in your backend."
          }
          actions={
            <>
              <Link to="/iep-plans">
                <Button variant="secondary">Back to plans</Button>
              </Link>
              {isTeacher && plan.planStatus === "DRAFT" ? (
                <Button variant="accent" onClick={handleActivate} disabled={working}>
                  {working ? "Activating draft..." : "Activate draft"}
                </Button>
              ) : null}
              {isTeacher ? (
                <>
                  <Link to={`/assignments?iepId=${id}&studentId=${plan.studentId}`}>
                    <Button variant="accent">Assign activity</Button>
                  </Link>
                  <Link to={`/iep-plans/${id}/edit`}>
                    <Button disabled={isClosed || working}>Edit plan</Button>
                  </Link>
                  <Button variant="danger" onClick={handleDelete} disabled={working}>
                    {working ? "Deleting..." : "Delete plan"}
                  </Button>
                </>
              ) : null}
              {isParent ? (
                <div className="min-w-[170px]">
                  <Select value={language} onChange={(e) => setLanguage(e.target.value)}>
                    <option value="en">English</option>
                    <option value="si">Sinhala</option>
                    <option value="ta">Tamil</option>
                  </Select>
                </div>
              ) : null}
            </>
          }
        />

        {error ? <Notice tone="error">{error}</Notice> : null}
        {isTeacher && isClosed ? <Notice>This plan is CLOSED. Your backend does not allow further updates.</Notice> : null}

        {hasCanonicalPlanShape ? (
          <>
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
          </>
        ) : (
          <Card>
            <h2 className="section-title text-2xl font-bold">Translated IEP plan</h2>
            <div className="mt-5 space-y-4">
              {Object.entries(plan || {}).map(([key, value]) => (
                <div key={key} className="rounded-[24px] bg-white/70 p-5">
                  <p className="text-sm font-semibold text-slate-700">{key}</p>
                  <div className="mt-2 text-sm text-slate-600">{renderLocalizedValue(value)}</div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {isParent || isTeacher || isAdmin ? (
          <Card>
            <h2 className="section-title text-2xl font-bold">
              {isParent ? "Homework updates" : "Assigned activities"}
            </h2>
            <div className="mt-5 space-y-4">
              {loadingActivities ? (
                <p className="text-sm text-slate-500">Loading linked activities...</p>
              ) : activities.length === 0 ? (
                <p className="text-sm text-slate-500">No linked activities found for this plan.</p>
              ) : (
                activities.map((item) => {
                  const requirements = item.activityId?.requirements || [];
                  const hasUploadRequirement = requirements.some((req) => req?.needsUpload === true);
                  const canTickDone =
                    item.activityMode === "HOMEWORK" &&
                    item.status !== "COMPLETED" &&
                    item.activityId?.type !== "QUIZ" &&
                    !hasUploadRequirement;

                  return (
                    <div key={item._id} className="rounded-[24px] bg-white/70 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-lg font-bold">{item.activityId?.title || "Activity"}</p>
                          <p className="text-sm text-slate-600">Due: {formatDate(item.dueDate)}</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Badge tone="blue">{item.activityMode}</Badge>
                          <Badge tone={item.status === "COMPLETED" ? "green" : "orange"}>{item.status}</Badge>
                        </div>
                      </div>
                      {canTickDone ? (
                        <div className="mt-4">
                          <Button
                            onClick={() => handleTickDone(item._id)}
                            disabled={workingActivityId === item._id}
                          >
                            {workingActivityId === item._id ? "Updating..." : "Tick done"}
                          </Button>
                        </div>
                      ) : (
                        <div className="mt-4">
                          <Link to={`/assignments/${item._id}`}>
                            <Button variant="secondary">View details</Button>
                          </Link>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
