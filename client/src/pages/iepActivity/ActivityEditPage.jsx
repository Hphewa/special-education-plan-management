import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../context/useAuth.jsx";
import { Button, LoadingBlock, Notice, PageIntro } from "../../components/ui.jsx";
import { safeMessage } from "../../lib/utils.js";
import ActivityForm from "./ActivityForm.jsx";
import {
  buildActivityPayload,
  fetchActivity,
  formFromActivity,
  updateActivity,
  validateActivityForm,
} from "./activityShared.js";

export default function ActivityEditPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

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

  async function handleSubmit(event) {
    event.preventDefault();
    const validationError = validateActivityForm(form);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const payload = buildActivityPayload(form);
      payload.resources = [
        ...payload.resources,
        ...(activity?.resources?.filter((item) => item.kind === "FILE") || []),
      ];
      await updateActivity(id, payload);
      navigate(`/activities/${id}`, {
        replace: true,
        state: { notice: "Activity updated." },
      });
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingBlock text="Loading activity..." />;

  const isOwner = String(activity?.createdByTeacherId) === String(user?._id);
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
        subtitle="Update the core activity content here. File resources remain managed from the detail page."
        actions={
          <div className="flex flex-wrap gap-3">
            <Link to="/activities">
              <Button variant="secondary">Back to library</Button>
            </Link>
            <Link to={`/activities/${id}`}>
              <Button variant="ghost">View details</Button>
            </Link>
          </div>
        }
      />
      <ActivityForm
        form={form}
        setForm={setForm}
        onSubmit={handleSubmit}
        submitting={submitting}
        submitLabel="Save changes"
        error={error}
        mode="edit"
      />
    </div>
  );
}
