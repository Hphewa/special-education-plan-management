import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, PageIntro } from "../../components/ui.jsx";
import { safeMessage } from "../../lib/utils.js";
import ActivityForm from "./ActivityForm.jsx";
import {
  buildActivityPayload,
  createActivity,
  createActivityForm,
  uploadActivityQuizMedia,
  uploadActivityResourceFile,
  validateActivityForm,
} from "./activityShared.js";

export default function ActivityCreatePage() {
  const navigate = useNavigate();
  const [form, setForm] = useState(createActivityForm());
  const [pendingResourceFiles, setPendingResourceFiles] = useState([]);
  const [pendingQuizQuestionFiles, setPendingQuizQuestionFiles] = useState({});
  const [pendingQuizOptionFiles, setPendingQuizOptionFiles] = useState({});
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
      const uploadQueue = [];

      pendingResourceFiles.forEach((file) => {
        uploadQueue.push(async () => uploadActivityResourceFile(created._id, file));
      });

      Object.entries(pendingQuizQuestionFiles).forEach(([questionIndex, files]) => {
        files.forEach((file) => {
          uploadQueue.push(async () =>
            uploadActivityQuizMedia(created._id, file, {
              questionIndex: Number(questionIndex),
            })
          );
        });
      });

      Object.entries(pendingQuizOptionFiles).forEach(([key, files]) => {
        const [questionIndex, optionIndex] = key.split("-").map(Number);
        files.forEach((file) => {
          uploadQueue.push(async () =>
            uploadActivityQuizMedia(created._id, file, {
              questionIndex,
              optionIndex,
            })
          );
        });
      });

      let notice = "Activity created. You can now review it in detail.";
      if (uploadQueue.length > 0) {
        let failedCount = 0;

        for (const upload of uploadQueue) {
          try {
            await upload();
          } catch {
            failedCount += 1;
          }
        }

        if (failedCount > 0) {
          notice =
            failedCount === uploadQueue.length
              ? "Activity created, but selected files could not be uploaded."
              : "Activity created. Some selected files were uploaded, but a few failed.";
        } else {
          notice = "Activity created and selected files uploaded.";
        }
      }

      navigate(`/activities/${created._id}`, {
        replace: true,
        state: { notice },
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
        pendingResourceFiles={pendingResourceFiles}
        setPendingResourceFiles={setPendingResourceFiles}
        pendingQuizQuestionFiles={pendingQuizQuestionFiles}
        setPendingQuizQuestionFiles={setPendingQuizQuestionFiles}
        pendingQuizOptionFiles={pendingQuizOptionFiles}
        setPendingQuizOptionFiles={setPendingQuizOptionFiles}
        onSubmit={handleSubmit}
        submitting={submitting}
        submitLabel="Create activity"
        error={error}
      />
    </div>
  );
}
