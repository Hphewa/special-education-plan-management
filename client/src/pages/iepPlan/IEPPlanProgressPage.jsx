import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../../lib/api.js";
import { useAuth } from "../../context/useAuth.jsx";
import { Badge, Button, Card, EmptyState, Notice, PageIntro, Select } from "../../components/ui.jsx";
import { getIEPCopy, translateIEPEnum } from "../../lib/iepUiCopy.js";
import { mergeLocalizedPlan } from "../../lib/iepLocalizedPlan.js";
import { formatDate, safeMessage } from "../../lib/utils.js";
import { canTickDone } from "../iepStudentActivity/studentActivityShared.js";
import IEPProgressPanel from "./IEPProgressPanel.jsx";
import { downloadIEPProgressReport, fetchIEPProgressSummary } from "./iepProgressShared.js";

export default function IEPPlanProgressPage() {
  const { user } = useAuth();
  const { id } = useParams();
  const isTeacher = user?.role === "TEACHER";
  const isParent = user?.role === "PARENT";
  const isAdmin = user?.role === "ADMIN";
  const [plan, setPlan] = useState(null);
  const [canonicalPlan, setCanonicalPlan] = useState(null);
  const [activities, setActivities] = useState([]);
  const [progressSummary, setProgressSummary] = useState(null);
  const [loadingPlan, setLoadingPlan] = useState(true);
  const [loadingActivities, setLoadingActivities] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(true);
  const [downloadingReport, setDownloadingReport] = useState(false);
  const [workingActivityId, setWorkingActivityId] = useState("");
  const [language, setLanguage] = useState("en");
  const [error, setError] = useState("");
  const [progressError, setProgressError] = useState("");
  const copy = getIEPCopy(language);
  const commonCopy = copy.common;
  const progressCopy = copy.progress;

  const loadPlan = useCallback(async () => {
    setLoadingPlan(true);
    try {
      const response = await api.get(`/iep-plans/${id}`);
      const nextCanonicalPlan = response.data.data;
      setCanonicalPlan(nextCanonicalPlan);
      if (isParent && language !== "en") {
        try {
          const localizedResponse = await api.get(`/iep-plans/${id}`, {
            params: { lang: language },
          });
          setPlan(mergeLocalizedPlan(localizedResponse.data?.data, nextCanonicalPlan, language));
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
      setLoadingPlan(false);
    }
  }, [id, isParent, language]);

  const loadActivities = useCallback(async () => {
    setLoadingActivities(true);
    try {
      const response = await api.get(`/student-activities/by-iep/${id}`, {
        params: isParent ? { lang: language } : undefined,
      });
      setActivities(response.data.data || []);
      setError("");
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setLoadingActivities(false);
    }
  }, [id, isParent, language]);

  const loadProgress = useCallback(async () => {
    setLoadingProgress(true);
    try {
      const summary = await fetchIEPProgressSummary(id);
      setProgressSummary(summary);
      setProgressError("");
    } catch (err) {
      setProgressError(safeMessage(err));
    } finally {
      setLoadingProgress(false);
    }
  }, [id]);

  useEffect(() => {
    loadPlan();
  }, [loadPlan]);

  useEffect(() => {
    if (isParent || isTeacher || isAdmin) {
      loadActivities();
      loadProgress();
    }
  }, [isAdmin, isParent, isTeacher, loadActivities, loadProgress]);

  async function handleTickDone(activityId) {
    setWorkingActivityId(activityId);
    setError("");
    try {
      await api.patch(`/student-activities/${activityId}/tick-done`);
      await Promise.all([loadActivities(), loadPlan(), loadProgress()]);
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorkingActivityId("");
    }
  }

  async function handleDownloadReport() {
    setDownloadingReport(true);
    setProgressError("");
    try {
      await downloadIEPProgressReport(id);
    } catch (err) {
      setProgressError(safeMessage(err));
    } finally {
      setDownloadingReport(false);
    }
  }

  if (loadingPlan) {
    return <Notice>{commonCopy.loadingProgress}</Notice>;
  }

  if (error && !plan) {
    return <EmptyState title="Progress unavailable" text={error} />;
  }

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
        title={plan?.planTitle || canonicalPlan?.planTitle || progressCopy.titleFallback}
        subtitle={progressCopy.subtitle}
        actions={
          <>
            <Link to="/iep-plans">
              <Button variant="secondary">{commonCopy.backToPlans}</Button>
            </Link>
            <Link to={`/iep-plans/${id}`}>
              <Button variant="secondary">{progressCopy.viewIep}</Button>
            </Link>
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
      {progressError ? <Notice tone="error">{progressError}</Notice> : null}

      <IEPProgressPanel
        summary={progressSummary}
        plan={plan}
        loading={loadingProgress}
        error={progressError}
        onDownloadReport={handleDownloadReport}
        downloadingReport={downloadingReport}
        language={language}
      />

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="section-title text-2xl font-bold">{progressCopy.activityEvidence}</h2>
            <p className="mt-2 text-sm text-slate-600">{progressCopy.activityEvidenceHint}</p>
          </div>
          {plan ? (
            <Badge
              tone={
                canonicalPlan?.planStatus === "ACTIVE"
                  ? "green"
                  : canonicalPlan?.planStatus === "CLOSED"
                    ? "slate"
                    : "orange"
              }
            >
              {translateIEPEnum(language, "planStatus", plan.planStatus)}
            </Badge>
          ) : null}
        </div>

        <div className="mt-5 space-y-4">
          {loadingActivities ? (
            <p className="text-sm text-slate-500">{progressCopy.loadingActivities}</p>
          ) : activities.length === 0 ? (
            <p className="text-sm text-slate-500">{progressCopy.noActivities}</p>
          ) : (
            activities.map((item) => {
              const quickTickAllowed =
                isParent && language !== "en" ? false : canTickDone({ item, role: user.role });

              return (
                <div key={item._id} className="rounded-[24px] bg-white/70 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-lg font-bold">{item.activityId?.title || progressCopy.activityFallback}</p>
                      <p className="text-sm text-slate-600">{progressCopy.due}: {formatDate(item.dueDate)}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge tone="blue">{translateIEPEnum(language, "activityMode", item.activityMode)}</Badge>
                      <Badge tone={item.status === "COMPLETED" ? "green" : "orange"}>
                        {translateIEPEnum(language, "activityStatus", item.status)}
                      </Badge>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <Link to={`/assignments/${item._id}`}>
                      <Button variant="secondary">{progressCopy.viewDetails}</Button>
                    </Link>
                    {quickTickAllowed ? (
                      <Button
                        onClick={() => handleTickDone(item._id)}
                        disabled={workingActivityId === item._id}
                      >
                        {workingActivityId === item._id ? progressCopy.updating : progressCopy.tickDone}
                      </Button>
                    ) : null}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </Card>
    </div>
  );
}
