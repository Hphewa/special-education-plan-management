import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/useAuth.jsx";
import { Button, Notice, PageIntro } from "../../components/ui.jsx";
import { safeMessage } from "../../lib/utils.js";
import MeetingForm from "./MeetingForm.jsx";
import {
  buildInitialMeetingForm,
  buildMeetingPayload,
  createMeeting,
  fetchMeetingStudents,
  fetchReviewOptions,
  getMeetingTypeOptions,
  validateMeetingForm,
} from "./meetingShared.js";

export default function MeetingCreatePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user.role === "ADMIN";
  const isTeacher = user.role === "TEACHER";
  const [form, setForm] = useState(() => buildInitialMeetingForm(user.role));
  const [students, setStudents] = useState([]);
  const [reviewOptions, setReviewOptions] = useState({});
  const [loading, setLoading] = useState(true);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const meetingTypeOptions = getMeetingTypeOptions(user.role);
  const selectedStudentId = form.students[0] || "";

  useEffect(() => {
    async function loadStudents() {
      setLoading(true);
      try {
        const items = await fetchMeetingStudents(isAdmin);
        setStudents(items);
        setError("");
      } catch (err) {
        setError(safeMessage(err));
      } finally {
        setLoading(false);
      }
    }

    loadStudents();
  }, [isAdmin]);

  useEffect(() => {
    if (!isTeacher || form.meetingType !== "REVIEW" || !selectedStudentId) return;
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
  }, [form.meetingType, isTeacher, selectedStudentId]);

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
      const created = await createMeeting(buildMeetingPayload(form, user.role));
      navigate("/meetings", {
        replace: true,
        state: {
          success:
            created?.syncMessage ||
            "Meeting scheduled. Calendar and email updates will continue in the background.",
          openMeetingId: created?._id || "",
        },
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
        eyebrow={user.role}
        title="Create meeting"
        subtitle="Create a meeting using the existing role rules for admin all-student sessions and teacher assigned-student sessions."
        actions={
          <Link to="/meetings">
            <Button variant="secondary">Back to meetings</Button>
          </Link>
        }
      />

      {loading ? <Notice>Loading meeting setup...</Notice> : null}

      <MeetingForm
        role={user.role}
        form={form}
        setForm={setForm}
        students={students}
        reviewOptions={reviewOptions}
        reviewLoading={reviewLoading}
        meetingTypeOptions={meetingTypeOptions}
        submitting={submitting}
        submitLabel="Schedule meeting"
        error={error}
        mode="create"
        onSubmit={handleSubmit}
      />
    </div>
  );
}
