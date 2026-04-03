import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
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
import { formatDate, safeMessage } from "../../lib/utils.js";
import {
  deleteActivityPermanent,
  deleteActivityResource,
  deactivateActivity,
  fetchActivity,
  getActivityTypeTone,
  replaceActivityResourceFile,
  summarizeResource,
  titleize,
  updateActivity,
  updateActivityResource,
  uploadActivityResourceFile,
} from "./activityShared.js";

const initialResourceEditor = {
  kind: "YOUTUBE",
  url: "",
  thumbnail: "",
};

function QuizMediaBlock({ media }) {
  if (!media?.url) return null;

  if (media.kind === "IMAGE") {
    return (
      <div className="overflow-hidden rounded-2xl border border-[color:var(--line)] bg-white/70">
        <img src={media.url} alt="" className="h-40 w-full object-cover" />
      </div>
    );
  }

  if (media.kind === "AUDIO") {
    return (
      <div className="rounded-2xl border border-[color:var(--line)] bg-white/70 p-3">
        <audio controls src={media.url} className="w-full" />
      </div>
    );
  }

  if (media.kind === "VIDEO") {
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

export default function ActivityDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState("");
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [error, setError] = useState("");
  const [resourceEditor, setResourceEditor] = useState(initialResourceEditor);
  const [editingResourceId, setEditingResourceId] = useState("");
  const [fileUpload, setFileUpload] = useState(null);
  const [replaceFiles, setReplaceFiles] = useState({});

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

  const isOwner = String(activity?.createdByTeacherId) === String(user?._id);
  const canManage = user?.role === "TEACHER" && isOwner;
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

  async function handleDeactivate() {
    if (!window.confirm("Deactivate this activity?")) return;
    setWorking("deactivate");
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
    if (!window.confirm("Permanently delete this activity and all uploaded resources?")) return;
    setWorking("delete");
    try {
      await deleteActivityPermanent(id);
      navigate("/activities", { replace: true });
    } catch (err) {
      setError(safeMessage(err));
      setWorking("");
    }
  }

  if (loading) return <LoadingBlock text="Loading activity details..." />;
  if (!activity) return <EmptyState title="Activity not found" text={error || "This activity is unavailable."} />;

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow={user?.role === "ADMIN" ? "Admin" : "Teacher"}
        title={activity.title}
        subtitle="Review the full activity setup, then manage its resources and assignment readiness from one place."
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
                <Badge tone={getActivityTypeTone(activity.type)}>{titleize(activity.type)}</Badge>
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
              <h2 className="section-title text-2xl font-bold text-slate-900">Quiz preview</h2>
              <div className="mt-5 space-y-4">
                {activity.quiz?.questions?.map((question, questionIndex) => (
                  <div key={`quiz-${questionIndex}`} className="rounded-[24px] bg-white/75 p-5">
                    <p className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">
                      Question {questionIndex + 1}
                    </p>
                    <p className="mt-3 text-base font-bold text-slate-900">{question.q}</p>
                    {question.media?.length ? (
                      <div className="mt-4 grid gap-3">
                        {question.media.map((media, mediaIndex) => (
                          <QuizMediaBlock key={`question-media-${questionIndex}-${mediaIndex}`} media={media} />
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
                                <QuizMediaBlock
                                  key={`option-media-${questionIndex}-${optionIndex}-${mediaIndex}`}
                                  media={media}
                                />
                              ))}
                            </div>
                          ) : null}
                        </div>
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

            {canManage ? (
              <div className="mt-5 flex flex-wrap gap-3">
                {activity.isActive ? (
                  <Button variant="ghost" onClick={handleDeactivate} disabled={working === "deactivate"}>
                    {working === "deactivate" ? "Working..." : "Deactivate"}
                  </Button>
                ) : null}
                <Button variant="danger" onClick={handleDelete} disabled={working === "delete"}>
                  {working === "delete" ? "Deleting..." : "Delete permanently"}
                </Button>
              </div>
            ) : null}
          </Card>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="section-title text-2xl font-bold text-slate-900">Resources</h2>
                <p className="mt-2 text-sm text-slate-600">
                  Manage learning links and file resources from the backend-supported flows.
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
                      {canManage ? (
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
                      ) : null}
                    </div>

                    {resource.thumbnail ? (
                      <div className="mt-4 overflow-hidden rounded-2xl border border-[color:var(--line)] bg-white/70">
                        <img src={resource.thumbnail} alt="" className="h-40 w-full object-cover" />
                      </div>
                    ) : null}

                    {canManage && resource.kind === "FILE" ? (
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

          {canManage ? (
            <>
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
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
