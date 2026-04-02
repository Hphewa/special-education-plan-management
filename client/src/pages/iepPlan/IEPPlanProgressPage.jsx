import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../../lib/api.js";
import { useAuth } from "../../context/useAuth.jsx";
import { Badge, Button, Card, EmptyState, Notice, PageIntro, Select } from "../../components/ui.jsx";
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

  const loadPlan = useCallback(async () => {
    setLoadingPlan(true);
    try {
      const response = await api.get(`/iep-plans/${id}`);
      setPlan(response.data.data);
      setError("");
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setLoadingPlan(false);
    }
  }, [id]);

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
    return <Notice>Loading progress view...</Notice>;
  }

  if (error && !plan) {
    return <EmptyState title="Progress unavailable" text={error} />;
  }

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow={isParent ? "Parent" : isAdmin ? "Admin" : "Teacher"}
        title={plan?.planTitle || "IEP progress"}
        subtitle="Review goal progress, weekly trends, recorded history, and the linked activity evidence for this plan."
        actions={
          <>
            <Link to="/iep-plans">
              <Button variant="secondary">Back to plans</Button>
            </Link>
            <Link to={`/iep-plans/${id}`}>
              <Button variant="secondary">View IEP</Button>
            </Link>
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
      {progressError ? <Notice tone="error">{progressError}</Notice> : null}

      <IEPProgressPanel
        summary={progressSummary}
        plan={plan}
        loading={loadingProgress}
        error={progressError}
        onDownloadReport={handleDownloadReport}
        downloadingReport={downloadingReport}
      />

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="section-title text-2xl font-bold">Activity evidence</h2>
            <p className="mt-2 text-sm text-slate-600">
              Review the linked work items that are contributing to this plan&apos;s goal progress.
            </p>
          </div>
          {plan ? (
            <Badge tone={plan.planStatus === "ACTIVE" ? "green" : plan.planStatus === "CLOSED" ? "slate" : "orange"}>
              {plan.planStatus}
            </Badge>
          ) : null}
        </div>

        <div className="mt-5 space-y-4">
          {loadingActivities ? (
            <p className="text-sm text-slate-500">Loading linked activities...</p>
          ) : activities.length === 0 ? (
            <p className="text-sm text-slate-500">No linked activities found for this plan.</p>
          ) : (
            activities.map((item) => {
              const quickTickAllowed =
                isParent && language !== "en" ? false : canTickDone({ item, role: user.role });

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
                  <div className="mt-4 flex flex-wrap gap-3">
                    <Link to={`/assignments/${item._id}`}>
                      <Button variant="secondary">View details</Button>
                    </Link>
                    {quickTickAllowed ? (
                      <Button
                        onClick={() => handleTickDone(item._id)}
                        disabled={workingActivityId === item._id}
                      >
                        {workingActivityId === item._id ? "Updating..." : "Tick done"}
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
