import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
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
  deleteAssignmentPermanent,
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
      <div className="overflow-hidden rounded-2xl border border-[color:var(--line)] bg-white/85 p-2">
        <div className="flex h-28 items-center justify-center overflow-hidden rounded-xl bg-slate-50">
          <img src={media.url} alt="" className="h-full w-full object-contain" />
        </div>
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
  const navigate = useNavigate();
  const { user } = useAuth();
  const isParent = user?.role === "PARENT";
  const isAdmin = user?.role === "ADMIN";
  const [item, setItem] = useState(null);
  const [canonicalItem, setCanonicalItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [language, setLanguage] = useState("en");
  const [feedback, setFeedback] = useState("");
  const [quizAnswers, setQuizAnswers] = useState([]);
  const [activeQuizIndex, setActiveQuizIndex] = useState(0);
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
      setQuizAnswers(
        baseResponse.quizAttempt?.answers?.length
          ? [...baseResponse.quizAttempt.answers]
          : new Array(response.activityId?.quiz?.questions?.length || 0).fill(null)
      );
      setActiveQuizIndex(0);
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
  const quizQuestions = activity?.quiz?.questions || [];
  const currentQuizQuestion =
    quizQuestions.length > 0 ? quizQuestions[Math.min(activeQuizIndex, quizQuestions.length - 1)] : null;
  const submittedAnswers = actionItem?.quizAttempt?.answers || [];
  const hasSubmittedQuiz = Boolean(actionItem?.quizAttempt?.attemptedAt);
  const currentSubmittedAnswer =
    typeof submittedAnswers[activeQuizIndex] === "number" ? submittedAnswers[activeQuizIndex] : null;
  const currentCorrectIndexes = currentQuizQuestion?.correctIndexes || [];
  const currentCorrectAnswerLabels = currentCorrectIndexes
    .map((optionIndex) => currentQuizQuestion?.options?.[optionIndex]?.text)
    .filter(Boolean);
  const isCurrentAnswerCorrect =
    currentSubmittedAnswer !== null && currentCorrectIndexes.includes(currentSubmittedAnswer);
  const canUseTickDone = actionItem ? canTickDone({ item: actionItem, role: user.role }) : false;
  const canUpload = actionItem ? canSubmitWork({ item: actionItem, role: user.role }) : false;
  const canQuiz = actionItem ? canSubmitQuiz({ item: actionItem, role: user.role }) : false;
  const canReview = actionItem ? canTeacherReview(actionItem, user.role) : false;
  const canDeleteAssignment = (user?.role === "TEACHER" || isAdmin) && actionItem?.status === "ASSIGNED";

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

  async function handleDeleteAssignment() {
    if (!window.confirm("Permanently delete this assignment? This is allowed only while it is still in Assigned status.")) return;
    setWorking("delete-assignment");
    setError("");
    try {
      await deleteAssignmentPermanent(id);
      navigate("/assignments", { replace: true });
    } catch (err) {
      setError(safeMessage(err));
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
            {canDeleteAssignment ? (
              <Button variant="danger" onClick={handleDeleteAssignment} disabled={working === "delete-assignment"}>
                {working === "delete-assignment" ? "Deleting..." : "Delete"}
              </Button>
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
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="section-title text-2xl font-bold text-slate-900">Quiz</h2>
                  {currentQuizQuestion ? (
                    <p className="mt-2 text-sm text-slate-600">
                      Question {activeQuizIndex + 1} of {quizQuestions.length}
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
              <div className="mt-5">
                {currentQuizQuestion ? (
                  <div className="rounded-[28px] border border-[color:var(--line)] bg-[linear-gradient(180deg,rgba(255,255,255,0.96),rgba(248,250,255,0.94))] p-5 shadow-[0_18px_50px_rgba(148,163,184,0.14)]">
                    <div className="rounded-[24px] border border-[color:var(--line)] bg-white/85 px-5 py-6 text-center">
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <Badge tone={getActivityTypeTone(activity?.type)}>{titleize(activity?.type)}</Badge>
                        <Badge tone="blue">Question {activeQuizIndex + 1}</Badge>
                      </div>
                      <p className="mt-4 text-lg font-bold text-slate-900">{currentQuizQuestion.q}</p>
                      {currentQuizQuestion.media?.length ? (
                        <div className="mx-auto mt-5 grid max-w-xl gap-3">
                          {currentQuizQuestion.media.map((media, mediaIndex) => (
                            <QuizMediaBlock key={`question-media-${activeQuizIndex}-${mediaIndex}`} media={media} />
                          ))}
                        </div>
                      ) : null}
                    </div>

                    {hasSubmittedQuiz ? (
                      <div
                        className={`mt-4 rounded-[22px] border px-4 py-3 text-sm ${
                          isCurrentAnswerCorrect
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border-rose-200 bg-rose-50 text-rose-800"
                        }`}
                      >
                        <p className="font-semibold">
                          {isCurrentAnswerCorrect ? (
                            <><span aria-hidden="true">&#10003;</span>{" "}Correct</>
                          ) : (
                            <><span aria-hidden="true">&#10005;</span>{" "}Incorrect</>
                          )}
                        </p>
                        <p className="mt-1">
                          Your answer:{" "}
                          <span className="font-semibold text-slate-900">
                            {currentSubmittedAnswer !== null
                              ? currentQuizQuestion.options?.[currentSubmittedAnswer]?.text || "Not available"
                              : "No answer recorded"}
                          </span>
                        </p>
                        <p className="mt-1">
                          Correct answer:{" "}
                          <span className="font-semibold text-slate-900">
                            {currentCorrectAnswerLabels.length ? currentCorrectAnswerLabels.join(", ") : "-"}
                          </span>
                        </p>
                      </div>
                    ) : null}

                    <div className="mt-5 grid gap-4 md:grid-cols-2">
                      {currentQuizQuestion.options?.map((option, optionIndex) => {
                        const currentAnswer = hasSubmittedQuiz ? currentSubmittedAnswer : quizAnswers[activeQuizIndex];
                        const isSelected = currentAnswer === optionIndex;
                        const isCorrect = currentCorrectIndexes.includes(optionIndex);
                        const optionStateClass = hasSubmittedQuiz
                          ? isSelected && isCorrect
                            ? "border-emerald-300 bg-emerald-50 shadow-[0_10px_30px_rgba(16,185,129,0.10)]"
                            : isSelected && !isCorrect
                              ? "border-rose-300 bg-rose-50 shadow-[0_10px_30px_rgba(244,63,94,0.10)]"
                              : isCorrect
                                ? "border-emerald-200 bg-emerald-50/70"
                                : "border-[color:var(--line)] bg-white/90"
                          : isSelected
                            ? "border-[color:var(--focus)] bg-[color:var(--focus-soft)] shadow-[0_10px_28px_rgba(99,102,241,0.12)]"
                            : "border-[color:var(--line)] bg-white/90 hover:border-[color:var(--focus)]/40 hover:bg-white";

                        return (
                          <label
                            key={`option-${activeQuizIndex}-${optionIndex}`}
                            className={`group flex cursor-pointer flex-col rounded-[22px] border p-4 transition ${optionStateClass}`}
                          >
                            <div className="flex items-start gap-3">
                              <input
                                type="radio"
                                name={`quiz-${activeQuizIndex}`}
                                checked={currentAnswer === optionIndex}
                                onChange={() =>
                                  setQuizAnswers((current) =>
                                    current.map((answer, index) => (index === activeQuizIndex ? optionIndex : answer))
                                  )
                                }
                                disabled={!canQuiz}
                                className="mt-1"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                                    {String.fromCharCode(65 + optionIndex)}
                                  </span>
                                  <span className="text-sm font-semibold text-slate-800">{option.text}</span>
                                </div>
                                {option.media?.length ? (
                                  <div className="mt-3 grid gap-2">
                                    {option.media.map((media, mediaIndex) => (
                                      <QuizMediaBlock
                                        key={`option-media-${activeQuizIndex}-${optionIndex}-${mediaIndex}`}
                                        media={media}
                                      />
                                    ))}
                                  </div>
                                ) : null}
                              </div>
                            </div>

                            {hasSubmittedQuiz ? (
                              <div className="mt-4 flex flex-wrap gap-2">
                                {isSelected ? (
                                  <span
                                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                      isCorrect
                                        ? "bg-emerald-100 text-emerald-700"
                                        : "bg-rose-100 text-rose-700"
                                    }`}
                                  >
                                    <span aria-hidden="true">{isCorrect ? "\u2713" : "\u2715"}</span>{" "}
                                    Your answer
                                  </span>
                                ) : null}
                                {isCorrect ? (
                                  <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                                    <span aria-hidden="true">&#10003;</span>{" "}Correct answer
                                  </span>
                                ) : null}
                              </div>
                            ) : null}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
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
              <div className="mt-4 space-y-3">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                  <p className="text-sm text-emerald-800">
                    Score: <span className="font-semibold text-emerald-900">{actionItem.quizAttempt.score}</span>
                    <span className="text-slate-600"> / {quizQuestions.length}</span>
                  </p>
                </div>
                <p className="text-sm text-slate-600">
                  Submitted {formatDateTime(actionItem.quizAttempt.attemptedAt)}
                </p>
                <p className="text-sm text-slate-500">
                  Use the question navigator to review the selected answer and the correct answer.
                </p>
              </div>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
