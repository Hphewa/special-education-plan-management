import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../context/useAuth.jsx";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingBlock,
  Notice,
  PageIntro,
} from "../../components/ui.jsx";
import { formatDate, safeMessage } from "../../lib/utils.js";
import {
  deleteActivityPermanent,
  fetchActivity,
  getActivityTypeChipClass,
  getActivityTypeTone,
  summarizeResource,
  titleize,
} from "./activityShared.js";

function getQuizMediaDisplayKind(media) {
  const explicitKind = String(media?.kind || "").toUpperCase();
  if (["IMAGE", "AUDIO", "VIDEO"].includes(explicitKind)) return explicitKind;

  const fileType = String(media?.fileType || "").toLowerCase();
  if (fileType.startsWith("image/")) return "IMAGE";
  if (fileType.startsWith("audio/")) return "AUDIO";
  if (fileType.startsWith("video/")) return "VIDEO";

  const url = String(media?.url || "").toLowerCase();
  if (/\.(png|jpe?g|gif|webp|bmp|svg)(\?|$)/.test(url)) return "IMAGE";
  if (/\.(mp3|wav|ogg|m4a)(\?|$)/.test(url)) return "AUDIO";
  if (/\.(mp4|webm|mov|m4v)(\?|$)/.test(url)) return "VIDEO";

  return explicitKind || "FILE";
}

function QuizMediaBlock({ media }) {
  if (!media?.url) return null;
  const displayKind = getQuizMediaDisplayKind(media);

  if (displayKind === "IMAGE") {
    return (
      <div className="overflow-hidden rounded-2xl border border-[color:var(--line)] bg-white/70">
        <img src={media.url} alt="" className="h-40 w-full object-cover" />
      </div>
    );
  }

  if (displayKind === "AUDIO") {
    return (
      <div className="rounded-2xl border border-[color:var(--line)] bg-white/70 p-3">
        <audio controls src={media.url} className="w-full" />
      </div>
    );
  }

  if (displayKind === "VIDEO") {
    return (
      <div className="rounded-2xl border border-[color:var(--line)] bg-white/70 p-3">
        <video controls src={media.url} className="max-h-48 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[color:var(--line)] bg-white/70 p-3">
      <a
        href={media.url}
        target="_blank"
        rel="noreferrer"
        className="text-sm font-semibold text-[color:var(--brand)]"
      >
        Open {titleize(displayKind)}
      </a>
      {media.thumbnail ? (
        <div className="mt-3 overflow-hidden rounded-xl border border-[color:var(--line)] bg-white">
          <img src={media.thumbnail} alt="" className="h-28 w-full object-cover" />
        </div>
      ) : null}
    </div>
  );
}

export default function ActivityDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [error, setError] = useState("");
  const [activeQuizIndex, setActiveQuizIndex] = useState(0);
  const [working, setWorking] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetchActivity(id);
      setActivity(response);
      setError("");
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setActiveQuizIndex(0);
  }, [activity?._id]);

  async function handleDelete() {
    if (activity?.hasLinkedAssignments) {
      setError("This activity cannot be deleted because it is still linked to assignments.");
      return;
    }
    if (!window.confirm("Permanently delete this activity and all uploaded resources?")) return;
    setWorking("delete");
    setError("");
    try {
      await deleteActivityPermanent(id);
      navigate("/activities", { replace: true, state: { notice: "Activity permanently deleted." } });
    } catch (err) {
      setError(safeMessage(err));
      setWorking("");
    }
  }

  const isOwner = String(activity?.createdByTeacherId) === String(user?._id);
  const canManage = user?.role === "TEACHER" && isOwner;
  const isAdmin = user?.role === "ADMIN";
  const canDeleteActivity = canManage || isAdmin;
  const deleteBlockedByAssignments = activity?.hasLinkedAssignments === true;
  const uploadRequirements = useMemo(
    () => activity?.requirements?.filter((requirement) => requirement.needsUpload) || [],
    [activity]
  );
  const quizQuestions = activity?.quiz?.questions || [];
  const useSingleQuestionPreview = quizQuestions.length > 0;
  const visibleQuizQuestions = useSingleQuestionPreview
    ? [quizQuestions[Math.min(activeQuizIndex, quizQuestions.length - 1)]]
    : quizQuestions;

  if (loading) return <LoadingBlock text="Loading activity details..." />;
  if (!activity) return <EmptyState title="Activity not found" text={error || "This activity is unavailable."} />;

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow={user?.role === "ADMIN" ? "Admin" : "Teacher"}
        title={activity.title}
        subtitle={
          isAdmin
            ? "Review the full activity setup here and move into assignment audit when you need to inspect how it is being used."
            : "Review the full activity setup here. Use the edit page whenever you need to change quiz media, resources, or uploaded files."
        }
        actions={
          <div className="flex flex-wrap gap-3">
            <Link to="/activities">
              <Button variant="secondary">Back to library</Button>
            </Link>
            {canManage ? (
              <>
                <Link to={`/activities/${id}/edit`}>
                  <Button>Edit activity</Button>
                </Link>
                <Link to={`/assignments?activityId=${activity._id}`}>
                  <Button variant="accent">Assign activity</Button>
                </Link>
              </>
            ) : null}
            {canDeleteActivity ? (
              <Button
                variant="danger"
                onClick={handleDelete}
                disabled={working === "delete" || deleteBlockedByAssignments}
                title={
                  deleteBlockedByAssignments
                    ? "This activity cannot be permanently deleted while it is linked to assignments."
                    : undefined
                }
              >
                {working === "delete"
                  ? "Deleting..."
                  : deleteBlockedByAssignments
                    ? "Cannot delete"
                    : "Delete permanently"}
              </Button>
            ) : null}
            {isAdmin ? (
              <Link to="/assignments">
                <Button variant="ghost">Open assignment audit</Button>
              </Link>
            ) : null}
          </div>
        }
      />

      {notice ? <Notice tone="success">{notice}</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-6">
          <Card>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm text-slate-500">Created {formatDate(activity.createdAt)}</p>
                <h2 className="section-title mt-2 text-2xl font-bold text-slate-900">Activity overview</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge tone="custom" className={`shadow-sm ${getActivityTypeChipClass(activity.type)}`}>
                  {titleize(activity.type)}
                </Badge>
                <Badge tone={activity.isActive ? "green" : "slate"}>
                  {activity.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
            </div>

            <div className="mt-5 space-y-5">
              <div>
                <p className="text-sm font-semibold text-slate-800">Description</p>
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{activity.description}</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">Steps</p>
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{activity.steps}</p>
              </div>
            </div>
          </Card>

          <Card>
            <h2 className="section-title text-2xl font-bold text-slate-900">Requirements</h2>
            <div className="mt-5 space-y-4">
              {activity.requirements?.length ? (
                activity.requirements.map((requirement, index) => (
                  <div key={`${requirement.label}-${index}`} className="rounded-[24px] bg-white/75 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-base font-bold text-slate-900">{requirement.label}</p>
                      <div className="flex flex-wrap gap-2">
                        <Badge tone={requirement.mustDo !== false ? "orange" : "slate"}>
                          {requirement.mustDo !== false ? "Must do" : "Optional"}
                        </Badge>
                        <Badge tone={requirement.needsUpload ? "blue" : "green"}>
                          {requirement.needsUpload ? "Upload required" : "No upload"}
                        </Badge>
                      </div>
                    </div>
                    {requirement.needsUpload ? (
                      <div className="mt-4 space-y-2">
                        <div className="flex flex-wrap gap-2">
                          {requirement.uploadTypes?.map((type) => (
                            <Badge key={type} tone="blue">
                              {titleize(type)}
                            </Badge>
                          ))}
                        </div>
                        {requirement.uploadHint ? (
                          <p className="text-sm text-slate-600">{requirement.uploadHint}</p>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                ))
              ) : (
                <EmptyState title="No requirements added" text="This activity can be completed without extra requirement entries." />
              )}
            </div>
          </Card>

          {activity.type === "QUIZ" ? (
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="section-title text-2xl font-bold text-slate-900">Quiz preview</h2>
                  {useSingleQuestionPreview ? (
                    <p className="mt-2 text-sm text-slate-600">
                      Showing question {activeQuizIndex + 1} of {quizQuestions.length}
                    </p>
                  ) : null}
                </div>
                {quizQuestions.length > 1 ? (
                  <div className="flex flex-wrap gap-3">
                    <Button
                      variant="secondary"
                      onClick={() => setActiveQuizIndex((current) => Math.max(0, current - 1))}
                      disabled={activeQuizIndex === 0}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() =>
                        setActiveQuizIndex((current) => Math.min(quizQuestions.length - 1, current + 1))
                      }
                      disabled={activeQuizIndex === quizQuestions.length - 1}
                    >
                      Next
                    </Button>
                  </div>
                ) : null}
              </div>
              <div className="mt-5 space-y-4">
                {visibleQuizQuestions.map((question, renderIndex) => {
                  const questionIndex = useSingleQuestionPreview ? activeQuizIndex : renderIndex;
                  return (
                  <div key={`quiz-${questionIndex}`} className="rounded-[24px] bg-white/75 p-5">
                    <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">
                      Question {questionIndex + 1}
                    </p>
                    <p className="mt-3 text-base font-bold text-slate-900">{question.q}</p>
                    {question.media?.length ? (
                      <div className="mt-4 grid gap-3">
                        {question.media.map((media, mediaIndex) => (
                          <div key={`question-media-${questionIndex}-${mediaIndex}`} className="space-y-3">
                            <QuizMediaBlock media={media} />
                          </div>
                        ))}
                      </div>
                    ) : null}
                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                      {question.options?.map((option, optionIndex) => (
                        <div
                          key={`quiz-option-${optionIndex}`}
                          className="rounded-2xl border border-[color:var(--line)] bg-white/70 px-4 py-3 text-sm text-slate-700"
                        >
                          <span className="font-semibold">{String.fromCharCode(65 + optionIndex)}.</span>{" "}
                          {option.text}
                          {question.correctIndexes?.includes(optionIndex) ? (
                            <span className="ml-2 rounded-full bg-emerald-100 px-2 py-1 text-xs font-bold text-emerald-700">
                              Correct
                            </span>
                          ) : null}
                          {option.media?.length ? (
                            <div className="mt-3 grid gap-3">
                              {option.media.map((media, mediaIndex) => (
                                <div key={`option-media-${questionIndex}-${optionIndex}-${mediaIndex}`} className="space-y-3">
                                  <QuizMediaBlock media={media} />
                                </div>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </div>
                  );
                })}
              </div>
            </Card>
          ) : null}
        </div>

        <div className="space-y-6">
          <Card>
            <h2 className="section-title text-2xl font-bold text-slate-900">Assignment readiness</h2>
            <div className="mt-5 space-y-3 text-sm text-slate-600">
              <div className="flex flex-wrap gap-2">
                <Badge tone="slate">{activity.resources?.length || 0} resources</Badge>
                <Badge tone={uploadRequirements.length > 0 ? "orange" : "green"}>
                  {uploadRequirements.length > 0 ? `${uploadRequirements.length} upload steps` : "No uploads required"}
                </Badge>
              </div>
              <p>
                {activity.type === "QUIZ"
                  ? "Quiz assignments are completed through the quiz-attempt flow."
                  : uploadRequirements.length > 0
                    ? "This activity should move through submission and review before the teacher marks it complete."
                    : "This activity can use the simple tick-done flow in the right role and mode."}
              </p>
            </div>
          </Card>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="section-title text-2xl font-bold text-slate-900">Resources</h2>
                <p className="mt-2 text-sm text-slate-600">Review the resources attached to this activity.</p>
              </div>
              <Badge tone="blue">{activity.resources?.length || 0} total</Badge>
            </div>

            <div className="mt-5 space-y-4">
              {activity.resources?.length ? (
                activity.resources.map((resource) => (
                  <div key={resource._id} className="rounded-[24px] bg-white/75 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <Badge tone={resource.kind === "FILE" ? "blue" : resource.kind === "LINK" ? "slate" : "orange"}>
                          {titleize(resource.kind)}
                        </Badge>
                        <p className="mt-3 break-all text-sm text-slate-600">{summarizeResource(resource)}</p>
                        <a
                          href={resource.url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-block text-sm font-semibold text-[color:var(--brand)]"
                        >
                          Open resource
                        </a>
                      </div>
                    </div>

                    {resource.thumbnail ? (
                      <div className="mt-4 overflow-hidden rounded-2xl border border-[color:var(--line)] bg-white/70">
                        <img src={resource.thumbnail} alt="" className="h-40 w-full object-cover" />
                      </div>
                    ) : null}
                  </div>
                ))
              ) : (
                <EmptyState title="No resources yet" text="Add helpful links or files so this activity is ready to assign." />
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
