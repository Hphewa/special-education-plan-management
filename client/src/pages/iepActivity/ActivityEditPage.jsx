import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../context/useAuth.jsx";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  LoadingBlock,
  Notice,
  PageIntro,
} from "../../components/ui.jsx";
import { safeMessage } from "../../lib/utils.js";
import ActivityForm from "./ActivityForm.jsx";
import {
  buildActivityPayload,
  deleteActivityPermanent,
  deleteActivityQuizMedia,
  deleteActivityResource,
  deactivateActivity,
  fetchActivity,
  formFromActivity,
  replaceActivityResourceFile,
  summarizeResource,
  titleize,
  updateActivity,
  updateActivityResource,
  uploadActivityQuizMedia,
  uploadActivityResourceFile,
  validateActivityForm,
} from "./activityShared.js";

const initialResourceEditor = {
  kind: "YOUTUBE",
  url: "",
  thumbnail: "",
};

export default function ActivityEditPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [working, setWorking] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [resourceEditor, setResourceEditor] = useState(initialResourceEditor);
  const [editingResourceId, setEditingResourceId] = useState("");
  const [fileUpload, setFileUpload] = useState(null);
  const [replaceFiles, setReplaceFiles] = useState({});
  const [quizQuestionFiles, setQuizQuestionFiles] = useState({});
  const [quizOptionFiles, setQuizOptionFiles] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetchActivity(id);
      setActivity(response);
      setForm(formFromActivity(response));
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

  const uploadRequirements = useMemo(
    () => activity?.requirements?.filter((requirement) => requirement.needsUpload) || [],
    [activity]
  );

  function startEditResource(resource) {
    setEditingResourceId(resource._id);
    setResourceEditor({
      kind: resource.kind,
      url: resource.url || "",
      thumbnail: resource.thumbnail || "",
    });
  }

  function resetResourceEditor() {
    setEditingResourceId("");
    setResourceEditor(initialResourceEditor);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationError = validateActivityForm(form);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      const payload = buildActivityPayload(form);
      payload.resources = [
        ...payload.resources,
        ...(activity?.resources?.filter((item) => item.kind === "FILE") || []),
      ];
      payload.quiz = {
        questions: (payload.quiz?.questions || []).map((question, questionIndex) => ({
          ...question,
          media: activity?.quiz?.questions?.[questionIndex]?.media || [],
          options: question.options.map((option, optionIndex) => ({
            ...option,
            media: activity?.quiz?.questions?.[questionIndex]?.options?.[optionIndex]?.media || [],
          })),
        })),
      };
      await updateActivity(id, payload);
      setNotice("Activity text updated.");
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResourceSave(event) {
    event.preventDefault();
    setWorking("resource");
    setError("");
    setNotice("");
    try {
      if (editingResourceId) {
        await updateActivityResource(id, editingResourceId, {
          url: resourceEditor.url,
          thumbnail: resourceEditor.thumbnail,
        });
        setNotice("Resource updated.");
      } else {
        await updateActivity(id, {
          title: activity.title,
          description: activity.description,
          steps: activity.steps,
          type: activity.type,
          requirements: activity.requirements || [],
          resources: [
            ...(activity.resources || []),
            {
              kind: resourceEditor.kind,
              url: resourceEditor.url.trim(),
              thumbnail: resourceEditor.thumbnail.trim(),
            },
          ],
          quiz: activity.quiz || { questions: [] },
        });
        setNotice("Resource added.");
      }
      resetResourceEditor();
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorking("");
    }
  }

  async function handleUploadFile() {
    if (!fileUpload) {
      setError("Choose a file to upload.");
      return;
    }
    setWorking("upload-file");
    setError("");
    setNotice("");
    try {
      await uploadActivityResourceFile(id, fileUpload);
      setFileUpload(null);
      setNotice("File resource uploaded.");
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorking("");
    }
  }

  async function handleReplaceFile(resourceId) {
    const file = replaceFiles[resourceId];
    if (!file) {
      setError("Choose a replacement file first.");
      return;
    }
    setWorking(`replace-${resourceId}`);
    setError("");
    try {
      await replaceActivityResourceFile(id, resourceId, file);
      setReplaceFiles((current) => ({ ...current, [resourceId]: null }));
      setNotice("File resource replaced.");
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorking("");
    }
  }

  async function handleDeleteResource(resourceId) {
    if (!window.confirm("Delete this resource?")) return;
    setWorking(`delete-resource-${resourceId}`);
    setError("");
    try {
      await deleteActivityResource(id, resourceId);
      setNotice("Resource deleted.");
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorking("");
    }
  }

  async function handleUploadQuizQuestionMedia(questionIndex) {
    const file = quizQuestionFiles[questionIndex];
    if (!file) {
      setError("Choose a quiz media file first.");
      return;
    }

    setWorking(`quiz-question-${questionIndex}`);
    setError("");
    setNotice("");
    try {
      await uploadActivityQuizMedia(id, file, { questionIndex });
      setQuizQuestionFiles((current) => ({ ...current, [questionIndex]: null }));
      setNotice("Question media uploaded.");
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorking("");
    }
  }

  async function handleUploadQuizOptionMedia(questionIndex, optionIndex) {
    const key = `${questionIndex}-${optionIndex}`;
    const file = quizOptionFiles[key];
    if (!file) {
      setError("Choose an option media file first.");
      return;
    }

    setWorking(`quiz-option-${key}`);
    setError("");
    setNotice("");
    try {
      await uploadActivityQuizMedia(id, file, { questionIndex, optionIndex });
      setQuizOptionFiles((current) => ({ ...current, [key]: null }));
      setNotice("Option media uploaded.");
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorking("");
    }
  }

  async function handleDeleteQuizMedia(questionIndex, mediaIndex, optionIndex = null) {
    if (!window.confirm("Delete this quiz media item?")) return;

    const workingKey =
      optionIndex === null
        ? `delete-quiz-question-${questionIndex}-${mediaIndex}`
        : `delete-quiz-option-${questionIndex}-${optionIndex}-${mediaIndex}`;

    setWorking(workingKey);
    setError("");
    setNotice("");
    try {
      await deleteActivityQuizMedia(id, { questionIndex, optionIndex, mediaIndex });
      setNotice("Quiz media deleted.");
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorking("");
    }
  }

  async function handleDeactivate() {
    if (!window.confirm("Deactivate this activity?")) return;
    setWorking("deactivate");
    setError("");
    setNotice("");
    try {
      await deactivateActivity(id);
      setNotice("Activity deactivated.");
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorking("");
    }
  }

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
      navigate("/activities", { replace: true });
    } catch (err) {
      setError(safeMessage(err));
      setWorking("");
    }
  }

  if (loading) return <LoadingBlock text="Loading activity..." />;

  const isOwner = String(activity?.createdByTeacherId) === String(user?._id);
  const deleteBlockedByAssignments = activity?.hasLinkedAssignments === true;
  if (!isOwner) {
    return (
      <div className="space-y-6">
        <PageIntro
          eyebrow="Teacher"
          title="Edit activity"
          subtitle="Only the teacher who created this activity can edit it."
          actions={
            <Link to={`/activities/${id}`}>
              <Button variant="secondary">Open activity</Button>
            </Link>
          }
        />
        <Notice tone="error">You can only edit your own activities.</Notice>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Teacher"
        title={`Edit ${activity?.title || "activity"}`}
        subtitle="Update text, quiz media, link resources, and uploaded files from this one page."
        actions={
          <div className="flex flex-wrap gap-3">
            <Link to="/activities">
              <Button variant="secondary">Back to library</Button>
            </Link>
            <Link to={`/activities/${id}`}>
              <Button variant="ghost">View details</Button>
            </Link>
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
          </div>
        }
      />

      {notice ? <Notice tone="success">{notice}</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}

      <ActivityForm
        activity={activity}
        form={form}
        setForm={setForm}
        quizMediaWorking={working}
        onUploadQuizQuestionMedia={handleUploadQuizQuestionMedia}
        onUploadQuizOptionMedia={handleUploadQuizOptionMedia}
        onDeleteQuizMedia={handleDeleteQuizMedia}
        quizQuestionFiles={quizQuestionFiles}
        setQuizQuestionFiles={setQuizQuestionFiles}
        quizOptionFiles={quizOptionFiles}
        setQuizOptionFiles={setQuizOptionFiles}
        onSubmit={handleSubmit}
        submitting={submitting}
        submitLabel="Save changes"
        error=""
        mode="edit"
      />

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="section-title text-2xl font-bold text-slate-900">Manage resources</h2>
              <p className="mt-2 text-sm text-slate-600">
                Add, edit, replace, or delete resources here. This page is now the editing workspace.
              </p>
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
                    <div className="flex flex-wrap gap-2">
                      {resource.kind !== "FILE" ? (
                        <Button variant="ghost" onClick={() => startEditResource(resource)}>
                          Edit
                        </Button>
                      ) : null}
                      <Button
                        variant="danger"
                        onClick={() => handleDeleteResource(resource._id)}
                        disabled={working === `delete-resource-${resource._id}`}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>

                  {resource.thumbnail ? (
                    <div className="mt-4 overflow-hidden rounded-2xl border border-[color:var(--line)] bg-white/70">
                      <img src={resource.thumbnail} alt="" className="h-40 w-full object-cover" />
                    </div>
                  ) : null}

                  {resource.kind === "FILE" ? (
                    <div className="mt-4 rounded-2xl border border-[color:var(--line)] bg-white/70 p-4">
                      <p className="text-sm font-semibold text-slate-800">Replace uploaded file</p>
                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <input
                          type="file"
                          onChange={(event) =>
                            setReplaceFiles((current) => ({
                              ...current,
                              [resource._id]: event.target.files?.[0] || null,
                            }))
                          }
                          className="block text-sm text-slate-600"
                        />
                        <Button
                          variant="secondary"
                          onClick={() => handleReplaceFile(resource._id)}
                          disabled={working === `replace-${resource._id}`}
                        >
                          {working === `replace-${resource._id}` ? "Replacing..." : "Replace file"}
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </div>
              ))
            ) : (
              <EmptyState title="No resources yet" text="Add helpful links or files so this activity is ready to assign." />
            )}
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <h2 className="section-title text-xl font-bold text-slate-900">
              {editingResourceId ? "Edit link resource" : "Add link resource"}
            </h2>
            <form className="mt-5 space-y-4" onSubmit={handleResourceSave}>
              {!editingResourceId ? (
                <Field label="Kind">
                  <select
                    value={resourceEditor.kind}
                    onChange={(event) =>
                      setResourceEditor((current) => ({ ...current, kind: event.target.value }))
                    }
                    className="w-full rounded-2xl border border-[color:var(--line)] bg-white/80 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-[color:var(--focus)] focus:ring-4 focus:ring-[color:var(--focus-ring)]"
                  >
                    <option value="YOUTUBE">YouTube</option>
                    <option value="LINK">Link</option>
                  </select>
                </Field>
              ) : null}

              <Field label="URL">
                <Input
                  value={resourceEditor.url}
                  onChange={(event) =>
                    setResourceEditor((current) => ({ ...current, url: event.target.value }))
                  }
                  placeholder={
                    resourceEditor.kind === "YOUTUBE"
                      ? "https://www.youtube.com/watch?v=..."
                      : "https://example.com/article"
                  }
                />
              </Field>

              <Field
                label="Thumbnail"
                hint={resourceEditor.kind === "YOUTUBE" ? "Optional. Backend will auto-generate if omitted." : "Optional preview image."}
              >
                <Input
                  value={resourceEditor.thumbnail}
                  onChange={(event) =>
                    setResourceEditor((current) => ({ ...current, thumbnail: event.target.value }))
                  }
                  placeholder="https://..."
                />
              </Field>

              <div className="flex flex-wrap gap-3">
                <Button type="submit" disabled={working === "resource"}>
                  {working === "resource"
                    ? "Saving..."
                    : editingResourceId
                      ? "Update resource"
                      : "Add resource"}
                </Button>
                {editingResourceId ? (
                  <Button variant="ghost" onClick={resetResourceEditor}>
                    Cancel
                  </Button>
                ) : null}
              </div>
            </form>
          </Card>

          <Card>
            <h2 className="section-title text-xl font-bold text-slate-900">Upload file resource</h2>
            <p className="mt-2 text-sm text-slate-600">
              Supported by the backend upload flow and stored through Cloudinary.
            </p>
            <div className="mt-5 space-y-4">
              <input
                type="file"
                onChange={(event) => setFileUpload(event.target.files?.[0] || null)}
                className="block text-sm text-slate-600"
              />
              <Button onClick={handleUploadFile} disabled={working === "upload-file"}>
                {working === "upload-file" ? "Uploading..." : "Upload file"}
              </Button>
            </div>
          </Card>

          <Card>
            <h2 className="section-title text-xl font-bold text-slate-900">Activity status</h2>
            <div className="mt-4 space-y-3 text-sm text-slate-600">
              <div className="flex flex-wrap gap-2">
                <Badge tone="slate">{activity.resources?.length || 0} resources</Badge>
                <Badge tone={uploadRequirements.length > 0 ? "orange" : "green"}>
                  {uploadRequirements.length > 0 ? `${uploadRequirements.length} upload steps` : "No uploads required"}
                </Badge>
              </div>
              <p>
                Current status:{" "}
                <span className="font-semibold text-slate-900">
                  {activity.isActive ? "Active" : "Inactive"}
                </span>
              </p>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              {activity.isActive ? (
                <Button variant="ghost" onClick={handleDeactivate} disabled={working === "deactivate"}>
                  {working === "deactivate" ? "Working..." : "Deactivate"}
                </Button>
              ) : null}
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
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
