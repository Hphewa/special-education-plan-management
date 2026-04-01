import { useCallback, useEffect, useState } from "react";
import api from "../../lib/api.js";
import { useAuth } from "../../context/useAuth.jsx";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Notice,
  PageIntro,
  Select,
  Textarea,
} from "../../components/ui.jsx";
import { formatDateTime, safeMessage } from "../../lib/utils.js";

const initialForm = {
  title: "",
  meetingType: "REVIEW",
  students: [],
  startAt: "",
  endAt: "",
  platform: "GOOGLE_MEET",
  meetingLink: "",
  agendaNotes: "",
  objectives: "",
  reminderOption: "NONE",
};

export default function MeetingsPage() {
  const { user } = useAuth();
  const canCreate = user.role === "ADMIN" || user.role === "TEACHER";
  const [meetings, setMeetings] = useState([]);
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const meetingPromise = user.role === "PARENT" ? api.get("/meetings/my/parent") : api.get("/meetings");
      const [meetingRes, studentRes] = await Promise.all([
        meetingPromise,
        canCreate ? (user.role === "ADMIN" ? api.get("/students") : api.get("/students/my/teacher")) : Promise.resolve({ data: [] }),
      ]);
      setMeetings(user.role === "PARENT" ? meetingRes.data.meetings || [] : meetingRes.data || []);
      setStudents(studentRes.data || []);
      setError("");
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setLoading(false);
    }
  }, [canCreate, user.role]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setForm((current) => ({
      ...current,
      meetingType: user.role === "ADMIN" ? "SCHOOL_PARENT_MEETING" : "REVIEW",
    }));
  }, [user.role]);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setNotice("");
    setError("");
    try {
      await api.post("/meetings", {
        ...form,
        students: user.role === "ADMIN" ? ["ALL"] : form.students,
      });
      setNotice("Meeting scheduled.");
      setForm(initialForm);
      await load();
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
        title="Meetings"
        subtitle="Coordinate family communication, review sessions, therapy planning, and online learning from a single scheduling screen."
      />
      <div className={canCreate ? "grid gap-6 xl:grid-cols-[0.95fr_1.05fr]" : "space-y-6"}>
        {canCreate ? (
          <Card>
            <h2 className="section-title text-2xl font-bold">Create meeting</h2>
            <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
              <Field label="Meeting title">
                <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </Field>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Meeting type">
                  <Select value={form.meetingType} onChange={(e) => setForm({ ...form, meetingType: e.target.value })}>
                    {user.role === "ADMIN" ? (
                      <>
                        <option value="SCHOOL_PARENT_MEETING">School parent meeting</option>
                        <option value="THERAPY_SESSION">Therapy session</option>
                      </>
                    ) : (
                      <>
                        <option value="REVIEW">Review</option>
                        <option value="ONLINE_TEACHING">Online teaching</option>
                        <option value="THERAPY_SESSION">Therapy session</option>
                        <option value="PARENT_CONSULTATION">Parent consultation</option>
                      </>
                    )}
                  </Select>
                </Field>
                <Field label="Platform">
                  <Select value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })}>
                    <option value="GOOGLE_MEET">Google Meet</option>
                    <option value="ZOOM">Zoom</option>
                    <option value="TEAMS">Teams</option>
                  </Select>
                </Field>
              </div>
              {user.role === "TEACHER" ? (
                <Field label="Students">
                  <Select
                    multiple
                    className="min-h-36"
                    value={form.students}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        students: Array.from(e.target.selectedOptions).map((option) => option.value),
                      })
                    }
                  >
                    {students.map((student) => <option key={student._id} value={student._id}>{student.fullName}</option>)}
                  </Select>
                </Field>
              ) : null}
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Start at">
                  <Input type="datetime-local" value={form.startAt} onChange={(e) => setForm({ ...form, startAt: e.target.value })} required />
                </Field>
                <Field label="End at">
                  <Input type="datetime-local" value={form.endAt} onChange={(e) => setForm({ ...form, endAt: e.target.value })} required />
                </Field>
              </div>
              <Field label="Meeting link">
                <Input value={form.meetingLink} onChange={(e) => setForm({ ...form, meetingLink: e.target.value })} />
              </Field>
              <Field label="Objectives">
                <Textarea rows={2} value={form.objectives} onChange={(e) => setForm({ ...form, objectives: e.target.value })} />
              </Field>
              <Field label="Agenda notes">
                <Textarea rows={3} value={form.agendaNotes} onChange={(e) => setForm({ ...form, agendaNotes: e.target.value })} />
              </Field>
              <Field label="Reminder">
                <Select value={form.reminderOption} onChange={(e) => setForm({ ...form, reminderOption: e.target.value })}>
                  <option value="NONE">None</option>
                  <option value="BEFORE_24H">24 hours before</option>
                  <option value="BEFORE_1H">1 hour before</option>
                </Select>
              </Field>
              {notice ? <Notice tone="success">{notice}</Notice> : null}
              {error ? <Notice tone="error">{error}</Notice> : null}
              <Button type="submit" disabled={submitting}>
                {submitting ? "Creating..." : "Create meeting"}
              </Button>
            </form>
          </Card>
        ) : null}

        <Card>
          <h2 className="section-title text-2xl font-bold">Meeting schedule</h2>
          <div className="mt-5 space-y-4">
            {loading ? (
              <p className="text-sm text-slate-500">Loading meetings...</p>
            ) : meetings.length === 0 ? (
              <EmptyState title="No meetings available" text="Meetings will appear once they are scheduled from the platform." />
            ) : (
              meetings.map((meeting) => (
                <div key={meeting._id} className="rounded-[24px] bg-white/75 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-lg font-bold">{meeting.title}</p>
                      <p className="text-sm text-slate-600">{meeting.meetingType}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge tone={meeting.listStatus === "UPCOMING" ? "green" : "slate"}>{meeting.listStatus}</Badge>
                      <Badge tone="blue">{meeting.platform}</Badge>
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-slate-500">{formatDateTime(meeting.startAt)}</p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
