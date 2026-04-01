import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, PageIntro } from "../../components/ui.jsx";
import { safeMessage } from "../../lib/utils.js";
import ActivityForm from "./ActivityForm.jsx";
import {
  buildActivityPayload,
  createActivity,
  createActivityForm,
  validateActivityForm,
} from "./activityShared.js";

export default function ActivityCreatePage() {
  const navigate = useNavigate();
  const [form, setForm] = useState(createActivityForm());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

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
      const created = await createActivity(buildActivityPayload(form));
      navigate(`/activities/${created._id}`, {
        replace: true,
        state: { notice: "Activity created. You can now upload file resources if needed." },
      });
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Teacher"
        title="Create activity"
        subtitle="Build a polished library item that can be assigned across IEP goals without recreating the same instructions."
        actions={
          <Link to="/activities">
            <Button variant="secondary">Back to library</Button>
          </Link>
        }
      />
      <ActivityForm
        form={form}
        setForm={setForm}
        onSubmit={handleSubmit}
        submitting={submitting}
        submitLabel="Create activity"
        error={error}
      />
    </div>
  );
}
