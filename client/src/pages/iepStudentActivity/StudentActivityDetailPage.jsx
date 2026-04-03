import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../../context/useAuth.jsx";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  LoadingBlock,
  Notice,
  PageIntro,
  Select,
  Textarea,
} from "../../components/ui.jsx";
import { formatDate, formatDateTime, safeMessage } from "../../lib/utils.js";
import { getActivityTypeTone } from "../iepActivity/activityShared.js";
import {
  canSubmitQuiz,
  canSubmitWork,
  canTeacherReview,
  canTickDone,
  deleteAllSubmissions,
  deleteSubmission,
  fetchStudentActivity,
  getStatusTone,
  getUploadRequirements,
  markComplete,
  saveFeedback,
  submitQuizAttempt,
  submitWork,
  tickDone,
  titleize,
  updateSubmissionNote,
} from "./studentActivityShared.js";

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

export default function StudentActivityDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const isParent = user?.role === "PARENT";
  const [item, setItem] = useState(null);
  const [canonicalItem, setCanonicalItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [language, setLanguage] = useState("en");
  const [feedback, setFeedback] = useState("");
  const [quizAnswers, setQuizAnswers] = useState([]);
  const [submissionNotes, setSubmissionNotes] = useState({});
  const [uploadRows, setUploadRows] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      let response;
      let baseResponse;

      if (isParent && language !== "en") {
        const [canonicalResponse, localizedResponse] = await Promise.all([
          fetchStudentActivity(id),
          fetchStudentActivity(id, { lang: language }),
        ]);
        baseResponse = canonicalResponse;
        response = localizedResponse;
      } else {
        response = await fetchStudentActivity(id);
        baseResponse = response;
      }

      setCanonicalItem(baseResponse);
      setItem(response);
      setFeedback(baseResponse.teacherFeedback?.comment || "");
      setQuizAnswers(new Array(response.activityId?.quiz?.questions?.length || 0).fill(null));
      setSubmissionNotes(
        Object.fromEntries(
          (baseResponse.submissions || []).map((submission) => [submission.requirementLabel, submission.note || ""])
        )
      );
      const requirements = getUploadRequirements(baseResponse.activityId);
      setUploadRows(
        requirements.length <= 1
          ? [{ requirementLabel: requirements[0]?.label || "", note: "", file: null }]
          : requirements.map((requirement) => ({
              requirementLabel: requirement.label,
              note: "",
              file: null,
            }))
      );
      setError("");
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id, isParent, language]);

  useEffect(() => {
    load();
  }, [load]);

  const actionItem = canonicalItem || item;
  const activity = item?.activityId;
  const actionActivity = actionItem?.activityId;
  const uploadRequirements = useMemo(() => getUploadRequirements(actionActivity), [actionActivity]);
  const displayUploadRequirements = activity?.requirements || [];
  const canUseTickDone = actionItem ? canTickDone({ item: actionItem, role: user.role }) : false;
  const canUpload = actionItem ? canSubmitWork({ item: actionItem, role: user.role }) : false;
  const canQuiz = actionItem ? canSubmitQuiz({ item: actionItem, role: user.role }) : false;
  const canReview = actionItem ? canTeacherReview(actionItem, user.role) : false;

  function updateUploadRow(index, name, value) {
    setUploadRows((current) =>
      current.map((row, rowIndex) => (rowIndex === index ? { ...row, [name]: value } : row))
    );
  }

  async function handleTickDone() {
    setWorking("tick");
    setError("");
    try {
      await tickDone(id);
      setNotice("Activity updated.");
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorking("");
    }
  }

  async function handleSubmitQuiz() {
    if (quizAnswers.some((answer) => typeof answer !== "number")) {
      setError("Select one answer for each quiz question before submitting.");
      return;
    }
    setWorking("quiz");
    setError("");
    try {
      await submitQuizAttempt(id, quizAnswers);
      setNotice("Quiz submitted.");
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorking("");
    }
  }

  async function handleSubmitWork() {
    const rowsWithFiles = uploadRows.filter((row) => row.file);
    if (rowsWithFiles.length === 0) {
      setError("Choose at least one file before submitting.");
      return;
    }

    setWorking("upload");
    setError("");
    try {
      if (rowsWithFiles.length === 1) {
        await submitWork(id, {
          files: [rowsWithFiles[0].file],
          requirementLabel: rowsWithFiles[0].requirementLabel,
          note: rowsWithFiles[0].note,
        });
      } else {
        await submitWork(id, {
          files: rowsWithFiles.map((row) => row.file),
          requirementLabels: rowsWithFiles.map((row) => row.requirementLabel),
          notes: rowsWithFiles.map((row) => row.note),
        });
      }
      setNotice("Submission uploaded.");
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorking("");
    }
  }

  async function handleSaveFeedback() {
    setWorking("feedback");
    setError("");
    try {
      await saveFeedback(id, feedback);
      setNotice("Feedback saved.");
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorking("");
    }
  }

  async function handleMarkComplete() {
    setWorking("complete");
    setError("");
    try {
      await markComplete(id);
      setNotice("Assignment marked complete.");
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorking("");
    }
  }

  async function handleSaveSubmissionNote(requirementLabel) {
    setWorking(`note-${requirementLabel}`);
    setError("");
    try {
      await updateSubmissionNote(id, {
        requirementLabel,
        note: submissionNotes[requirementLabel] || "",
      });
      setNotice("Submission note updated.");
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorking("");
    }
  }

  async function handleDeleteSubmission(requirementLabel) {
    if (!window.confirm("Delete this submission?")) return;
    setWorking(`delete-${requirementLabel}`);
    setError("");
    try {
      await deleteSubmission(id, requirementLabel);
      setNotice("Submission deleted.");
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorking("");
    }
  }

  async function handleDeleteAll() {
    if (!window.confirm("Delete all submissions for this activity?")) return;
    setWorking("delete-all");
    setError("");
    try {
      await deleteAllSubmissions(id);
      setNotice("All submissions deleted.");
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorking("");
    }
  }

  if (loading) return <LoadingBlock text="Loading assigned activity..." />;
  if (!item) return <EmptyState title="Assignment not found" text={error || "This student activity is unavailable."} />;

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow={user.role === "TEACHER" ? "Teacher" : user.role === "PARENT" ? "Parent" : "Admin"}
        title={activity?.title || "Assigned activity"}
        subtitle="Follow the backend rules for the exact completion path, whether this is homework, school work, uploads, or a quiz."
        actions={
          <>
            <Link to="/assignments">
              <Button variant="secondary">Back to assignments</Button>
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

      {notice ? <Notice tone="success">{notice}</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-6">
          <Card>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm text-slate-500">
                  Due {formatDate(actionItem?.dueDate)} | Student {actionItem?.studentId?.fullName || "-"}
                </p>
                <h2 className="section-title mt-2 text-2xl font-bold text-slate-900">Activity information</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge tone={getActivityTypeTone(activity?.type)}>{titleize(activity?.type)}</Badge>
                <Badge tone="blue">{titleize(actionItem?.activityMode)}</Badge>
                <Badge tone={getStatusTone(actionItem?.status)}>{titleize(actionItem?.status)}</Badge>
              </div>
            </div>

            <div className="mt-5 space-y-5">
              <div>
                <p className="text-sm font-semibold text-slate-800">Description</p>
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{activity?.description}</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">Steps</p>
                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{activity?.steps}</p>
              </div>
            </div>
          </Card>

          <Card>
            <h2 className="section-title text-2xl font-bold text-slate-900">Requirements and resources</h2>
            <div className="mt-5 space-y-4">
              {displayUploadRequirements.length ? (
                displayUploadRequirements.map((requirement, index) => (
                  <div key={`${requirement.label}-${index}`} className="rounded-[24px] bg-white/75 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="font-bold text-slate-900">{requirement.label}</p>
                      <Badge tone={requirement.needsUpload ? "orange" : "green"}>
                        {requirement.needsUpload ? "Upload required" : "No upload"}
                      </Badge>
                    </div>
                    {requirement.uploadHint ? <p className="mt-3 text-sm text-slate-600">{requirement.uploadHint}</p> : null}
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">No requirement records were attached to this activity.</p>
              )}

              {activity?.resources?.length ? (
                activity.resources.map((resource) => (
                  <div key={resource._id} className="rounded-[24px] bg-white/75 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <Badge tone={resource.kind === "FILE" ? "blue" : resource.kind === "LINK" ? "slate" : "orange"}>
                        {titleize(resource.kind)}
                      </Badge>
                      <a
                        href={resource.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-semibold text-[color:var(--brand)]"
                      >
                        Open resource
                      </a>
                    </div>
                  </div>
                ))
              ) : null}
            </div>
          </Card>

          {activity?.type === "QUIZ" ? (
            <Card>
              <h2 className="section-title text-2xl font-bold text-slate-900">Quiz</h2>
              <div className="mt-5 space-y-4">
                {activity.quiz?.questions?.map((question, questionIndex) => (
                  <div key={`question-${questionIndex}`} className="rounded-[24px] bg-white/75 p-5">
                    <p className="text-base font-bold text-slate-900">{question.q}</p>
                    {question.media?.length ? (
                      <div className="mt-4 grid gap-3">
                        {question.media.map((media, mediaIndex) => (
                          <QuizMediaBlock key={`question-media-${questionIndex}-${mediaIndex}`} media={media} />
                        ))}
                      </div>
                    ) : null}
                    <div className="mt-4 space-y-3">
                      {question.options?.map((option, optionIndex) => (
                        <label
                          key={`option-${optionIndex}`}
                          className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[color:var(--line)] bg-white/70 px-4 py-3"
                        >
                          <input
                            type="radio"
                            name={`quiz-${questionIndex}`}
                            checked={quizAnswers[questionIndex] === optionIndex}
                            onChange={() =>
                              setQuizAnswers((current) =>
                                current.map((answer, index) => (index === questionIndex ? optionIndex : answer))
                              )
                            }
                            disabled={!canQuiz}
                            className="mt-1"
                          />
                          <div className="min-w-0 flex-1">
                            <span className="text-sm text-slate-700">{option.text}</span>
                            {option.media?.length ? (
                              <div className="mt-3 grid gap-3">
                                {option.media.map((media, mediaIndex) => (
                                  <QuizMediaBlock
                                    key={`option-media-${questionIndex}-${optionIndex}-${mediaIndex}`}
                                    media={media}
                                  />
                                ))}
                              </div>
                            ) : null}
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ) : null}
        </div>

        <div className="space-y-6">
          <Card>
            <h2 className="section-title text-2xl font-bold text-slate-900">Assignment status</h2>
            <div className="mt-5 space-y-3 text-sm text-slate-600">
              <p>Status: <span className="font-semibold text-slate-900">{titleize(actionItem?.status)}</span></p>
              <p>Mode: <span className="font-semibold text-slate-900">{titleize(actionItem?.activityMode)}</span></p>
              <p>Quiz attempt: <span className="font-semibold text-slate-900">{actionItem?.quizAttempt?.attemptedAt ? "Submitted" : "Not yet"}</span></p>
              <p>Submissions: <span className="font-semibold text-slate-900">{actionItem?.submissions?.length || 0}</span></p>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              {canUseTickDone ? (
                <Button onClick={handleTickDone} disabled={working === "tick"}>
                  {working === "tick" ? "Updating..." : "Tick done"}
                </Button>
              ) : null}
              {canQuiz ? (
                <Button variant="accent" onClick={handleSubmitQuiz} disabled={working === "quiz"}>
                  {working === "quiz" ? "Submitting..." : "Submit quiz"}
                </Button>
              ) : null}
              {canUpload ? (
                <Button variant="accent" onClick={handleSubmitWork} disabled={working === "upload"}>
                  {working === "upload" ? "Uploading..." : "Submit work"}
                </Button>
              ) : null}
              {canReview ? (
                <Button variant="secondary" onClick={handleMarkComplete} disabled={working === "complete"}>
                  {working === "complete" ? "Updating..." : "Mark complete"}
                </Button>
              ) : null}
            </div>
          </Card>

          {canUpload ? (
            <Card>
              <h2 className="section-title text-xl font-bold text-slate-900">Upload submission</h2>
              <div className="mt-5 space-y-4">
                {uploadRows.map((row, index) => (
                  <div key={`${row.requirementLabel}-${index}`} className="rounded-[24px] bg-white/75 p-5">
                    {uploadRequirements.length > 1 ? (
                      <Field label="Requirement">
                        <select
                          value={row.requirementLabel}
                          onChange={(event) => updateUploadRow(index, "requirementLabel", event.target.value)}
                          className="w-full rounded-2xl border border-[color:var(--line)] bg-white/80 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[color:var(--focus)] focus:ring-4 focus:ring-[color:var(--focus-ring)]"
                        >
                          <option value="">Select requirement</option>
                          {uploadRequirements.map((requirement) => (
                            <option key={requirement.label} value={requirement.label}>
                              {requirement.label}
                            </option>
                          ))}
                        </select>
                      </Field>
                    ) : (
                      <p className="mb-3 text-sm font-semibold text-slate-800">{row.requirementLabel}</p>
                    )}
                    <input
                      type="file"
                      onChange={(event) => updateUploadRow(index, "file", event.target.files?.[0] || null)}
                      className="block text-sm text-slate-600"
                    />
                    <div className="mt-3">
                      <Field label="Note">
                        <Textarea
                          rows={3}
                          value={row.note}
                          onChange={(event) => updateUploadRow(index, "note", event.target.value)}
                        />
                      </Field>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ) : null}

          {(actionItem?.submissions?.length || 0) > 0 ? (
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="section-title text-xl font-bold text-slate-900">Submissions</h2>
                {(user.role === "TEACHER" || user.role === "PARENT") && actionItem.status !== "COMPLETED" ? (
                  <Button variant="danger" onClick={handleDeleteAll} disabled={working === "delete-all"}>
                    {working === "delete-all" ? "Deleting..." : "Delete all"}
                  </Button>
                ) : null}
              </div>

              <div className="mt-5 space-y-4">
                {actionItem.submissions.map((submission) => (
                  <div key={submission.requirementLabel} className="rounded-[24px] bg-white/75 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-bold text-slate-900">{submission.requirementLabel || "Submission"}</p>
                        <p className="mt-2 text-sm text-slate-600">Submitted {formatDateTime(submission.submittedAt)}</p>
                        <a
                          href={submission.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-block text-sm font-semibold text-[color:var(--brand)]"
                        >
                          Open file
                        </a>
                      </div>
                      {(user.role === "TEACHER" || user.role === "PARENT") && actionItem.status !== "COMPLETED" ? (
                        <Button
                          variant="danger"
                          onClick={() => handleDeleteSubmission(submission.requirementLabel)}
                          disabled={working === `delete-${submission.requirementLabel}`}
                        >
                          Delete
                        </Button>
                      ) : null}
                    </div>

                    {(user.role === "TEACHER" || user.role === "PARENT") && actionItem.status !== "COMPLETED" ? (
                      <div className="mt-4 space-y-3">
                        <Textarea
                          rows={3}
                          value={submissionNotes[submission.requirementLabel] ?? submission.note ?? ""}
                          onChange={(event) =>
                            setSubmissionNotes((current) => ({
                              ...current,
                              [submission.requirementLabel]: event.target.value,
                            }))
                          }
                        />
                        <Button
                          variant="secondary"
                          onClick={() => handleSaveSubmissionNote(submission.requirementLabel)}
                          disabled={working === `note-${submission.requirementLabel}`}
                        >
                          {working === `note-${submission.requirementLabel}` ? "Saving..." : "Save note"}
                        </Button>
                      </div>
                    ) : submission.note ? (
                      <p className="mt-4 text-sm text-slate-600">{submission.note}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            </Card>
          ) : null}

          {user.role === "TEACHER" ? (
            <Card>
              <h2 className="section-title text-xl font-bold text-slate-900">Teacher feedback</h2>
              <div className="mt-5 space-y-4">
                <Textarea rows={4} value={feedback} onChange={(event) => setFeedback(event.target.value)} />
                <Button variant="secondary" onClick={handleSaveFeedback} disabled={working === "feedback"}>
                  {working === "feedback" ? "Saving..." : "Save feedback"}
                </Button>
              </div>
            </Card>
          ) : actionItem?.teacherFeedback?.comment ? (
            <Card>
              <h2 className="section-title text-xl font-bold text-slate-900">Teacher feedback</h2>
              <p className="mt-4 text-sm text-slate-600">{actionItem.teacherFeedback.comment}</p>
            </Card>
          ) : null}

          {actionItem?.quizAttempt?.attemptedAt ? (
            <Card>
              <h2 className="section-title text-xl font-bold text-slate-900">Quiz result</h2>
              <p className="mt-4 text-sm text-slate-600">
                Score: <span className="font-semibold text-slate-900">{actionItem.quizAttempt.score}</span>
              </p>
              <p className="mt-2 text-sm text-slate-600">
                Submitted {formatDateTime(actionItem.quizAttempt.attemptedAt)}
              </p>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
