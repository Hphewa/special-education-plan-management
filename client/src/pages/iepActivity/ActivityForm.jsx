import {
  Badge,
  Button,
  Card,
  Field,
  Input,
  Notice,
  Select,
  Textarea,
} from "../../components/ui.jsx";
import {
  ACTIVITY_TYPES,
  RESOURCE_KINDS,
  UPLOAD_TYPES,
  createQuizQuestion,
  createRequirement,
  createResource,
  titleize,
} from "./activityShared.js";

function Toggle({ checked, onChange, label, hint }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[color:var(--line)] bg-white/70 px-4 py-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-1 h-4 w-4 rounded border-[color:var(--line)] text-[color:var(--brand)] focus:ring-[color:var(--focus-ring)]"
      />
      <span>
        <span className="block text-sm font-semibold text-slate-800">{label}</span>
        {hint ? <span className="mt-1 block text-xs text-slate-500">{hint}</span> : null}
      </span>
    </label>
  );
}

export default function ActivityForm({
  activity = null,
  form,
  setForm,
  quizMediaWorking = "",
  onUploadQuizQuestionMedia = null,
  onUploadQuizOptionMedia = null,
  onDeleteQuizMedia = null,
  quizQuestionFiles = {},
  setQuizQuestionFiles = () => {},
  quizOptionFiles = {},
  setQuizOptionFiles = () => {},
  pendingResourceFiles = [],
  setPendingResourceFiles = () => {},
  pendingQuizQuestionFiles = {},
  setPendingQuizQuestionFiles = () => {},
  pendingQuizOptionFiles = {},
  setPendingQuizOptionFiles = () => {},
  onSubmit,
  submitting,
  submitLabel,
  error,
  notice,
  mode = "create",
}) {
  const isQuiz = form.type === "QUIZ";
  const isCreateMode = mode === "create";
  const isEditMode = mode === "edit";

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

  function QuizMediaPreview({ media }) {
    if (!media?.url) return null;
    const displayKind = getQuizMediaDisplayKind(media);

    if (displayKind === "IMAGE") {
      return (
        <div className="overflow-hidden rounded-2xl border border-[color:var(--line)] bg-white/80">
          <img src={media.url} alt="" className="h-32 w-full object-cover" />
        </div>
      );
    }

    if (displayKind === "AUDIO") {
      return (
        <div className="rounded-2xl border border-[color:var(--line)] bg-white/80 p-3">
          <audio controls src={media.url} className="w-full" />
        </div>
      );
    }

    if (displayKind === "VIDEO") {
      return (
        <div className="rounded-2xl border border-[color:var(--line)] bg-white/80 p-3">
          <video controls src={media.url} className="max-h-40 w-full rounded-xl" />
        </div>
      );
    }

    return (
      <div className="rounded-2xl border border-[color:var(--line)] bg-white/80 p-3">
        <a
          href={media.url}
          target="_blank"
          rel="noreferrer"
          className="text-sm font-semibold text-[color:var(--brand)]"
        >
          Open {titleize(displayKind)}
        </a>
      </div>
    );
  }

  function setEditQuestionFile(questionIndex, file) {
    setQuizQuestionFiles((current) => ({
      ...current,
      [questionIndex]: file,
    }));
  }

  function setEditOptionFile(questionIndex, optionIndex, file) {
    setQuizOptionFiles((current) => ({
      ...current,
      [`${questionIndex}-${optionIndex}`]: file,
    }));
  }

  function updateField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  function updateRequirement(index, name, value) {
    setForm((current) => ({
      ...current,
      requirements: current.requirements.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [name]: value } : item
      ),
    }));
  }

  function updateRequirementUploadType(index, uploadType, checked) {
    setForm((current) => ({
      ...current,
      requirements: current.requirements.map((item, itemIndex) => {
        if (itemIndex !== index) return item;
        const nextTypes = checked
          ? [...item.uploadTypes, uploadType]
          : item.uploadTypes.filter((value) => value !== uploadType);
        return { ...item, uploadTypes: nextTypes };
      }),
    }));
  }

  function addRequirement() {
    setForm((current) => ({
      ...current,
      requirements: [...current.requirements, createRequirement()],
    }));
  }

  function removeRequirement(index) {
    setForm((current) => ({
      ...current,
      requirements:
        current.requirements.length === 1
          ? [createRequirement()]
          : current.requirements.filter((_, itemIndex) => itemIndex !== index),
    }));
  }

  function updateResource(index, name, value) {
    setForm((current) => ({
      ...current,
      resources: current.resources.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [name]: value } : item
      ),
    }));
  }

  function addResource(kind) {
    setForm((current) => ({
      ...current,
      resources: [...current.resources, createResource(kind)],
    }));
  }

  function removeResource(index) {
    setForm((current) => ({
      ...current,
      resources: current.resources.filter((_, itemIndex) => itemIndex !== index),
    }));
  }

  function updateQuestion(index, name, value) {
    setForm((current) => ({
      ...current,
      quiz: {
        questions: current.quiz.questions.map((question, questionIndex) =>
          questionIndex === index ? { ...question, [name]: value } : question
        ),
      },
    }));
  }

  function updateOption(questionIndex, optionIndex, value) {
    setForm((current) => ({
      ...current,
      quiz: {
        questions: current.quiz.questions.map((question, index) =>
          index === questionIndex
            ? {
                ...question,
                options: question.options.map((option, currentOptionIndex) =>
                  currentOptionIndex === optionIndex ? { ...option, text: value } : option
                ),
              }
            : question
        ),
      },
    }));
  }

  function toggleCorrectAnswer(questionIndex, optionIndex, checked) {
    setForm((current) => ({
      ...current,
      quiz: {
        questions: current.quiz.questions.map((question, index) => {
          if (index !== questionIndex) return question;
          const correctIndexes = checked
            ? [...question.correctIndexes, optionIndex]
            : question.correctIndexes.filter((value) => value !== optionIndex);

          return {
            ...question,
            correctIndexes: [...new Set(correctIndexes)].sort((a, b) => a - b),
          };
        }),
      },
    }));
  }

  function addQuestion() {
    setForm((current) => ({
      ...current,
      quiz: {
        questions:
          current.quiz.questions.length >= 5
            ? current.quiz.questions
            : [...current.quiz.questions, createQuizQuestion()],
      },
    }));
  }

  function removeQuestion(index) {
    setForm((current) => ({
      ...current,
      quiz: {
        questions:
          current.quiz.questions.length <= 3
            ? current.quiz.questions
            : current.quiz.questions.filter((_, questionIndex) => questionIndex !== index),
      },
    }));
  }

  function appendPendingResourceFiles(files) {
    setPendingResourceFiles((current) => [...current, ...Array.from(files || [])]);
  }

  function removePendingResourceFile(index) {
    setPendingResourceFiles((current) => current.filter((_, fileIndex) => fileIndex !== index));
  }

  function appendPendingQuestionMedia(questionIndex, files) {
    if (!files?.length) return;
    setPendingQuizQuestionFiles((current) => ({
      ...current,
      [questionIndex]: [...(current[questionIndex] || []), ...Array.from(files)],
    }));
  }

  function removePendingQuestionMedia(questionIndex, fileIndex) {
    setPendingQuizQuestionFiles((current) => {
      const nextFiles = (current[questionIndex] || []).filter((_, index) => index !== fileIndex);
      if (nextFiles.length === 0) {
        const { [questionIndex]: _, ...rest } = current;
        return rest;
      }
      return { ...current, [questionIndex]: nextFiles };
    });
  }

  function appendPendingOptionMedia(questionIndex, optionIndex, files) {
    if (!files?.length) return;
    const key = `${questionIndex}-${optionIndex}`;
    setPendingQuizOptionFiles((current) => ({
      ...current,
      [key]: [...(current[key] || []), ...Array.from(files)],
    }));
  }

  function removePendingOptionMedia(questionIndex, optionIndex, fileIndex) {
    const key = `${questionIndex}-${optionIndex}`;
    setPendingQuizOptionFiles((current) => {
      const nextFiles = (current[key] || []).filter((_, index) => index !== fileIndex);
      if (nextFiles.length === 0) {
        const { [key]: _, ...rest } = current;
        return rest;
      }
      return { ...current, [key]: nextFiles };
    });
  }

  return (
    <form className="space-y-6" onSubmit={onSubmit}>
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="section-title text-2xl font-bold text-slate-900">
              {mode === "edit" ? "Edit activity" : "Create activity"}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Build a reusable activity library item with clear requirements, resources, and quiz setup.
            </p>
          </div>
          <Badge tone="orange">{titleize(form.type)}</Badge>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <Field label="Title">
            <Input value={form.title} onChange={(event) => updateField("title", event.target.value)} required />
          </Field>
          <Field label="Type">
            <Select
              value={form.type}
              onChange={(event) => updateField("type", event.target.value)}
            >
              {ACTIVITY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {titleize(type)}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="mt-4 space-y-4">
          <Field label="Description">
            <Textarea
              rows={4}
              value={form.description}
              onChange={(event) => updateField("description", event.target.value)}
              required
            />
          </Field>
          <Field label="Steps" hint="Keep instructions clear for either a teacher or a parent to follow.">
            <Textarea
              rows={5}
              value={form.steps}
              onChange={(event) => updateField("steps", event.target.value)}
              required
            />
          </Field>
        </div>
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="section-title text-xl font-bold text-slate-900">Requirements</h3>
            <p className="mt-2 text-sm text-slate-600">
              Define what must be done, and whether the requirement needs file submissions.
            </p>
          </div>
          <Button variant="secondary" onClick={addRequirement}>
            Add requirement
          </Button>
        </div>

        <div className="mt-5 space-y-4">
          {form.requirements.map((requirement, index) => (
            <div key={`requirement-${index}`} className="rounded-[24px] bg-white/75 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-bold uppercase tracking-[0.18em] text-slate-500">
                  Requirement {index + 1}
                </p>
                <Button variant="ghost" onClick={() => removeRequirement(index)}>
                  Remove
                </Button>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <Field label="Label">
                  <Input
                    value={requirement.label}
                    onChange={(event) => updateRequirement(index, "label", event.target.value)}
                    placeholder="Example: Upload reading recording"
                  />
                </Field>
                <Field label="Upload hint">
                  <Input
                    value={requirement.uploadHint}
                    onChange={(event) => updateRequirement(index, "uploadHint", event.target.value)}
                    disabled={!requirement.needsUpload}
                    placeholder="Example: MP3 under 5 minutes"
                  />
                </Field>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <Toggle
                  checked={requirement.mustDo}
                  onChange={(value) => updateRequirement(index, "mustDo", value)}
                  label="Must do"
                  hint="Keep this enabled for required work."
                />
                <Toggle
                  checked={requirement.needsUpload}
                  onChange={(value) => {
                    updateRequirement(index, "needsUpload", value);
                    if (!value) {
                      updateRequirement(index, "uploadTypes", []);
                      updateRequirement(index, "uploadHint", "");
                    }
                  }}
                  label="Needs upload"
                  hint="Turn this on when completion requires a file submission."
                />
              </div>

              {requirement.needsUpload ? (
                <div className="mt-4">
                  <p className="mb-3 text-sm font-semibold text-slate-800">Allowed upload types</p>
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {UPLOAD_TYPES.map((uploadType) => (
                      <Toggle
                        key={uploadType}
                        checked={requirement.uploadTypes.includes(uploadType)}
                        onChange={(checked) => updateRequirementUploadType(index, uploadType, checked)}
                        label={titleize(uploadType)}
                      />
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="section-title text-xl font-bold text-slate-900">Resources</h3>
            <p className="mt-2 text-sm text-slate-600">
              Add links now. File resources are uploaded after the activity is saved.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {RESOURCE_KINDS.filter((kind) => kind !== "FILE").map((kind) => (
              <Button key={kind} variant="secondary" onClick={() => addResource(kind)}>
                Add {titleize(kind)}
              </Button>
            ))}
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {form.resources.length === 0 ? (
            <div className="rounded-[24px] border border-dashed border-[color:var(--line)] bg-white/40 p-5 text-sm text-slate-500">
              No link resources added yet.
            </div>
          ) : (
            form.resources.map((resource, index) => (
              <div key={`resource-${index}`} className="rounded-[24px] bg-white/75 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Badge tone={resource.kind === "YOUTUBE" ? "orange" : "blue"}>{titleize(resource.kind)}</Badge>
                  <Button variant="ghost" onClick={() => removeResource(index)}>
                    Remove
                  </Button>
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <Field label={`${titleize(resource.kind)} URL`}>
                    <Input
                      value={resource.url}
                      onChange={(event) => updateResource(index, "url", event.target.value)}
                      placeholder={
                        resource.kind === "YOUTUBE"
                          ? "https://www.youtube.com/watch?v=..."
                          : "https://example.com/resource"
                      }
                    />
                  </Field>

                  <Field label="Thumbnail URL" hint={resource.kind === "YOUTUBE" ? "Optional. Backend can auto-generate this." : "Optional preview image."}>
                    <Input
                      value={resource.thumbnail}
                      onChange={(event) => updateResource(index, "thumbnail", event.target.value)}
                      placeholder="https://..."
                    />
                  </Field>
                </div>
              </div>
            ))
          )}
        </div>

        {isCreateMode ? (
          <div className="mt-5 rounded-[24px] border border-[color:var(--line)] bg-white/65 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-lg font-bold text-slate-900">File resources</h4>
                <p className="mt-1 text-sm text-slate-600">
                  Choose files now. They will upload automatically after the activity is created.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center justify-center rounded-full border border-[color:var(--line-strong)] bg-white px-5 py-3 text-sm font-semibold text-slate-900 shadow-[0_8px_20px_rgba(102,95,76,0.08)]">
                Select files
                <input
                  type="file"
                  multiple
                  onChange={(event) => appendPendingResourceFiles(event.target.files)}
                  className="hidden"
                />
              </label>
            </div>

            {pendingResourceFiles.length > 0 ? (
              <div className="mt-4 space-y-3">
                {pendingResourceFiles.map((file, index) => (
                  <div key={`${file.name}-${index}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[color:var(--line)] bg-white/80 px-4 py-3">
                    <p className="text-sm text-slate-700">{file.name}</p>
                    <Button variant="ghost" onClick={() => removePendingResourceFile(index)}>
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">No file resources selected yet.</p>
            )}
          </div>
        ) : null}
      </Card>

      {isQuiz ? (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="section-title text-xl font-bold text-slate-900">Quiz builder</h3>
              <p className="mt-2 text-sm text-slate-600">
                Add 3 to 5 questions. Each question needs exactly 4 options, and at least one correct answer.
              </p>
            </div>
            <Button
              variant="secondary"
              onClick={addQuestion}
              disabled={form.quiz.questions.length >= 5}
            >
              Add question
            </Button>
          </div>

          <div className="mt-5 space-y-4">
            {form.quiz.questions.map((question, index) => (
              <div key={`question-${index}`} className="rounded-[24px] bg-white/75 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-lg font-bold text-slate-900">Question {index + 1}</p>
                  <Button
                    variant="ghost"
                    onClick={() => removeQuestion(index)}
                    disabled={form.quiz.questions.length <= 3}
                  >
                    Remove
                  </Button>
                </div>

                <div className="mt-4 space-y-4">
                  <Field label="Prompt">
                    <Textarea
                      rows={3}
                      value={question.q}
                      onChange={(event) => updateQuestion(index, "q", event.target.value)}
                    />
                  </Field>

                  {isEditMode ? (
                    <div className="rounded-2xl border border-[color:var(--line)] bg-white/55 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-slate-800">Question media</p>
                          <p className="mt-1 text-xs text-slate-500">
                            Upload or remove question media right here in the quiz builder.
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <input
                            type="file"
                            accept=".jpg,.jpeg,.png,.avif,.pdf,.mp3,.mp4,.zip,image/jpeg,image/png,image/avif,audio/mpeg,video/mp4,application/pdf,application/zip"
                            onChange={(event) => setEditQuestionFile(index, event.target.files?.[0] || null)}
                            className="block text-sm text-slate-600"
                          />
                          <Button
                            variant="secondary"
                            onClick={() => onUploadQuizQuestionMedia?.(index)}
                            disabled={!onUploadQuizQuestionMedia || quizMediaWorking === `quiz-question-${index}`}
                          >
                            {quizMediaWorking === `quiz-question-${index}` ? "Uploading..." : "Upload media"}
                          </Button>
                        </div>
                      </div>
                      {(activity?.quiz?.questions?.[index]?.media?.length || 0) > 0 ? (
                        <div className="mt-4 grid gap-3">
                          {activity.quiz.questions[index].media.map((media, mediaIndex) => (
                            <div key={`existing-question-media-${index}-${mediaIndex}`} className="space-y-3">
                              <QuizMediaPreview media={media} />
                              <Button
                                variant="danger"
                                onClick={() => onDeleteQuizMedia?.(index, mediaIndex)}
                                disabled={!onDeleteQuizMedia || quizMediaWorking === `delete-quiz-question-${index}-${mediaIndex}`}
                              >
                                Delete media
                              </Button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-4 text-sm text-slate-500">No question media attached yet.</p>
                      )}
                    </div>
                  ) : null}

                  {isCreateMode ? (
                    <div className="rounded-2xl border border-[color:var(--line)] bg-white/55 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-slate-800">Question media</p>
                          <p className="mt-1 text-xs text-slate-500">
                            Choose image, audio, video, or file for this question. Upload happens after create.
                          </p>
                        </div>
                        <label className="inline-flex cursor-pointer items-center justify-center rounded-full border border-[color:var(--line-strong)] bg-white px-5 py-3 text-sm font-semibold text-slate-900 shadow-[0_8px_20px_rgba(102,95,76,0.08)]">
                          Select files
                          <input
                            type="file"
                            multiple
                            accept=".jpg,.jpeg,.png,.avif,.pdf,.mp3,.mp4,.zip,image/jpeg,image/png,image/avif,audio/mpeg,video/mp4,application/pdf,application/zip"
                            onChange={(event) => appendPendingQuestionMedia(index, event.target.files)}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {(pendingQuizQuestionFiles[index] || []).length > 0 ? (
                        <div className="mt-4 space-y-3">
                          {(pendingQuizQuestionFiles[index] || []).map((file, fileIndex) => (
                            <div key={`${file.name}-${fileIndex}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[color:var(--line)] bg-white/80 px-4 py-3">
                              <p className="text-sm text-slate-700">{file.name}</p>
                              <Button variant="ghost" onClick={() => removePendingQuestionMedia(index, fileIndex)}>
                                Remove
                              </Button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-4 text-sm text-slate-500">No question media selected.</p>
                      )}
                    </div>
                  ) : null}

                  <div className="grid gap-4 md:grid-cols-2">
                    {question.options.map((option, optionIndex) => (
                      <div key={`option-${optionIndex}`} className="rounded-2xl border border-[color:var(--line)] bg-white/70 p-4">
                        <Field label={`Option ${optionIndex + 1}`}>
                          <Input
                            value={option.text}
                            onChange={(event) => updateOption(index, optionIndex, event.target.value)}
                          />
                        </Field>
                        {isEditMode ? (
                          <div className="rounded-2xl border border-[color:var(--line)] bg-white/55 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div>
                                <p className="text-sm font-semibold text-slate-800">
                                  Option {optionIndex + 1} media
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                  Upload or remove option media here in the same builder.
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-3">
                                <input
                                  type="file"
                                  accept=".jpg,.jpeg,.png,.avif,.pdf,.mp3,.mp4,.zip,image/jpeg,image/png,image/avif,audio/mpeg,video/mp4,application/pdf,application/zip"
                                  onChange={(event) => setEditOptionFile(index, optionIndex, event.target.files?.[0] || null)}
                                  className="block text-sm text-slate-600"
                                />
                                <Button
                                  variant="secondary"
                                  onClick={() => onUploadQuizOptionMedia?.(index, optionIndex)}
                                  disabled={
                                    !onUploadQuizOptionMedia ||
                                    quizMediaWorking === `quiz-option-${index}-${optionIndex}`
                                  }
                                >
                                  {quizMediaWorking === `quiz-option-${index}-${optionIndex}`
                                    ? "Uploading..."
                                    : "Upload media"}
                                </Button>
                              </div>
                            </div>
                            {(activity?.quiz?.questions?.[index]?.options?.[optionIndex]?.media?.length || 0) > 0 ? (
                              <div className="mt-4 grid gap-3">
                                {activity.quiz.questions[index].options[optionIndex].media.map((media, mediaIndex) => (
                                  <div
                                    key={`existing-option-media-${index}-${optionIndex}-${mediaIndex}`}
                                    className="space-y-3"
                                  >
                                    <QuizMediaPreview media={media} />
                                    <Button
                                      variant="danger"
                                      onClick={() => onDeleteQuizMedia?.(index, mediaIndex, optionIndex)}
                                      disabled={
                                        !onDeleteQuizMedia ||
                                        quizMediaWorking ===
                                          `delete-quiz-option-${index}-${optionIndex}-${mediaIndex}`
                                      }
                                    >
                                      Delete media
                                    </Button>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="mt-4 text-sm text-slate-500">No option media attached yet.</p>
                            )}
                          </div>
                        ) : null}
                        {isCreateMode ? (
                          <div className="mt-4 rounded-2xl border border-[color:var(--line)] bg-white/55 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div>
                                <p className="text-sm font-semibold text-slate-800">
                                  Option {optionIndex + 1} media
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                  Choose files now. They upload automatically after activity creation.
                                </p>
                              </div>
                              <label className="inline-flex cursor-pointer items-center justify-center rounded-full border border-[color:var(--line-strong)] bg-white px-5 py-3 text-sm font-semibold text-slate-900 shadow-[0_8px_20px_rgba(102,95,76,0.08)]">
                                Select files
                                <input
                                  type="file"
                                  multiple
                                  accept=".jpg,.jpeg,.png,.avif,.pdf,.mp3,.mp4,.zip,image/jpeg,image/png,image/avif,audio/mpeg,video/mp4,application/pdf,application/zip"
                                  onChange={(event) => appendPendingOptionMedia(index, optionIndex, event.target.files)}
                                  className="hidden"
                                />
                              </label>
                            </div>

                            {(pendingQuizOptionFiles[`${index}-${optionIndex}`] || []).length > 0 ? (
                              <div className="mt-4 space-y-3">
                                {(pendingQuizOptionFiles[`${index}-${optionIndex}`] || []).map((file, fileIndex) => (
                                  <div key={`${file.name}-${fileIndex}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[color:var(--line)] bg-white/80 px-4 py-3">
                                    <p className="text-sm text-slate-700">{file.name}</p>
                                    <Button
                                      variant="ghost"
                                      onClick={() => removePendingOptionMedia(index, optionIndex, fileIndex)}
                                    >
                                      Remove
                                    </Button>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="mt-4 text-sm text-slate-500">No option media selected.</p>
                            )}
                          </div>
                        ) : null}
                        <div className="mt-3">
                          <Toggle
                            checked={question.correctIndexes.includes(optionIndex)}
                            onChange={(checked) => toggleCorrectAnswer(index, optionIndex, checked)}
                            label="Correct answer"
                            hint="Students will see the option text, not the index."
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {mode === "create" ? (
        <Notice>
          Selected file resources and quiz media will upload automatically after the activity is created.
        </Notice>
      ) : null}

      {mode === "edit" && isQuiz ? (
        <Notice>
          Quiz media is now managed directly inside this edit-mode quiz builder.
        </Notice>
      ) : null}

      {notice ? <Notice tone="success">{notice}</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
