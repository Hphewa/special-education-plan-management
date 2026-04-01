import { useCallback,useMemo, useEffect, useState } from "react";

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
import { cls, formatDateTime, safeMessage } from "../../lib/utils.js";

const TYPE_OPTIONS = {
  ADMIN: [
    { value: "SCHOOL_PARENT_MEETING", label: "School parent meeting" },
    { value: "THERAPY_SESSION", label: "Therapy session" },
  ],
  TEACHER: [
    { value: "REVIEW", label: "Review" },
    { value: "ONLINE_TEACHING", label: "Online teaching" },
    { value: "THERAPY_SESSION", label: "Therapy session" },
    { value: "PARENT_CONSULTATION", label: "Parent consultation" },
  ],
};

const PLATFORM_OPTIONS = [
  { value: "GOOGLE_MEET", label: "Google Meet" },
  { value: "ZOOM", label: "Zoom" },
  { value: "TEAMS", label: "Microsoft Teams" },
];

const REMINDER_OPTIONS = [
  { value: "NONE", label: "No reminder" },
  { value: "BEFORE_24H", label: "24 hours before" },
  { value: "BEFORE_1H", label: "1 hour before" },
];

const platformHints = {
  GOOGLE_MEET: "Use a link like https://meet.google.com/abc-defg-hij",
  ZOOM: "Use a link like https://zoom.us/j/1234567890",
  TEAMS: "Use a teams.microsoft.com meeting link",
};

const platformLaunchers = {
  GOOGLE_MEET: {
    label: "Open Google Meet",
    url: "https://meet.google.com/new",
    help: "Open Google Meet, create the meeting there, then paste the generated link below.",
  },
  ZOOM: {
    label: "Open Zoom",
    url: "https://app.zoom.us/wc/home",
    help: "Open Zoom, sign in if needed, create the meeting there, then paste the generated link below.",
  },
  TEAMS: {
    label: "Open Teams",
    url: "https://teams.microsoft.com/",
    help: "Open Microsoft Teams, create the meeting there, then paste the generated link below.",
  },
};

function buildInitialForm(role) {
  return {
    title: "",
    meetingType: role === "ADMIN" ? "SCHOOL_PARENT_MEETING" : "REVIEW",
    students: [],
    startAt: "",
    endAt: "",
    platform: "GOOGLE_MEET",
    meetingLink: "",
    agendaNotes: "",
    objectives: "",
    reminderOption: "NONE",
    reviewLinks: [],
  };
}

function toDateTimeLocal(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const offsetMs = date.getTimezoneOffset() * 60 * 1000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

function toIsoFromLocal(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

function getMeetingTypeOptions(role) {
  return TYPE_OPTIONS[role] || [];
}

function getMeetingTypeFilterOptions(role) {
  return role === "ADMIN" ? TYPE_OPTIONS.ADMIN : [...TYPE_OPTIONS.ADMIN, ...TYPE_OPTIONS.TEACHER];
}

function getMeetingTypeLabel(type) {
  return [...TYPE_OPTIONS.ADMIN, ...TYPE_OPTIONS.TEACHER].find((item) => item.value === type)?.label || type;
}

function getPlatformLabel(platform) {
  return PLATFORM_OPTIONS.find((item) => item.value === platform)?.label || platform;
}

function getReminderLabel(reminderOption) {
  return REMINDER_OPTIONS.find((item) => item.value === reminderOption)?.label || reminderOption;
}

function openPlatformWorkspace(platform) {
  const launcher = platformLaunchers[platform];
  if (!launcher) return;
  window.open(launcher.url, "_blank", "noopener,noreferrer");
}

function getMeetingCreatorId(meeting) {
  return typeof meeting?.createdBy === "object" ? meeting.createdBy?._id : meeting?.createdBy;
}

function getStudentNames(meeting) {
  if (!Array.isArray(meeting?.students) || meeting.students.length === 0) return "All students";
  return meeting.students
    .map((student) => (typeof student === "object" ? student.fullName : "Selected student"))
    .filter(Boolean)
    .join(", ");
}

function getParentNames(meeting) {
  if (!Array.isArray(meeting?.parentUsers) || meeting.parentUsers.length === 0) return "No linked parents";
  return meeting.parentUsers
    .map((parent) => parent?.fullName || parent?.email || parent?.username)
    .filter(Boolean)
    .join(", ");
}

function extractReviewPlanIds(reviewLinks, studentId) {
  const link = (reviewLinks || []).find((item) => String(item.studentId) === String(studentId));
  return Array.isArray(link?.iepPlanIds)
    ? link.iepPlanIds.map((plan) => (typeof plan === "object" ? String(plan._id) : String(plan)))
    : [];
}

function meetingMatchesQuery(meeting, query) {
  if (!query) return true;
  const text = [
    meeting.title,
    meeting.meetingType,
    meeting.platform,
    meeting.listStatus,
    getStudentNames(meeting),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return text.includes(query);
}

function buildPayload(form, role, lockedStudentIds = []) {
  const payload = {
    title: form.title.trim(),
    meetingType: form.meetingType,
    students: role === "ADMIN" ? ["ALL"] : lockedStudentIds.length ? lockedStudentIds : form.students,
    startAt: toIsoFromLocal(form.startAt),
    endAt: toIsoFromLocal(form.endAt),
    platform: form.platform,
    meetingLink: form.meetingLink.trim(),
    agendaNotes: form.agendaNotes.trim(),
    objectives: form.objectives.trim(),
    reminderOption: form.reminderOption,
  };

  if (form.meetingType === "REVIEW") {
    payload.reviewLinks = form.reviewLinks
      .filter((item) => item.studentId)
      .map((item) => ({
        studentId: item.studentId,
        iepPlanIds: item.iepPlanIds,
      }));
  }

  return payload;
}

function MeetingSummaryCard({ label, value, tone = "slate" }) {
  return (
    <div className="rounded-[24px] border border-white/60 bg-white/70 p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">{label}</p>
      <div className="mt-3">
        <Badge tone={tone}>{value}</Badge>
      </div>
    </div>
  );
}

export default function MeetingsPage() {
  const { user } = useAuth();
  const isAdmin = user.role === "ADMIN";
  const isTeacher = user.role === "TEACHER";
  const isParent = user.role === "PARENT";
  const canCreate = isAdmin || isTeacher;

  const [meetings, setMeetings] = useState([]);
  const [students, setStudents] = useState([]);
  const [reviewOptions, setReviewOptions] = useState({});
  const [selectedMeetingId, setSelectedMeetingId] = useState("");
  const [selectedMeeting, setSelectedMeeting] = useState(null);
  const [meetingForm, setMeetingForm] = useState(() => buildInitialForm(user.role));
  const [recordingForm, setRecordingForm] = useState({
    recordingUrl: "",
    recordingTitle: "",
    recordingNotes: "",
  });
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [recordingSubmitting, setRecordingSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const meetingTypeOptions = getMeetingTypeOptions(user.role);
  const meetingTypeFilterOptions = getMeetingTypeFilterOptions(user.role);
  const selectedStudentId = meetingForm.students[0] || "";
  const reviewPlanOptions = selectedStudentId ? reviewOptions[selectedStudentId] || [] : [];

  const filteredMeetings = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return meetings.filter((meeting) => {
      const matchesStatus = statusFilter === "ALL" ? true : meeting.listStatus === statusFilter;
      const matchesType = typeFilter === "ALL" ? true : meeting.meetingType === typeFilter;
      return matchesStatus && matchesType && meetingMatchesQuery(meeting, normalizedQuery);
    });
  }, [meetings, query, statusFilter, typeFilter]);

  const canManageSelectedMeeting =
    !isParent &&
    selectedMeeting &&
    String(getMeetingCreatorId(selectedMeeting)) === String(user?._id);

  const canAddRecording =
    canManageSelectedMeeting &&
    selectedMeeting?.listStatus === "COMPLETED";

  async function loadMeetings() {
    const response = isParent ? await api.get("/meetings/my/parent") : await api.get("/meetings");
    const items = isParent ? response.data.meetings || [] : response.data || [];
    setMeetings(items);
    return items;
  }

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const meetingPromise = loadMeetings();
      const studentPromise = canCreate
        ? api.get(isAdmin ? "/students" : "/students/my/teacher")
        : Promise.resolve({ data: [] });

      const [meetingItems, studentRes] = await Promise.all([meetingPromise, studentPromise]);
      setStudents(studentRes.data || []);
      setError("");

      if (selectedMeetingId) {
        const exists = meetingItems.some((item) => item._id === selectedMeetingId);
        if (!exists) {
          setSelectedMeetingId("");
          setSelectedMeeting(null);
          setEditingId("");
        }
      }
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setLoading(false);
    }
  }, [canCreate, user.role]);

  useEffect(() => {
    setMeetingForm(buildInitialForm(user.role));
    setRecordingForm({ recordingUrl: "", recordingTitle: "", recordingNotes: "" });
    setSelectedMeetingId("");
    setSelectedMeeting(null);
    setEditingId("");
    setReviewOptions({});
    load();
  }, [load]);

  useEffect(() => {
    if (!selectedMeetingId) {
      setSelectedMeeting(null);
      return;
    }

    let active = true;
    setDetailLoading(true);
    api
      .get(`/meetings/${selectedMeetingId}`)
      .then((response) => {
        if (!active) return;
        setSelectedMeeting(response.data);
      })
      .catch((err) => {
        if (!active) return;
        setError(safeMessage(err));
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedMeetingId]);

  useEffect(() => {
    if (!isTeacher || meetingForm.meetingType !== "REVIEW" || !selectedStudentId) return;

    let active = true;
    setReviewLoading(true);
    api
      .get(`/iep-plans/review-options?studentIds=${selectedStudentId}`)
      .then((response) => {
        if (!active) return;
        setReviewOptions((current) => ({
          ...current,
          ...(response.data.items || {}),
        }));
      })
      .catch((err) => {
        if (!active) return;
        setError(safeMessage(err));
      })
      .finally(() => {
        if (active) setReviewLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isTeacher, meetingForm.meetingType, selectedStudentId]);

  function resetForm() {
    setMeetingForm(buildInitialForm(user.role));
    setEditingId("");
    setReviewOptions({});
  }

  function handleMeetingTypeChange(value) {
    setMeetingForm((current) => ({
      ...current,
      meetingType: value,
      students: value === "REVIEW" && current.students.length > 1 ? current.students.slice(0, 1) : current.students,
      reviewLinks: value === "REVIEW" ? current.reviewLinks : [],
    }));
  }

  function handleStudentSelection(selectedIds) {
    if (meetingForm.meetingType === "REVIEW") {
      const nextStudentId = selectedIds[0] || "";
      setMeetingForm((current) => ({
        ...current,
        students: nextStudentId ? [nextStudentId] : [],
        reviewLinks: nextStudentId
          ? [
              {
                studentId: nextStudentId,
                iepPlanIds: extractReviewPlanIds(current.reviewLinks, nextStudentId),
              },
            ]
          : [],
      }));
      return;
    }

    setMeetingForm((current) => ({
      ...current,
      students: selectedIds,
      reviewLinks: [],
    }));
  }

  function handleReviewPlanSelection(planIds) {
    if (!selectedStudentId) return;
    setMeetingForm((current) => ({
      ...current,
      reviewLinks: [{ studentId: selectedStudentId, iepPlanIds: planIds }],
    }));
  }

  function startEditingMeeting() {
    if (!selectedMeeting || !canManageSelectedMeeting) return;

    const lockedStudents = Array.isArray(selectedMeeting.students)
      ? selectedMeeting.students.map((student) => String(student._id || student))
      : [];

    setMeetingForm({
      title: selectedMeeting.title || "",
      meetingType: selectedMeeting.meetingType || (isAdmin ? "SCHOOL_PARENT_MEETING" : "REVIEW"),
      students: lockedStudents,
      startAt: toDateTimeLocal(selectedMeeting.startAt),
      endAt: toDateTimeLocal(selectedMeeting.endAt),
      platform: selectedMeeting.platform || "GOOGLE_MEET",
      meetingLink: selectedMeeting.meetingLink || "",
      agendaNotes: selectedMeeting.agendaNotes || "",
      objectives: selectedMeeting.objectives || "",
      reminderOption: selectedMeeting.reminderOption || "NONE",
      reviewLinks:
        selectedMeeting.meetingType === "REVIEW"
          ? (selectedMeeting.reviewLinks || []).map((link) => ({
              studentId: String(link.studentId?._id || link.studentId),
              iepPlanIds: Array.isArray(link.iepPlanIds)
                ? link.iepPlanIds.map((plan) => String(plan._id || plan))
                : [],
            }))
          : [],
    });

    if (selectedMeeting.meetingType === "REVIEW" && lockedStudents[0]) {
      api
        .get(`/iep-plans/review-options?studentIds=${lockedStudents[0]}`)
        .then((response) => {
          setReviewOptions((current) => ({
            ...current,
            ...(response.data.items || {}),
          }));
        })
        .catch((err) => {
          setError(safeMessage(err));
        });
    }

    setEditingId(selectedMeeting._id);
    setSuccess("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      if (isTeacher && meetingForm.students.length === 0) {
        throw new Error("Select at least one assigned student.");
      }

      if (isTeacher && meetingForm.meetingType === "REVIEW") {
        const selectedPlans = meetingForm.reviewLinks[0]?.iepPlanIds || [];
        if (!meetingForm.students[0]) throw new Error("Select a student for the review meeting.");
        if (selectedPlans.length === 0) throw new Error("Select at least one IEP plan for the review meeting.");
      }

      const lockedStudentIds = editingId ? meetingForm.students : [];
      const payload = buildPayload(meetingForm, user.role, lockedStudentIds);

      if (editingId) {
        await api.put(`/meetings/${editingId}`, payload);
        setSuccess("Meeting updated.");
      } else {
        await api.post("/meetings", payload);
        setSuccess("Meeting scheduled.");
      }

      resetForm();
      await load();

      if (selectedMeetingId) {
        const response = await api.get(`/meetings/${selectedMeetingId}`);
        setSelectedMeeting(response.data);
      }
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteMeeting() {
    if (!selectedMeeting || !canManageSelectedMeeting) return;
    if (!window.confirm(`Delete "${selectedMeeting.title}"?`)) return;

    setDeleting(true);
    setError("");
    setSuccess("");

    try {
      await api.delete(`/meetings/${selectedMeeting._id}`);
      setSuccess("Meeting deleted.");
      setSelectedMeetingId("");
      setSelectedMeeting(null);
      setEditingId("");
      resetForm();
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setDeleting(false);
    }
  }

  async function handleRecordingSubmit(event) {
    event.preventDefault();
    if (!selectedMeeting || !canAddRecording) return;

    setRecordingSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const response = await api.put(`/meetings/${selectedMeeting._id}/recording`, {
        recordingUrl: recordingForm.recordingUrl.trim(),
        recordingTitle: recordingForm.recordingTitle.trim(),
        recordingNotes: recordingForm.recordingNotes.trim(),
      });
      setSelectedMeeting(response.data);
      setSuccess(selectedMeeting.recordingUrl ? "Recording updated." : "Recording added.");
      setRecordingForm({ recordingUrl: "", recordingTitle: "", recordingNotes: "" });
      await loadMeetings();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setRecordingSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow={user.role}
        title="Meetings"
        subtitle={
          isParent
            ? "View your child-related meetings, schedule details, calendar links, and recordings in one place."
            : "Create role-safe meetings, align review sessions with IEP plan dates, sync calendar invitations, and manage completed-session recordings."
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <MeetingSummaryCard label="Total meetings" value={meetings.length} tone="blue" />
        <MeetingSummaryCard
          label="Upcoming"
          value={meetings.filter((meeting) => meeting.listStatus === "UPCOMING").length}
          tone="green"
        />
        <MeetingSummaryCard
          label="Completed"
          value={meetings.filter((meeting) => meeting.listStatus === "COMPLETED").length}
          tone="slate"
        />
      </div>

      {success ? <Notice tone="success">{success}</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}

      <div className={canCreate ? "grid gap-6 xl:grid-cols-[1fr_1.1fr]" : "space-y-6"}>
        {canCreate ? (
          <Card className="bg-gradient-to-br from-white/90 via-orange-50/70 to-amber-50/80">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.24em] text-[color:var(--brand)]">
                  {editingId ? "Edit workflow" : "Create workflow"}
                </p>
                <h2 className="section-title mt-2 text-2xl font-bold">
                  {editingId ? "Update meeting" : "Create meeting"}
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  {isAdmin
                    ? "Admin meetings always target all students and linked parents."
                    : meetingForm.meetingType === "REVIEW"
                      ? "Review meetings are teacher-only and the backend aligns the meeting date to the selected IEP goal review date."
                      : "Teacher meetings can target one or more assigned students."}
                </p>
              </div>
              {editingId ? (
                <Button
                  variant="secondary"
                  onClick={() => {
                    resetForm();
                    setSuccess("");
                  }}
                >
                  Cancel edit
                </Button>
              ) : null}
            </div>

            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <Field label="Meeting title">
                <Input
                  value={meetingForm.title}
                  onChange={(event) =>
                    setMeetingForm((current) => ({ ...current, title: event.target.value }))
                  }
                  required
                />
              </Field>

              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Meeting type">
                  <Select
                    value={meetingForm.meetingType}
                    onChange={(event) => handleMeetingTypeChange(event.target.value)}
                    disabled={Boolean(editingId)}
                  >
                    {meetingTypeOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Platform" hint={platformHints[meetingForm.platform]}>
                  <Select
                    value={meetingForm.platform}
                    onChange={(event) =>
                      setMeetingForm((current) => ({ ...current, platform: event.target.value }))
                    }
                  >
                    {PLATFORM_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              {isAdmin ? (
                <Field label="Student scope" hint="This is fixed by backend validation for admin-created meetings.">
                  <Input value="ALL students" disabled />
                </Field>
              ) : (
                <Field
                  label={meetingForm.meetingType === "REVIEW" ? "Student" : "Assigned students"}
                  hint={
                    meetingForm.meetingType === "REVIEW"
                      ? "Review meetings are limited to one assigned student."
                      : "Select one or more assigned students."
                  }
                >
                  <Select
                    multiple={meetingForm.meetingType !== "REVIEW"}
                    className={cls(meetingForm.meetingType !== "REVIEW" && "min-h-36")}
                    value={meetingForm.students}
                    onChange={(event) =>
                      handleStudentSelection(
                        Array.from(event.target.selectedOptions).map((option) => option.value)
                      )
                    }
                    disabled={Boolean(editingId)}
                  >
                    {students.map((student) => (
                      <option key={student._id} value={student._id}>
                        {student.fullName} ({student.studentCode})
                      </option>
                    ))}
                  </Select>
                </Field>
              )}

              {isTeacher && meetingForm.meetingType === "REVIEW" ? (
                <Field
                  label="Linked IEP plans"
                  hint="The backend validates the plans and shifts the meeting date to the matched goal review date."
                >
                  <Select
                    multiple
                    className="min-h-36"
                    value={meetingForm.reviewLinks[0]?.iepPlanIds || []}
                    onChange={(event) =>
                      handleReviewPlanSelection(
                        Array.from(event.target.selectedOptions).map((option) => option.value)
                      )
                    }
                    disabled={!selectedStudentId || reviewLoading}
                  >
                    {reviewPlanOptions.map((plan) => (
                      <option key={plan._id} value={plan._id}>
                        {plan.planTitle} | {plan.academicYear} | {plan.planStatus}
                      </option>
                    ))}
                  </Select>
                </Field>
              ) : null}

              <div className="grid gap-4 md:grid-cols-2">
                <Field
                  label={meetingForm.meetingType === "REVIEW" ? "Preferred start time" : "Start at"}
                  hint={
                    meetingForm.meetingType === "REVIEW"
                      ? "Date will be overridden by the linked review date, but this time is preserved."
                      : undefined
                  }
                >
                  <Input
                    type="datetime-local"
                    value={meetingForm.startAt}
                    onChange={(event) =>
                      setMeetingForm((current) => ({ ...current, startAt: event.target.value }))
                    }
                    required
                  />
                </Field>

                <Field
                  label={meetingForm.meetingType === "REVIEW" ? "Preferred end time" : "End at"}
                  hint={
                    meetingForm.meetingType === "REVIEW"
                      ? "Duration is preserved after the review date alignment."
                      : undefined
                  }
                >
                  <Input
                    type="datetime-local"
                    value={meetingForm.endAt}
                    onChange={(event) =>
                      setMeetingForm((current) => ({ ...current, endAt: event.target.value }))
                    }
                    required
                  />
                </Field>
              </div>

              <Field label="Meeting link" hint={platformHints[meetingForm.platform]}>
                <div className="space-y-3">
                  <div className="flex flex-col gap-3 md:flex-row">
                    <Input
                      value={meetingForm.meetingLink}
                      onChange={(event) =>
                        setMeetingForm((current) => ({ ...current, meetingLink: event.target.value }))
                      }
                      placeholder="https://..."
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      className="md:w-auto md:shrink-0"
                      onClick={() => openPlatformWorkspace(meetingForm.platform)}
                    >
                      {platformLaunchers[meetingForm.platform]?.label || "Open platform"}
                    </Button>
                  </div>
                  <Notice tone="info">
                    {platformLaunchers[meetingForm.platform]?.help ||
                      "Open the selected platform, create the meeting there, then paste the link here."}
                  </Notice>
                </div>
              </Field>

              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Objectives">
                  <Textarea
                    rows={3}
                    value={meetingForm.objectives}
                    onChange={(event) =>
                      setMeetingForm((current) => ({ ...current, objectives: event.target.value }))
                    }
                  />
                </Field>

                <Field label="Agenda notes">
                  <Textarea
                    rows={3}
                    value={meetingForm.agendaNotes}
                    onChange={(event) =>
                      setMeetingForm((current) => ({ ...current, agendaNotes: event.target.value }))
                    }
                  />
                </Field>
              </div>

              <Field label="Reminder">
                <Select
                  value={meetingForm.reminderOption}
                  onChange={(event) =>
                    setMeetingForm((current) => ({ ...current, reminderOption: event.target.value }))
                  }
                >
                  {REMINDER_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </Field>

              <div className="flex flex-wrap gap-3">
                <Button type="submit" disabled={submitting}>
                  {submitting ? (editingId ? "Updating..." : "Creating...") : editingId ? "Update meeting" : "Create meeting"}
                </Button>
                {!editingId ? (
                  <Button type="button" variant="ghost" onClick={resetForm}>
                    Clear form
                  </Button>
                ) : null}
              </div>
            </form>
          </Card>
        ) : null}

        <div className="space-y-6">
          <Card>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="section-title text-2xl font-bold">Meeting library</h2>
                <p className="mt-2 text-sm text-slate-600">
                  {isParent
                    ? "Only meetings linked to your child are visible."
                    : "Admins see all meetings. Teachers see created meetings and assigned-student meetings."}
                </p>
              </div>
              <Button variant="secondary" onClick={load} disabled={loading}>
                {loading ? "Refreshing..." : "Refresh"}
              </Button>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-[1fr_180px_220px]">
              <Field label="Search">
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search by title, type, platform, or student"
                />
              </Field>

              <Field label="Status">
                <Select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                  <option value="ALL">All statuses</option>
                  <option value="UPCOMING">Upcoming</option>
                  <option value="COMPLETED">Completed</option>
                </Select>
              </Field>

              <Field label="Meeting type">
                <Select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
                  <option value="ALL">All meeting types</option>
                  {meetingTypeFilterOptions
                    .filter((option, index, array) => array.findIndex((item) => item.value === option.value) === index)
                    .map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                </Select>
              </Field>
            </div>

            <div className="mt-5 space-y-4">
              {loading ? (
                <p className="text-sm text-slate-500">Loading meetings...</p>
              ) : filteredMeetings.length === 0 ? (
                <EmptyState
                  title="No meetings found"
                  text="Try changing the filters or create a new meeting to start the schedule."
                />
              ) : (
                filteredMeetings.map((meeting) => {
                  const isSelected = selectedMeetingId === meeting._id;
                  const createdBySelf = String(getMeetingCreatorId(meeting)) === String(user?._id);
                  return (
                    <button
                      key={meeting._id}
                      type="button"
                      onClick={() => setSelectedMeetingId(meeting._id)}
                      className={cls(
                        "w-full rounded-[24px] border p-5 text-left transition",
                        isSelected
                          ? "border-orange-300 bg-orange-50/80 shadow-[0_16px_40px_rgba(249,115,22,0.12)]"
                          : "border-white/60 bg-white/75 hover:border-orange-200 hover:bg-white"
                      )}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-lg font-bold text-slate-900">{meeting.title}</p>
                          <p className="mt-1 text-sm text-slate-600">{getMeetingTypeLabel(meeting.meetingType)}</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Badge tone={meeting.listStatus === "UPCOMING" ? "green" : "slate"}>
                            {meeting.listStatus}
                          </Badge>
                          <Badge tone="blue">{getPlatformLabel(meeting.platform)}</Badge>
                          {createdBySelf ? <Badge tone="orange">Creator</Badge> : null}
                        </div>
                      </div>

                      <div className="mt-4 grid gap-3 text-sm text-slate-600 md:grid-cols-2">
                        <p>{formatDateTime(meeting.startAt)}</p>
                        <p>{getStudentNames(meeting)}</p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </Card>

          <Card className="bg-gradient-to-br from-white/85 via-slate-50/80 to-orange-50/60">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="section-title text-2xl font-bold">Meeting details</h2>
                <p className="mt-2 text-sm text-slate-600">
                  Open one meeting to view calendar sync, review links, attendees, and recording access.
                </p>
              </div>

              {canManageSelectedMeeting ? (
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={startEditingMeeting}>
                    Edit
                  </Button>
                  <Button variant="danger" onClick={handleDeleteMeeting} disabled={deleting}>
                    {deleting ? "Deleting..." : "Delete"}
                  </Button>
                </div>
              ) : null}
            </div>

            {detailLoading ? (
              <p className="mt-5 text-sm text-slate-500">Loading meeting details...</p>
            ) : !selectedMeeting ? (
              <div className="mt-5">
                <EmptyState
                  title="Select a meeting"
                  text="Choose a meeting from the list to view full details and available actions."
                />
              </div>
            ) : (
              <div className="mt-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 rounded-[24px] bg-white/80 p-5">
                  <div>
                    <p className="text-xl font-bold text-slate-900">{selectedMeeting.title}</p>
                    <p className="mt-1 text-sm text-slate-600">
                      {getMeetingTypeLabel(selectedMeeting.meetingType)} | {getPlatformLabel(selectedMeeting.platform)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge tone={selectedMeeting.listStatus === "UPCOMING" ? "green" : "slate"}>
                      {selectedMeeting.listStatus}
                    </Badge>
                    {selectedMeeting.googleEventLink ? <Badge tone="blue">Calendar synced</Badge> : null}
                    {selectedMeeting.recordingUrl ? <Badge tone="orange">Recording ready</Badge> : null}
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-[24px] bg-white/75 p-5">
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Schedule</p>
                    <p className="mt-3 text-sm text-slate-700">Start: {formatDateTime(selectedMeeting.startAt)}</p>
                    <p className="mt-2 text-sm text-slate-700">End: {formatDateTime(selectedMeeting.endAt)}</p>
                    <p className="mt-2 text-sm text-slate-700">Reminder: {getReminderLabel(selectedMeeting.reminderOption)}</p>
                  </div>

                  <div className="rounded-[24px] bg-white/75 p-5">
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Participants</p>
                    <p className="mt-3 text-sm text-slate-700">Students: {getStudentNames(selectedMeeting)}</p>
                    <p className="mt-2 text-sm text-slate-700">Parents: {getParentNames(selectedMeeting)}</p>
                    <p className="mt-2 text-sm text-slate-700">
                      Creator:{" "}
                      {selectedMeeting.createdBy?.fullName || selectedMeeting.createdBy?.email || "Unknown user"}
                    </p>
                  </div>
                </div>

                {selectedMeeting.objectives || selectedMeeting.agendaNotes ? (
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-[24px] bg-white/75 p-5">
                      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Objectives</p>
                      <p className="mt-3 text-sm text-slate-700">{selectedMeeting.objectives || "No objectives added."}</p>
                    </div>
                    <div className="rounded-[24px] bg-white/75 p-5">
                      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Agenda</p>
                      <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">
                        {selectedMeeting.agendaNotes || "No agenda notes added."}
                      </p>
                    </div>
                  </div>
                ) : null}

                <div className="rounded-[24px] bg-white/75 p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Links</p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    {selectedMeeting.meetingLink ? (
                      <a
                        href={selectedMeeting.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-900"
                      >
                        Open meeting link
                      </a>
                    ) : (
                      <span className="text-sm text-slate-500">No meeting link attached.</span>
                    )}
                    {selectedMeeting.googleEventLink ? (
                      <a
                        href={selectedMeeting.googleEventLink}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-900"
                      >
                        Open calendar event
                      </a>
                    ) : null}
                    {selectedMeeting.recordingUrl ? (
                      <a
                        href={selectedMeeting.recordingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-2xl bg-[color:var(--brand)] px-4 py-3 text-sm font-semibold text-white"
                      >
                        Watch recording
                      </a>
                    ) : null}
                  </div>
                </div>

                {selectedMeeting.meetingType === "REVIEW" ? (
                  <div className="rounded-[24px] bg-white/75 p-5">
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Review links</p>
                    <div className="mt-4 space-y-3">
                      {(selectedMeeting.reviewLinks || []).length === 0 ? (
                        <p className="text-sm text-slate-500">No review links were attached.</p>
                      ) : (
                        selectedMeeting.reviewLinks.map((link) => (
                          <div key={String(link.studentId?._id || link.studentId)} className="rounded-[20px] bg-white p-4">
                            <p className="font-semibold text-slate-900">
                              {link.studentId?.fullName || "Selected student"}
                            </p>
                            <div className="mt-3 flex flex-wrap gap-2">
                              {(link.iepPlanIds || []).length === 0 ? (
                                <Badge tone="slate">No linked plans</Badge>
                              ) : (
                                link.iepPlanIds.map((plan) => (
                                  <Badge key={String(plan._id || plan)} tone="blue">
                                    {plan.planTitle || "Linked IEP plan"}
                                  </Badge>
                                ))
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ) : null}

                {(selectedMeeting.recordingUrl || canAddRecording) ? (
                  <div className="rounded-[24px] bg-white/75 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Recording</p>
                        <p className="mt-2 text-sm text-slate-600">
                          Completed meetings can store a YouTube recording link for parent-safe viewing.
                        </p>
                      </div>
                    </div>

                    {selectedMeeting.recordingUrl ? (
                      <div className="mt-4 rounded-[20px] bg-white p-4">
                        <p className="font-semibold text-slate-900">
                          {selectedMeeting.recordingTitle || "Session recording"}
                        </p>
                        <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">
                          {selectedMeeting.recordingNotes || "No recording notes added."}
                        </p>
                        <p className="mt-3 text-xs text-slate-500">
                          Added at {formatDateTime(selectedMeeting.recordingAddedAt)}
                        </p>
                      </div>
                    ) : null}

                    {canAddRecording ? (
                      <form className="mt-4 space-y-4" onSubmit={handleRecordingSubmit}>
                        <Field label="YouTube recording link">
                          <Input
                            value={recordingForm.recordingUrl}
                            onChange={(event) =>
                              setRecordingForm((current) => ({
                                ...current,
                                recordingUrl: event.target.value,
                              }))
                            }
                            placeholder="https://youtube.com/..."
                            required
                          />
                        </Field>

                        <Field label="Recording title">
                          <Input
                            value={recordingForm.recordingTitle}
                            onChange={(event) =>
                              setRecordingForm((current) => ({
                                ...current,
                                recordingTitle: event.target.value,
                              }))
                            }
                          />
                        </Field>

                        <Field label="Notes">
                          <Textarea
                            rows={3}
                            value={recordingForm.recordingNotes}
                            onChange={(event) =>
                              setRecordingForm((current) => ({
                                ...current,
                                recordingNotes: event.target.value,
                              }))
                            }
                          />
                        </Field>

                        <Button type="submit" disabled={recordingSubmitting}>
                          {recordingSubmitting
                            ? selectedMeeting.recordingUrl
                              ? "Updating recording..."
                              : "Adding recording..."
                            : selectedMeeting.recordingUrl
                              ? "Update recording"
                              : "Add recording link"}
                        </Button>
                      </form>
                    ) : null}
                  </div>
                ) : null}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
