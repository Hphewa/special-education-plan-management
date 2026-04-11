import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../context/useAuth.jsx";
import { Button, LoadingBlock, Notice, PageIntro } from "../../components/ui.jsx";
import { safeMessage } from "../../lib/utils.js";
import MeetingForm from "./MeetingForm.jsx";
import {
  buildMeetingPayload,
  createMeetingFormFromMeeting,
  fetchMeeting,
  fetchMeetingStudents,
  fetchReviewOptions,
  getMeetingCreatorId,
  getMeetingTypeOptions,
  hasMeetingStarted,
  updateMeeting,
  validateMeetingForm,
} from "./meetingShared.js";

export default function MeetingEditPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user.role === "ADMIN";
  const [meeting, setMeeting] = useState(null);
  const [students, setStudents] = useState([]);
  const [reviewOptions, setReviewOptions] = useState({});
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const meetingTypeOptions = getMeetingTypeOptions(user.role);
  const selectedStudentId = form?.students?.[0] || "";

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [meetingItem, studentItems] = await Promise.all([fetchMeeting(id), fetchMeetingStudents(isAdmin)]);
      setMeeting(meetingItem);
      setStudents(studentItems);
      setForm(createMeetingFormFromMeeting(meetingItem, user.role));
      setError("");
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id, isAdmin, user.role]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (form?.meetingType !== "REVIEW" || !selectedStudentId) return;
    let active = true;
    setReviewLoading(true);
    fetchReviewOptions(selectedStudentId)
      .then((items) => {
        if (active) setReviewOptions((current) => ({ ...current, ...items }));
      })
      .catch((err) => {
        if (active) setError(safeMessage(err));
      })
      .finally(() => {
        if (active) setReviewLoading(false);
      });
    return () => {
      active = false;
    };
  }, [form?.meetingType, selectedStudentId]);

  async function handleSubmit(event) {
    event.preventDefault();
    const validationError = validateMeetingForm(form, user.role);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const updated = await updateMeeting(id, buildMeetingPayload(form, user.role, form.students));
      navigate("/meetings", {
        replace: true,
        state: {
          success:
            updated?.syncMessage ||
            "Meeting updated. Calendar and email updates will continue in the background.",
          openMeetingId: id,
        },
      });
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingBlock text="Loading meeting editor..." />;

  const isOwner = String(getMeetingCreatorId(meeting)) === String(user?._id);
  if (!isOwner) {
    return (
      <div className="space-y-6">
        <PageIntro
          eyebrow={user.role}
          title="Edit meeting"
          subtitle="Only the user who created this meeting can edit it."
          actions={
            <Link to="/meetings">
              <Button variant="secondary">Back to meetings</Button>
            </Link>
          }
        />
        <Notice tone="error">You can only edit your own meetings.</Notice>
      </div>
    );
  }

  if (hasMeetingStarted(meeting)) {
    return (
      <div className="space-y-6">
        <PageIntro
          eyebrow={user.role}
          title="Edit meeting"
          subtitle="Meetings become read-only once the start time has been reached."
          actions={
            <Link to="/meetings">
              <Button variant="secondary">Back to meetings</Button>
            </Link>
          }
        />
        <Notice tone="error">This meeting has already started, so editing is locked.</Notice>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow={user.role}
        title={`Edit ${meeting?.title || "meeting"}`}
        subtitle="Update the meeting schedule and participant setup without changing the existing backend behavior."
        actions={
          <div className="flex flex-wrap gap-3">
            <Link to="/meetings">
              <Button variant="secondary">Back to meetings</Button>
            </Link>
          </div>
        }
      />

      <MeetingForm
        role={user.role}
        form={form}
        setForm={setForm}
        students={students}
        reviewOptions={reviewOptions}
        reviewLoading={reviewLoading}
        meetingTypeOptions={meetingTypeOptions}
        submitting={submitting}
        submitLabel="Update meeting"
        error={error}
        mode="edit"
        onSubmit={handleSubmit}
        onCancel={
          <Link to="/meetings">
            <Button variant="secondary">Cancel</Button>
          </Link>
        }
      />
    </div>
  );
}
