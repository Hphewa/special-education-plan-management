import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../../lib/api.js";
import { useAuth } from "../../context/useAuth.jsx";
import { Badge, Button, Card, EmptyState, Notice, PageIntro, Select } from "../../components/ui.jsx";
import { formatDate, safeMessage } from "../../lib/utils.js";

function renderTranslatedValue(value) {
  if (value === null || value === undefined || value === "") {
    return <p className="text-sm text-slate-500">-</p>;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return <p className="text-sm text-slate-500">-</p>;
    }

    return (
      <div className="space-y-3">
        {value.map((item, index) => (
          <div key={`translated-array-${index}`} className="rounded-[20px] bg-white/70 p-4">
            {renderTranslatedValue(item)}
          </div>
        ))}
      </div>
    );
  }

  if (typeof value === "object") {
    return (
      <div className="space-y-3">
        {Object.entries(value).map(([key, nestedValue]) => (
          <div key={key} className="rounded-[20px] bg-white/70 p-4">
            <p className="text-sm font-semibold text-slate-800">{key}</p>
            <div className="mt-2">{renderTranslatedValue(nestedValue)}</div>
          </div>
        ))}
      </div>
    );
  }

  return <p className="text-sm text-slate-700">{String(value)}</p>;
}

export default function IEPPlanDetailPage() {
  const { user } = useAuth();
  const { id } = useParams();
  const navigate = useNavigate();
  const isTeacher = user?.role === "TEACHER";
  const isParent = user?.role === "PARENT";
  const isAdmin = user?.role === "ADMIN";
  const [plan, setPlan] = useState(null);
  const [canonicalPlan, setCanonicalPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [language, setLanguage] = useState("en");
  const [error, setError] = useState("");

  const loadPlan = useCallback(async () => {
    setLoading(true);
    try {
      if (isParent && language !== "en") {
        const [canonicalResponse, translatedResponse] = await Promise.all([
          api.get(`/iep-plans/${id}`),
          api.get(`/iep-plans/${id}`, { params: { lang: language } }),
        ]);
        setCanonicalPlan(canonicalResponse.data.data);
        setPlan(translatedResponse.data.data);
      } else {
        const response = await api.get(`/iep-plans/${id}`);
        setCanonicalPlan(response.data.data);
        setPlan(response.data.data);
      }
      setError("");
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id, isParent, language]);

  useEffect(() => {
    loadPlan();
  }, [loadPlan]);

  async function handleActivate() {
    setWorking(true);
    setError("");
    try {
      const response = await api.put(`/iep-plans/${id}`, { planStatus: "ACTIVE" });
      setCanonicalPlan(response.data.data);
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

  if (loading) {
    return <Notice>Loading plan...</Notice>;
  }

  if (error && !plan && !canonicalPlan) {
    return <EmptyState title="Plan unavailable" text={error} />;
  }

  const detailPlan = plan || canonicalPlan;
  const canonicalDetailPlan = canonicalPlan || plan;
  const isClosed = canonicalDetailPlan?.planStatus === "CLOSED";
  const hasCanonicalPlanShape = Boolean(
    detailPlan?.planTitle && detailPlan?.academicYear && Array.isArray(detailPlan?.goals)
  );

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow={isParent ? "Parent" : isAdmin ? "Admin" : "Teacher"}
        title={canonicalDetailPlan?.planTitle || detailPlan?.planTitle || "IEP plan"}
        subtitle={
          isParent
            ? "Review your child's IEP content, priorities, and goals."
            : "Review the saved IEP structure, goals, and teacher-managed plan actions."
        }
        actions={
          <>
            <Link to="/iep-plans">
              <Button variant="secondary">Back to plans</Button>
            </Link>
            <Link to={`/iep-plans/${id}/progress`}>
              <Button variant="secondary">View progress</Button>
            </Link>
            {isTeacher && canonicalDetailPlan?.planStatus === "DRAFT" ? (
              <Button variant="accent" onClick={handleActivate} disabled={working}>
                {working ? "Activating draft..." : "Activate draft"}
              </Button>
            ) : null}
            {isTeacher ? (
              <>
                <Link to={`/assignments?iepId=${id}&studentId=${canonicalDetailPlan?.studentId || ""}`}>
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
                <Select value={language} onChange={(event) => setLanguage(event.target.value)}>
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
                <p className="text-sm text-slate-500">{detailPlan.studentName}</p>
                <p className="mt-1 text-lg font-bold">{detailPlan.academicYear}</p>
                <p className="mt-1 text-sm text-slate-500">
                  {formatDate(detailPlan.startDate)} to {formatDate(detailPlan.endDate)}
                </p>
              </div>
              <Badge
                tone={
                  detailPlan.planStatus === "ACTIVE"
                    ? "green"
                    : detailPlan.planStatus === "CLOSED"
                      ? "slate"
                      : "orange"
                }
              >
                {detailPlan.planStatus}
              </Badge>
            </div>
          </Card>

          <Card>
            <h2 className="section-title text-2xl font-bold">Strengths and challenges</h2>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div className="rounded-[24px] bg-white/70 p-5">
                <p className="text-sm font-semibold text-slate-700">Strengths</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(detailPlan.strengths || []).length > 0 ? (
                    detailPlan.strengths.map((item, index) => (
                      <Badge key={`${item}-${index}`} tone="green">
                        {item}
                      </Badge>
                    ))
                  ) : (
                    <p className="text-sm text-slate-500">No strengths recorded.</p>
                  )}
                </div>
              </div>
              <div className="rounded-[24px] bg-white/70 p-5">
                <p className="text-sm font-semibold text-slate-700">Challenges</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(detailPlan.challenges || []).length > 0 ? (
                    detailPlan.challenges.map((item, index) => (
                      <Badge key={`${item}-${index}`} tone="orange">
                        {item}
                      </Badge>
                    ))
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
              {(detailPlan.priorityAreas || []).length > 0 ? (
                detailPlan.priorityAreas.map((item, index) => (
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
              {(detailPlan.goals || []).length > 0 ? (
                detailPlan.goals.map((goal, index) => (
                  <div key={goal._id || index} className="rounded-[24px] bg-white/70 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-lg font-bold">{goal.goalTitle}</p>
                        <p className="text-sm text-slate-600">{goal.goalCategory}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Badge tone="blue">{goal.measurementUnit}</Badge>
                        <Badge
                          tone={
                            goal.goalStatus === "Achieved"
                              ? "green"
                              : goal.goalStatus === "In Progress"
                                ? "orange"
                                : "slate"
                          }
                        >
                          {goal.goalStatus}
                        </Badge>
                      </div>
                    </div>
                    <p className="mt-3 text-sm text-slate-600">
                      {goal.goalDescription || "No goal description provided."}
                    </p>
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
          <h2 className="section-title text-2xl font-bold">Translated plan view</h2>
          <p className="mt-2 text-sm text-slate-600">
            This localized view comes from the translated parent-safe response returned by the backend.
          </p>
          <div className="mt-5 space-y-4">
            {Object.entries(detailPlan || {}).map(([key, value]) => (
              <div key={key} className="rounded-[24px] bg-white/70 p-5">
                <p className="text-sm font-semibold text-slate-700">{key}</p>
                <div className="mt-3">{renderTranslatedValue(value)}</div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
