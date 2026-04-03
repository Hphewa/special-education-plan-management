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
  QUIZ_MEDIA_KINDS,
  createQuizMedia,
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

function QuizMediaPreview({ media }) {
  if (!media?.url) return null;

  if (media.kind === "IMAGE") {
    return (
      <div className="mt-3 overflow-hidden rounded-2xl border border-[color:var(--line)] bg-white/70">
        <img src={media.url} alt="" className="h-32 w-full object-cover" />
      </div>
    );
  }

  if (media.kind === "AUDIO") {
    return (
      <div className="mt-3 rounded-2xl border border-[color:var(--line)] bg-white/70 p-3">
        <audio controls src={media.url} className="w-full" />
      </div>
    );
  }

  if (media.kind === "VIDEO" || media.kind === "FILE") {
    return (
      <div className="mt-3 rounded-2xl border border-[color:var(--line)] bg-white/70 p-3">
        {media.kind === "VIDEO" ? <video controls src={media.url} className="max-h-40 w-full rounded-xl" /> : null}
        <a
          href={media.url}
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-block text-sm font-semibold text-[color:var(--brand)]"
        >
          Open {titleize(media.kind)}
        </a>
      </div>
    );
  }

  return (
    <div className="mt-3 rounded-2xl border border-[color:var(--line)] bg-white/70 p-3">
      <a
        href={media.url}
        target="_blank"
        rel="noreferrer"
        className="text-sm font-semibold text-[color:var(--brand)]"
      >
        Open {titleize(media.kind)}
      </a>
      {media.thumbnail ? (
        <div className="mt-3 overflow-hidden rounded-xl border border-[color:var(--line)] bg-white">
          <img src={media.thumbnail} alt="" className="h-28 w-full object-cover" />
        </div>
      ) : null}
    </div>
  );
}

function QuizMediaEditor({ mediaList, onChange, label }) {
  function updateMedia(index, name, value) {
    onChange(
      mediaList.map((item, itemIndex) => (itemIndex === index ? { ...item, [name]: value } : item))
    );
  }

  function addMedia() {
    onChange([...(mediaList || []), createQuizMedia()]);
  }

  function removeMedia(index) {
    onChange(mediaList.filter((_, itemIndex) => itemIndex !== index));
  }

  return (
    <div className="rounded-2xl border border-[color:var(--line)] bg-white/55 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-800">{label}</p>
          <p className="mt-1 text-xs text-slate-500">Optional image, audio, video, or link media.</p>
        </div>
        <Button variant="secondary" onClick={addMedia}>
          Add media
        </Button>
      </div>

      {mediaList.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">No media added.</p>
      ) : (
        <div className="mt-4 space-y-4">
          {mediaList.map((media, index) => (
            <div key={`${label}-${index}`} className="rounded-2xl border border-[color:var(--line)] bg-white/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-bold text-slate-900">Media {index + 1}</p>
                <Button variant="ghost" onClick={() => removeMedia(index)}>
                  Remove
                </Button>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <Field label="Kind">
                  <Select value={media.kind} onChange={(event) => updateMedia(index, "kind", event.target.value)}>
                    {QUIZ_MEDIA_KINDS.map((kind) => (
                      <option key={kind} value={kind}>
                        {titleize(kind)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="URL">
                  <Input
                    value={media.url}
                    onChange={(event) => updateMedia(index, "url", event.target.value)}
                    placeholder="https://..."
                  />
                </Field>
                <Field label="Thumbnail URL" hint="Optional for Link, YouTube, or File preview.">
                  <Input
                    value={media.thumbnail}
                    onChange={(event) => updateMedia(index, "thumbnail", event.target.value)}
                    placeholder="https://..."
                  />
                </Field>
              </div>

              <QuizMediaPreview media={media} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ActivityForm({
  form,
  setForm,
  onSubmit,
  submitting,
  submitLabel,
  error,
  notice,
  mode = "create",
}) {
  const isQuiz = form.type === "QUIZ";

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

  function updateQuestionMedia(questionIndex, nextMedia) {
    setForm((current) => ({
      ...current,
      quiz: {
        questions: current.quiz.questions.map((question, index) =>
          index === questionIndex ? { ...question, media: nextMedia } : question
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

  function updateOptionMedia(questionIndex, optionIndex, nextMedia) {
    setForm((current) => ({
      ...current,
      quiz: {
        questions: current.quiz.questions.map((question, index) =>
          index === questionIndex
            ? {
                ...question,
                options: question.options.map((option, currentOptionIndex) =>
                  currentOptionIndex === optionIndex ? { ...option, media: nextMedia } : option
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

                  <QuizMediaEditor
                    label="Question media"
                    mediaList={question.media || []}
                    onChange={(nextMedia) => updateQuestionMedia(index, nextMedia)}
                  />

                  <div className="grid gap-4 md:grid-cols-2">
                    {question.options.map((option, optionIndex) => (
                      <div key={`option-${optionIndex}`} className="rounded-2xl border border-[color:var(--line)] bg-white/70 p-4">
                        <Field label={`Option ${optionIndex + 1}`}>
                          <Input
                            value={option.text}
                            onChange={(event) => updateOption(index, optionIndex, event.target.value)}
                          />
                        </Field>
                        <div className="mt-4">
                          <QuizMediaEditor
                            label={`Option ${optionIndex + 1} media`}
                            mediaList={option.media || []}
                            onChange={(nextMedia) => updateOptionMedia(index, optionIndex, nextMedia)}
                          />
                        </div>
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
          File resources can be uploaded right after the activity is created from the detail page.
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
