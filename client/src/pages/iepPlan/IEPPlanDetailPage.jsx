import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../../lib/api.js";
import { useAuth } from "../../context/useAuth.jsx";
import { Badge, Button, Card, EmptyState, Notice, PageIntro, Select } from "../../components/ui.jsx";
import { getIEPCopy } from "../../lib/iepUiCopy.js";
import { mergeLocalizedPlan } from "../../lib/iepLocalizedPlan.js";
import { formatDate, safeMessage } from "../../lib/utils.js";

function GoalMetaItem({ label, value }) {
  return (
    <div className="rounded-[20px] border border-white/70 bg-white/80 px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <p className="mt-2 break-words text-sm font-semibold text-slate-800">{value ?? "-"}</p>
    </div>
  );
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

  const copy = getIEPCopy(language);
  const commonCopy = copy.common;
  const detailCopy = copy.detail;

  const loadPlan = useCallback(async () => {
    setLoading(true);
    try {
      const canonicalResponse = await api.get(`/iep-plans/${id}`);
      const nextCanonicalPlan = canonicalResponse.data.data;
      setCanonicalPlan(nextCanonicalPlan);

      if (isParent && language !== "en") {
        try {
          const translatedResponse = await api.get(`/iep-plans/${id}`, { params: { lang: language } });
          setPlan(mergeLocalizedPlan(translatedResponse.data.data, nextCanonicalPlan, language));
        } catch {
          setPlan(nextCanonicalPlan);
        }
      } else {
        setPlan(nextCanonicalPlan);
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

  async function handleArchive() {
    if (!window.confirm("Archive this IEP plan and hide its linked activities from normal use?")) return;

    setWorking(true);
    try {
      await api.delete(`/iep-plans/${id}`);
      navigate("/iep-plans");
    } catch (err) {
      setError(safeMessage(err));
      setWorking(false);
    }
  }

  async function handlePermanentDelete() {
    if (!window.confirm("Permanently delete this IEP plan and all linked activities? This cannot be undone.")) {
      return;
    }

    setWorking(true);
    try {
      await api.delete(`/iep-plans/${id}/permanent`);
      navigate("/iep-plans");
    } catch (err) {
      setError(safeMessage(err));
      setWorking(false);
    }
  }

  if (loading) {
    return <Notice>{commonCopy.loadingPlan}</Notice>;
  }

  if (error && !plan && !canonicalPlan) {
    return <EmptyState title="Plan unavailable" text={error} />;
  }

  const detailPlan = plan || canonicalPlan;
  const canonicalDetailPlan = canonicalPlan || plan;
  const isClosed = canonicalDetailPlan?.planStatus === "CLOSED";
  const hasCanonicalPlanShape = Boolean(
    canonicalDetailPlan?.planTitle &&
      canonicalDetailPlan?.academicYear &&
      Array.isArray(canonicalDetailPlan?.goals)
  );

  const getPlanStatusTone = (status) =>
    status === "ACTIVE" ? "green" : status === "CLOSED" ? "slate" : "orange";

  const getGoalStatusTone = (status) =>
    status === "Achieved" ? "green" : status === "In Progress" ? "orange" : "slate";

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow={
          isParent
            ? commonCopy.parentEyebrow
            : isAdmin
              ? commonCopy.adminEyebrow
              : commonCopy.teacherEyebrow
        }
        title={detailPlan.planTitle || "IEP plan"}
        subtitle={isParent ? detailCopy.parentSubtitle : detailCopy.teacherSubtitle}
        actions={
          <>
            <Link to="/iep-plans">
              <Button variant="secondary">{commonCopy.backToPlans}</Button>
            </Link>
            {isTeacher ? (
              <>
                <Link to={`/iep-plans/${id}/edit`}>
                  <Button disabled={isClosed || working}>Edit plan</Button>
                </Link>
                <Button variant="danger" onClick={handleArchive} disabled={working}>
                  {working ? "Archiving..." : "Archive plan"}
                </Button>
              </>
            ) : null}
            {isAdmin ? (
              <Button variant="danger" onClick={handlePermanentDelete} disabled={working}>
                {working ? "Deleting..." : "Delete permanently"}
              </Button>
            ) : null}
            {isParent ? (
              <div className="min-w-[170px]">
                <Select value={language} onChange={(event) => setLanguage(event.target.value)}>
                  {commonCopy.languageOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </div>
            ) : null}
          </>
        }
      />

      {error ? <Notice tone="error">{error}</Notice> : null}
      {isTeacher && isClosed ? <Notice>{detailCopy.closedPlanNotice}</Notice> : null}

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
              <Badge tone={getPlanStatusTone(canonicalDetailPlan?.planStatus)}>
                {detailPlan.planStatus}
              </Badge>
            </div>
          </Card>

          <Card>
            <h2 className="section-title text-2xl font-bold">{detailCopy.strengthsAndChallenges}</h2>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              <div className="rounded-[24px] bg-white/70 p-5">
                <p className="text-sm font-semibold text-slate-700">{detailCopy.strengths}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(detailPlan.strengths || []).length > 0 ? (
                    detailPlan.strengths.map((item, index) => (
                      <Badge key={`${item}-${index}`} tone="green">
                        {item}
                      </Badge>
                    ))
                  ) : (
                    <p className="text-sm text-slate-500">{detailCopy.noStrengths}</p>
                  )}
                </div>
              </div>
              <div className="rounded-[24px] bg-white/70 p-5">
                <p className="text-sm font-semibold text-slate-700">{detailCopy.challenges}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(detailPlan.challenges || []).length > 0 ? (
                    detailPlan.challenges.map((item, index) => (
                      <Badge key={`${item}-${index}`} tone="orange">
                        {item}
                      </Badge>
                    ))
                  ) : (
                    <p className="text-sm text-slate-500">{detailCopy.noChallenges}</p>
                  )}
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <h2 className="section-title text-2xl font-bold">{detailCopy.priorityAreas}</h2>
            <div className="mt-5 space-y-3">
              {(detailPlan.priorityAreas || []).length > 0 ? (
                detailPlan.priorityAreas.map((item, index) => (
                  <div key={`${item.category}-${index}`} className="rounded-[24px] bg-white/70 p-5">
                    <p className="text-sm font-semibold text-slate-700">{item.category}</p>
                    <p className="mt-2 text-sm text-slate-600">{item.description}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">{detailCopy.noPriorityAreas}</p>
              )}
            </div>
          </Card>

          <Card>
            <h2 className="section-title text-2xl font-bold">{detailCopy.goals}</h2>
            <div className="mt-5 space-y-4">
              {(detailPlan.goals || []).length > 0 ? (
                detailPlan.goals.map((goal, index) => (
                  <div
                    key={goal._id || index}
                    className="rounded-[28px] border border-white/70 bg-white/75 p-5 shadow-[0_14px_30px_rgba(148,163,184,0.08)]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="max-w-3xl">
                        <p className="break-words text-xl font-bold text-slate-900">{goal.goalTitle}</p>
                        <p className="text-sm text-slate-600">{goal.goalCategory}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Badge tone={getGoalStatusTone(canonicalDetailPlan?.goals?.[index]?.goalStatus)}>
                          {goal.goalStatus}
                        </Badge>
                      </div>
                    </div>

                    <p className="mt-4 rounded-[20px] bg-white/65 px-4 py-3 text-sm leading-6 text-slate-600">
                      {goal.goalDescription || detailCopy.noGoalDescription}
                    </p>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      <GoalMetaItem label={detailCopy.baseline} value={goal.baselineValue} />
                      <GoalMetaItem label={detailCopy.target} value={goal.targetValue} />
                      <GoalMetaItem label={detailCopy.current} value={goal.currentValue} />
                      <GoalMetaItem label={detailCopy.progress} value={`${goal.progressPercent ?? 0}%`} />
                      <GoalMetaItem label={detailCopy.method} value={goal.measurementMethod} />
                      <GoalMetaItem label={detailCopy.reviewDate} value={formatDate(goal.reviewDate)} />
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">{detailCopy.noGoals}</p>
              )}
            </div>
          </Card>
        </>
      ) : (
        <EmptyState
          title="Plan unavailable"
          text={error || "The plan response is missing the expected IEP structure."}
        />
      )}
    </div>
  );
}
