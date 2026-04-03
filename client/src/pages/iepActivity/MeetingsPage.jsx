import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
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
  SectionHeader,
  Select,
  StatCard,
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
  GOOGLE_MEET: "Paste a Google Meet link such as https://meet.google.com/abc-defg-hij",
  ZOOM: "Paste a Zoom link such as https://zoom.us/j/1234567890",
  TEAMS: "Paste a Microsoft Teams meeting link",
};

const platformLaunchers = {
  GOOGLE_MEET: {
    label: "Open Google Meet",
    url: "https://meet.google.com/new",
    help: "Create the meeting in Google Meet, then paste the generated link here.",
  },
  ZOOM: {
    label: "Open Zoom",
    url: "https://app.zoom.us/wc/home",
    help: "Create the meeting in Zoom, then paste the generated link here.",
  },
  TEAMS: {
    label: "Open Teams",
    url: "https://teams.microsoft.com/",
    help: "Create the meeting in Microsoft Teams, then paste the generated link here.",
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
  if (launcher) window.open(launcher.url, "_blank", "noopener,noreferrer");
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

function hasMeetingStarted(meeting) {
  if (!meeting?.startAt) return false;
  const start = new Date(meeting.startAt);
  if (Number.isNaN(start.getTime())) return false;
  return new Date() >= start;
}

function extractReviewPlanIds(reviewLinks, studentId) {
  const link = (reviewLinks || []).find((item) => String(item.studentId) === String(studentId));
  return Array.isArray(link?.iepPlanIds)
    ? link.iepPlanIds.map((plan) => (typeof plan === "object" ? String(plan._id) : String(plan)))
    : [];
}

function meetingMatchesQuery(meeting, query) {
  if (!query) return true;
  const text = [meeting.title, meeting.meetingType, meeting.platform, meeting.listStatus, getStudentNames(meeting)]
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
      .map((item) => ({ studentId: item.studentId, iepPlanIds: item.iepPlanIds }));
  }

  return payload;
}

function StudentPickerCard({ student, selected, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cls(
        "rounded-[22px] border p-4 text-left transition",
        selected
          ? "border-[color:var(--accent-deep)] bg-[color:var(--warm)]"
          : "border-[color:var(--line-strong)] bg-white/78 hover:bg-white"
      )}
    >
      <p className="font-semibold text-slate-900">{student.fullName}</p>
      <p className="mt-1 text-sm text-slate-600">
        {student.studentCode || "Student"}{student.studentClass ? ` | ${student.studentClass}` : ""}
      </p>
    </button>
  );
}

export default function MeetingsPage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isAdmin = user.role === "ADMIN";
  const isTeacher = user.role === "TEACHER";
  const isParent = user.role === "PARENT";
  const canCreate = isAdmin || isTeacher;
  const isSchedulePage = location.pathname === "/meetings/new";
  const isListPage = location.pathname === "/meetings";
  const editMeetingIdFromUrl = searchParams.get("edit") || "";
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
  const [recordingDeleting, setRecordingDeleting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const meetingTypeOptions = getMeetingTypeOptions(user.role);
  const meetingTypeFilterOptions = getMeetingTypeFilterOptions(user.role);
  const selectedStudentId = meetingForm.students[0] || "";
  const isTeacherReviewMeeting = isTeacher && meetingForm.meetingType === "REVIEW";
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

  const canAddRecording = canManageSelectedMeeting && selectedMeeting?.listStatus === "COMPLETED";
  const canEditSelectedMeeting = canManageSelectedMeeting && !hasMeetingStarted(selectedMeeting);
  const isMeetingLinkOpenable = (() => {
    if (!selectedMeeting?.meetingLink) return false;
    const now = new Date();
    const start = new Date(selectedMeeting.startAt);
    const end = new Date(selectedMeeting.endAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return false;
    return now >= start && now < end;
  })();

  const loadMeetings = useCallback(async () => {
    const response = isParent ? await api.get("/meetings/my/parent") : await api.get("/meetings");
    const items = isParent ? response.data.meetings || [] : response.data || [];
    setMeetings(items);
    return items;
  }, [isParent]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const meetingPromise = loadMeetings();
      const studentPromise = canCreate
        ? api.get(isAdmin ? "/students" : "/students/my/teacher")
        : Promise.resolve({ data: [] });
      const [, studentRes] = await Promise.all([meetingPromise, studentPromise]);
      setStudents(studentRes.data || []);
      setError("");
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setLoading(false);
    }
  }, [canCreate, isAdmin, loadMeetings]);

  useEffect(() => {
    setMeetingForm(buildInitialForm(user.role));
    setRecordingForm({ recordingUrl: "", recordingTitle: "", recordingNotes: "" });
    setSelectedMeetingId("");
    setSelectedMeeting(null);
    setEditingId("");
    setReviewOptions({});
    load();
  }, [load, user.role]);

  useEffect(() => {
    if (selectedMeetingId && !meetings.some((item) => item._id === selectedMeetingId)) {
      setSelectedMeetingId("");
      setSelectedMeeting(null);
      setEditingId("");
    }
  }, [meetings, selectedMeetingId]);

  useEffect(() => {
    const state = location.state;
    if (!state) return;

    if (state.success) {
      setSuccess(state.success);
    }

    if (isListPage && state.openMeetingId) {
      setSelectedMeetingId(state.openMeetingId);
    }

    navigate(location.pathname, { replace: true, state: null });
  }, [isListPage, location.pathname, location.state, navigate]);

  useEffect(() => {
    if (!isListPage || !selectedMeetingId) {
      setSelectedMeeting(null);
      return;
    }

    let active = true;
    setDetailLoading(true);
    api
      .get(`/meetings/${selectedMeetingId}`)
      .then((response) => {
        if (active) setSelectedMeeting(response.data);
      })
      .catch((err) => {
        if (active) setError(safeMessage(err));
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isListPage, selectedMeetingId]);

  useEffect(() => {
    if (!isTeacher || meetingForm.meetingType !== "REVIEW" || !selectedStudentId) return;

    let active = true;
    setReviewLoading(true);
    api
      .get(`/iep-plans/review-options?studentIds=${selectedStudentId}`)
      .then((response) => {
        if (active) {
          setReviewOptions((current) => ({ ...current, ...(response.data.items || {}) }));
        }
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
  }, [isTeacher, meetingForm.meetingType, selectedStudentId]);

  useEffect(() => {
    if (!isSchedulePage) return;

    if (!editMeetingIdFromUrl) {
      if (editingId) resetForm();
      return;
    }

    const meetingToEdit = meetings.find((item) => item._id === editMeetingIdFromUrl);
    if (!meetingToEdit || editingId === editMeetingIdFromUrl) return;

    setSelectedMeetingId(editMeetingIdFromUrl);
    startEditingMeeting(meetingToEdit);
  }, [editMeetingIdFromUrl, editingId, isSchedulePage, meetings, resetForm, startEditingMeeting]);

  useEffect(() => {
    if (!isSchedulePage || !editMeetingIdFromUrl || editingId === editMeetingIdFromUrl) return;

    const meetingToEdit = meetings.find((item) => item._id === editMeetingIdFromUrl);
    if (meetingToEdit) return;

    let active = true;
    api
      .get(`/meetings/${editMeetingIdFromUrl}`)
      .then((response) => {
        if (!active) return;
        setSelectedMeetingId(editMeetingIdFromUrl);
        startEditingMeeting(response.data);
      })
      .catch((err) => {
        if (!active) return;
        setError(safeMessage(err));
      });

    return () => {
      active = false;
    };
  }, [editMeetingIdFromUrl, editingId, isSchedulePage, meetings, startEditingMeeting]);

  const resetForm = useCallback(() => {
    setMeetingForm(buildInitialForm(user.role));
    setEditingId("");
    setReviewOptions({});
  }, [user.role]);

  function handleCancelEdit() {
    resetForm();
    setSelectedMeetingId("");
    setSelectedMeeting(null);
    if (isSchedulePage && editMeetingIdFromUrl) {
      setSearchParams({});
    }
  }

  function openCreatePage() {
    navigate("/meetings/new");
  }

  function openListPage(nextState) {
    navigate("/meetings", nextState ? { state: nextState } : undefined);
  }

  function openEditPage(meetingId) {
    navigate(`/meetings/new?edit=${meetingId}`);
  }

  function handleViewMeeting(meetingId) {
    setSelectedMeetingId((current) => (current === meetingId ? "" : meetingId));
    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
  }

  function handleMeetingTypeChange(value) {
    setMeetingForm((current) => ({
      ...current,
      meetingType: value,
      students: value === "REVIEW" && current.students.length > 1 ? current.students.slice(0, 1) : current.students,
      reviewLinks: value === "REVIEW" ? current.reviewLinks : [],
    }));
    if (value !== "REVIEW") {
      setReviewOptions({});
    }
  }

  function handleStudentSelection(selectedIds) {
    if (meetingForm.meetingType === "REVIEW") {
      const nextStudentId = selectedIds[0] || "";
      setMeetingForm((current) => ({
        ...current,
        students: nextStudentId ? [nextStudentId] : [],
        reviewLinks: nextStudentId
          ? [{ studentId: nextStudentId, iepPlanIds: extractReviewPlanIds(current.reviewLinks, nextStudentId) }]
          : [],
      }));
      return;
    }

    setMeetingForm((current) => ({ ...current, students: selectedIds, reviewLinks: [] }));
  }

  function handleReviewPlanSelection(planIds) {
    if (!selectedStudentId) return;
    setMeetingForm((current) => ({
      ...current,
      reviewLinks: [{ studentId: selectedStudentId, iepPlanIds: planIds }],
    }));
  }

  const startEditingMeeting = useCallback((meeting = selectedMeeting) => {
    if (!meeting) return;
    const canManageMeeting = !isParent && String(getMeetingCreatorId(meeting)) === String(user?._id);
    if (!canManageMeeting) return;

    const lockedStudents = Array.isArray(meeting.students)
      ? meeting.students.map((student) => String(student._id || student))
      : [];

    setMeetingForm({
      title: meeting.title || "",
      meetingType: meeting.meetingType || (isAdmin ? "SCHOOL_PARENT_MEETING" : "REVIEW"),
      students: lockedStudents,
      startAt: toDateTimeLocal(meeting.startAt),
      endAt: toDateTimeLocal(meeting.endAt),
      platform: meeting.platform || "GOOGLE_MEET",
      meetingLink: meeting.meetingLink || "",
      agendaNotes: meeting.agendaNotes || "",
      objectives: meeting.objectives || "",
      reminderOption: meeting.reminderOption || "NONE",
      reviewLinks:
        meeting.meetingType === "REVIEW"
          ? (meeting.reviewLinks || []).map((link) => ({
              studentId: String(link.studentId?._id || link.studentId),
              iepPlanIds: Array.isArray(link.iepPlanIds) ? link.iepPlanIds.map((plan) => String(plan._id || plan)) : [],
            }))
          : [],
    });

    if (meeting.meetingType === "REVIEW" && lockedStudents[0]) {
      api
        .get(`/iep-plans/review-options?studentIds=${lockedStudents[0]}`)
        .then((response) => {
          setReviewOptions((current) => ({ ...current, ...(response.data.items || {}) }));
        })
        .catch((err) => {
          setError(safeMessage(err));
        });
    }

    setSelectedMeetingId(meeting._id);
    setEditingId(meeting._id);
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [isAdmin, isParent, selectedMeeting, user?._id]);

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

      const payload = buildPayload(meetingForm, user.role, editingId ? meetingForm.students : []);
      let savedMeeting;

      if (editingId) {
        const response = await api.put(`/meetings/${editingId}`, payload);
        savedMeeting = response.data;
      } else {
        const response = await api.post("/meetings", payload);
        savedMeeting = response.data;
      }

      resetForm();
      openListPage({
        success: editingId ? "Meeting updated." : "Meeting scheduled.",
        openMeetingId: savedMeeting?._id || "",
      });
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteMeeting(meeting = selectedMeeting) {
    if (!meeting) return;
    const canManageMeeting = !isParent && String(getMeetingCreatorId(meeting)) === String(user?._id);
    if (!canManageMeeting) return;
    if (!window.confirm(`Delete "${meeting.title}"?`)) return;

    setDeleting(true);
    setError("");
    setSuccess("");

    try {
      await api.delete(`/meetings/${meeting._id}`);
      setSuccess("Meeting deleted.");
      if (selectedMeetingId === meeting._id) {
        setSelectedMeetingId("");
        setSelectedMeeting(null);
      }
      if (editingId === meeting._id) {
        setEditingId("");
        resetForm();
      }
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

  async function handleDeleteRecording() {
    if (!selectedMeeting || !canAddRecording || !selectedMeeting.recordingUrl) return;
    if (!window.confirm("Delete this recording?")) return;

    setRecordingDeleting(true);
    setError("");
    setSuccess("");

    try {
      const response = await api.delete(`/meetings/${selectedMeeting._id}/recording`);
      setSelectedMeeting(response.data);
      setSuccess("Recording deleted.");
      setRecordingForm({ recordingUrl: "", recordingTitle: "", recordingNotes: "" });
      await loadMeetings();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setRecordingDeleting(false);
    }
  }

  const upcomingCount = meetings.filter((meeting) => meeting.listStatus === "UPCOMING").length;
  const completedCount = meetings.filter((meeting) => meeting.listStatus === "COMPLETED").length;

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow={user.role}
        title={isSchedulePage ? (editMeetingIdFromUrl ? "Update meeting" : "Schedule a meeting") : "Meeting list and follow-up"}
        subtitle={
          isParent
            ? "See your child-related meetings, schedule details, review links, and available recordings in one place."
            : isSchedulePage
              ? editMeetingIdFromUrl
                ? "Update the selected meeting here, then return to the meeting list."
                : "Create meetings in a dedicated scheduling page, then move to the meeting list to manage them."
              : "Review created meetings, open details, and manage follow-up actions from one place."
        }
        actions={
          isParent ? null : isSchedulePage ? (
            <Button variant="secondary" onClick={() => openListPage()}>
              Open meeting list
            </Button>
          ) : canCreate ? (
            <Button onClick={openCreatePage}>Schedule meeting</Button>
          ) : null
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Total meetings" value={meetings.length} hint="All meetings visible to your role." tone="sage" />
        <StatCard label="Upcoming" value={upcomingCount} hint="Sessions still ahead on the schedule." tone="sky" />
        <StatCard label="Completed" value={completedCount} hint="Finished meetings with possible recordings." tone="cream" />
      </div>

      {success ? <Notice tone="success">{success}</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}

      <div className="space-y-6">
        {canCreate && isSchedulePage ? (
          <Card className="bg-white/82">
            <SectionHeader
              eyebrow={editingId ? "Step 1 • Edit" : "Step 1 • Schedule"}
              title={editingId ? "Update meeting" : "Schedule a meeting"}
              subtitle={
                isAdmin
                  ? "Admin meetings target all students and linked parents through the existing backend behavior."
                  : meetingForm.meetingType === "REVIEW"
                    ? "Review meetings use one assigned student and one or more linked IEP plans."
                    : "Choose one or more assigned students for the meeting."
              }
              actions={editingId ? <Button variant="secondary" onClick={handleCancelEdit}>Cancel edit</Button> : null}
            />

            <form className="mt-6 space-y-6" onSubmit={handleSubmit}>
              <div className="grid gap-4">
                <Field label="Meeting title">
                  <Input
                    value={meetingForm.title}
                    onChange={(event) => setMeetingForm((current) => ({ ...current, title: event.target.value }))}
                    placeholder="Example: Term review meeting"
                    required
                  />
                </Field>

                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Meeting type">
                    <Select value={meetingForm.meetingType} onChange={(event) => handleMeetingTypeChange(event.target.value)}>
                      {meetingTypeOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                  </Field>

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
                </div>
              </div>

              {isAdmin ? (
                <div className="rounded-[24px] bg-[#f7f4ed] p-5 text-sm leading-6 text-slate-700">
                  This meeting will be created for all students and the linked parent audience supported by your backend.
                </div>
              ) : (
                <div className="space-y-3">
                  <Field
                    label={isTeacherReviewMeeting ? "Select one student" : "Select students"}
                    hint={
                      isTeacherReviewMeeting
                        ? "Review meetings use one student so related IEP plans can be linked."
                        : "Choose every assigned student who should be included."
                    }
                  >
                    <div className="grid gap-3 sm:grid-cols-2">
                      {students.map((student) => {
                        const selected = meetingForm.students.includes(String(student._id));
                        return (
                          <StudentPickerCard
                            key={student._id}
                            student={student}
                            selected={selected}
                            onClick={() =>
                              handleStudentSelection(
                                isTeacherReviewMeeting
                                  ? [String(student._id)]
                                  : selected
                                    ? meetingForm.students.filter((id) => id !== String(student._id))
                                    : [...meetingForm.students, String(student._id)]
                              )
                            }
                          />
                        );
                      })}
                    </div>
                  </Field>

                  {isTeacherReviewMeeting ? (
                    <div className="rounded-[24px] bg-[#f5fbfa] p-5">
                      <p className="text-sm font-semibold text-slate-800">Linked IEP plans</p>
                      <p className="mt-1 text-sm text-slate-600">
                        Select the plan or plans that should be part of this review meeting.
                      </p>
                      {reviewLoading ? (
                        <p className="mt-4 text-sm text-slate-500">Loading review-linked plans...</p>
                      ) : !selectedStudentId ? (
                        <p className="mt-4 text-sm text-slate-500">Choose a student to load review options.</p>
                      ) : reviewPlanOptions.length === 0 ? (
                        <p className="mt-4 text-sm text-slate-500">No review-ready IEP plans were found for this student.</p>
                      ) : (
                        <div className="mt-4 grid gap-3">
                          {reviewPlanOptions.map((plan) => {
                            const checked = meetingForm.reviewLinks[0]?.iepPlanIds?.includes(String(plan._id)) || false;
                            return (
                              <label
                                key={plan._id}
                                className="flex items-start gap-3 rounded-[22px] border border-[color:var(--line-strong)] bg-white/80 px-4 py-4"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={(event) =>
                                    handleReviewPlanSelection(
                                      event.target.checked
                                        ? [...(meetingForm.reviewLinks[0]?.iepPlanIds || []), String(plan._id)]
                                        : (meetingForm.reviewLinks[0]?.iepPlanIds || []).filter((id) => id !== String(plan._id))
                                    )
                                  }
                                  className="mt-1"
                                />
                                <span>
                                  <span className="block font-semibold text-slate-900">{plan.planTitle}</span>
                                  <span className="mt-1 block text-sm text-slate-600">
                                    {plan.academicYear} {plan.planStatus ? `| ${plan.planStatus}` : ""}
                                  </span>
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ) : null}
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Start date and time">
                  <Input
                    type="datetime-local"
                    value={meetingForm.startAt}
                    onChange={(event) => setMeetingForm((current) => ({ ...current, startAt: event.target.value }))}
                    required
                  />
                </Field>

                <Field label="End date and time">
                  <Input
                    type="datetime-local"
                    value={meetingForm.endAt}
                    onChange={(event) => setMeetingForm((current) => ({ ...current, endAt: event.target.value }))}
                    required
                  />
                </Field>
              </div>

                <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
                  <Field label="Meeting platform">
                    <Select
                      value={meetingForm.platform}
                      onChange={(event) => setMeetingForm((current) => ({ ...current, platform: event.target.value }))}
                    >
                    {PLATFORM_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                      ))}
                    </Select>
                  </Field>

                  <div className="rounded-[24px] bg-[#f8f6ef] p-5">
                    <div className="flex h-full flex-col gap-3 md:items-end md:justify-between">
                      <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">
                        Platform action
                      </p>
                      <Button variant="secondary" onClick={() => openPlatformWorkspace(meetingForm.platform)}>
                        {platformLaunchers[meetingForm.platform]?.label || "Open platform"}
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="rounded-[24px] bg-[#f8f6ef] p-5">
                  <div className="flex flex-col gap-3">
                    <p className="text-sm leading-6 text-slate-700">
                      {platformLaunchers[meetingForm.platform]?.help ||
                        "Create the meeting in your chosen platform, then paste the link below."}
                    </p>
                  </div>
                </div>

                <Field label="Meeting link" hint={platformHints[meetingForm.platform]}>
                  <Input
                    value={meetingForm.meetingLink}
                    onChange={(event) => setMeetingForm((current) => ({ ...current, meetingLink: event.target.value }))}
                    placeholder="https://..."
                  />
                </Field>

                <div className="grid gap-4 md:grid-cols-2">
                <Field label="Objectives">
                  <Textarea
                    rows={4}
                    value={meetingForm.objectives}
                    onChange={(event) => setMeetingForm((current) => ({ ...current, objectives: event.target.value }))}
                    placeholder="What should this meeting help clarify or achieve?"
                  />
                </Field>

                <Field label="Agenda notes">
                  <Textarea
                    rows={4}
                    value={meetingForm.agendaNotes}
                    onChange={(event) => setMeetingForm((current) => ({ ...current, agendaNotes: event.target.value }))}
                    placeholder="Add key topics, reminders, or follow-up notes."
                  />
                </Field>
              </div>

              <div className="flex flex-wrap gap-3">
                <Button type="submit" disabled={submitting}>
                  {submitting ? (editingId ? "Updating..." : "Scheduling...") : editingId ? "Update meeting" : "Schedule meeting"}
                </Button>
                {!editingId ? (
                  <Button variant="ghost" onClick={resetForm}>
                    Clear form
                  </Button>
                ) : null}
              </div>
            </form>
          </Card>
        ) : null}

        {isListPage ? <div className="space-y-6">
          <Card>
            <SectionHeader
              eyebrow={canCreate ? "Step 2 • Manage" : undefined}
              title="Meeting list"
              subtitle={
                isParent
                  ? "Only meetings connected to your child are shown here."
                  : "After scheduling, use view, edit, and delete actions to manage meetings."
              }
              actions={
                <Button variant="secondary" onClick={load} disabled={loading}>
                  {loading ? "Refreshing..." : "Refresh"}
                </Button>
              }
            />

            <div className="mt-6 grid gap-4 md:grid-cols-[1fr_190px_220px]">
              <Field label="Search">
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search by title, student, platform, or type"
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

            <div className="mt-6 space-y-4">
              {loading ? (
                <p className="text-sm text-slate-500">Loading meetings...</p>
              ) : filteredMeetings.length === 0 ? (
                <EmptyState
                  title="No meetings found"
                  text="Try adjusting the filters or schedule a new meeting to begin."
                  showIcon={false}
                />
              ) : (
                filteredMeetings.map((meeting) => {
                  const isSelected = selectedMeetingId === meeting._id;
                  const canManageMeeting = !isParent && String(getMeetingCreatorId(meeting)) === String(user?._id);
                  const canEditMeeting = canManageMeeting && !hasMeetingStarted(meeting);
                  return (
                    <div
                      key={meeting._id}
                      className={cls(
                        "rounded-[26px] border p-5 transition",
                        isSelected
                          ? "border-[color:var(--accent-deep)] bg-[color:var(--warm)] shadow-[0_14px_30px_rgba(108,138,228,0.14)]"
                          : "border-[color:var(--line-strong)] bg-white/78 hover:bg-white"
                      )}
                    >
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="min-w-0 flex-1">
                          <p className="text-lg font-bold text-slate-900">{meeting.title}</p>
                          <p className="mt-1 text-sm text-slate-600">{getMeetingTypeLabel(meeting.meetingType)}</p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <Badge tone={meeting.listStatus === "UPCOMING" ? "green" : "slate"}>{meeting.listStatus}</Badge>
                            <Badge tone="blue">{getPlatformLabel(meeting.platform)}</Badge>
                            {canManageMeeting ? <Badge tone="orange">Manageable</Badge> : null}
                            {!canEditMeeting && canManageMeeting ? <Badge tone="slate">Edit locked</Badge> : null}
                          </div>
                          <div className="mt-4 grid gap-2 text-sm text-slate-600 md:grid-cols-2">
                            <p>{formatDateTime(meeting.startAt)}</p>
                            <p>{getStudentNames(meeting)}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2 lg:w-auto lg:justify-end">
                          <Button
                            variant={isSelected ? "accent" : "secondary"}
                            className="min-w-[96px]"
                            onClick={() => handleViewMeeting(meeting._id)}
                          >
                            {isSelected ? "Hide" : "View"}
                          </Button>
                          {canManageMeeting ? (
                            <Button
                              variant="secondary"
                              className="min-w-[96px]"
                              disabled={!canEditMeeting}
                              onClick={() => openEditPage(meeting._id)}
                            >
                              Edit
                            </Button>
                          ) : null}
                          {canManageMeeting ? (
                            <Button
                              variant="danger"
                              className="min-w-[96px]"
                              onClick={() => handleDeleteMeeting(meeting)}
                              disabled={deleting}
                            >
                              {deleting && selectedMeetingId === meeting._id ? "Deleting..." : "Delete"}
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>
          {selectedMeetingId ? (
          <Card className="bg-white/82">
            <SectionHeader
              eyebrow="Step 3 • Details"
              title="Meeting details"
              subtitle="Review the selected meeting schedule, participants, links, and recording details."
            />

            {detailLoading ? (
              <p className="mt-6 text-sm text-slate-500">Loading meeting details...</p>
            ) : !selectedMeeting ? (
              <div className="mt-6">
                <EmptyState
                  title="Select a meeting"
                  text="Choose an item from the meeting list to see the full schedule and available actions."
                  showIcon={false}
                />
              </div>
            ) : (
              <div className="mt-6 space-y-5">
                <div className="rounded-[26px] bg-[#f8f6ef] p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="section-title text-2xl font-bold text-slate-900">{selectedMeeting.title}</p>
                      <p className="mt-2 text-sm text-slate-600">
                        {getMeetingTypeLabel(selectedMeeting.meetingType)} | {getPlatformLabel(selectedMeeting.platform)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge tone={selectedMeeting.listStatus === "UPCOMING" ? "green" : "slate"}>{selectedMeeting.listStatus}</Badge>
                      {selectedMeeting.googleEventLink ? <Badge tone="blue">Calendar synced</Badge> : null}
                      {selectedMeeting.recordingUrl ? <Badge tone="orange">Recording ready</Badge> : null}
                      {!canEditSelectedMeeting && canManageSelectedMeeting ? <Badge tone="slate">Edit locked</Badge> : null}
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-[24px] bg-white/78 p-5">
                    <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Schedule</p>
                    <p className="mt-3 text-sm text-slate-700">Start: {formatDateTime(selectedMeeting.startAt)}</p>
                    <p className="mt-2 text-sm text-slate-700">End: {formatDateTime(selectedMeeting.endAt)}</p>
                    <p className="mt-2 text-sm text-slate-700">Reminder: {getReminderLabel(selectedMeeting.reminderOption)}</p>
                  </div>
                  <div className="rounded-[24px] bg-white/78 p-5">
                    <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Participants</p>
                    <p className="mt-3 text-sm text-slate-700">Students: {getStudentNames(selectedMeeting)}</p>
                    <p className="mt-2 text-sm text-slate-700">Parents: {getParentNames(selectedMeeting)}</p>
                    <p className="mt-2 text-sm text-slate-700">
                      Creator: {selectedMeeting.createdBy?.fullName || selectedMeeting.createdBy?.email || "Unknown user"}
                    </p>
                  </div>
                </div>

                {(selectedMeeting.objectives || selectedMeeting.agendaNotes) ? (
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-[24px] bg-white/78 p-5">
                      <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Objectives</p>
                      <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                        {selectedMeeting.objectives || "No objectives added."}
                      </p>
                    </div>
                    <div className="rounded-[24px] bg-white/78 p-5">
                      <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Agenda notes</p>
                      <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                        {selectedMeeting.agendaNotes || "No agenda notes added."}
                      </p>
                    </div>
                  </div>
                ) : null}

                <div className="rounded-[24px] bg-white/78 p-5">
                    <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Links</p>
                    <div className="mt-4 flex flex-wrap gap-3">
                      {selectedMeeting.meetingLink ? (
                        isMeetingLinkOpenable ? (
                          <a
                            href={selectedMeeting.meetingLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center justify-center rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-900 shadow-[0_10px_22px_rgba(111,110,92,0.08)]"
                          >
                            Open meeting link
                          </a>
                        ) : (
                          <span className="inline-flex cursor-not-allowed items-center justify-center rounded-full bg-slate-100 px-5 py-3 text-sm font-semibold text-slate-400 shadow-[0_10px_22px_rgba(111,110,92,0.04)]">
                            Open meeting link
                          </span>
                        )
                      ) : (
                        <span className="text-sm text-slate-500">No meeting link attached.</span>
                      )}
                    {selectedMeeting.googleEventLink ? (
                      <a
                        href={selectedMeeting.googleEventLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-900 shadow-[0_10px_22px_rgba(111,110,92,0.08)]"
                      >
                        Open calendar event
                      </a>
                    ) : null}
                    {selectedMeeting.recordingUrl ? (
                      <a
                        href={selectedMeeting.recordingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center rounded-full bg-[color:var(--brand)] px-5 py-3 text-sm font-semibold text-slate-900 shadow-[0_10px_22px_rgba(111,110,92,0.08)]"
                      >
                        Watch recording
                      </a>
                    ) : null}
                  </div>
                </div>

                {selectedMeeting.meetingType === "REVIEW" ? (
                  <div className="rounded-[24px] bg-white/78 p-5">
                    <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Linked review plans</p>
                    <div className="mt-4 space-y-3">
                      {(selectedMeeting.reviewLinks || []).length === 0 ? (
                        <p className="text-sm text-slate-500">No review-linked plans were attached to this meeting.</p>
                      ) : (
                        selectedMeeting.reviewLinks.map((link) => (
                          <div key={String(link.studentId?._id || link.studentId)} className="rounded-[20px] bg-white p-4">
                            <p className="font-semibold text-slate-900">{link.studentId?.fullName || "Selected student"}</p>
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
                  <div className="rounded-[24px] bg-white/78 p-5">
                    <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Recording</p>
                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      Completed meetings can store a parent-safe recording link and summary notes.
                    </p>
                    {selectedMeeting.recordingUrl ? (
                      <div className="mt-4 rounded-[20px] bg-white p-4">
                        <p className="font-semibold text-slate-900">{selectedMeeting.recordingTitle || "Session recording"}</p>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                          {selectedMeeting.recordingNotes || "No recording notes added."}
                        </p>
                        <p className="mt-3 text-xs text-slate-500">Added at {formatDateTime(selectedMeeting.recordingAddedAt)}</p>
                      </div>
                    ) : null}

                    {canAddRecording ? (
                      <form className="mt-5 space-y-4" onSubmit={handleRecordingSubmit}>
                        <Field label="Recording link">
                          <Input
                            value={recordingForm.recordingUrl}
                            onChange={(event) => setRecordingForm((current) => ({ ...current, recordingUrl: event.target.value }))}
                            placeholder="https://youtube.com/..."
                            required
                          />
                        </Field>
                        <Field label="Recording title">
                          <Input
                            value={recordingForm.recordingTitle}
                            onChange={(event) => setRecordingForm((current) => ({ ...current, recordingTitle: event.target.value }))}
                          />
                        </Field>
                        <Field label="Recording notes">
                          <Textarea
                            rows={3}
                            value={recordingForm.recordingNotes}
                            onChange={(event) => setRecordingForm((current) => ({ ...current, recordingNotes: event.target.value }))}
                          />
                        </Field>
                        <div className="flex flex-wrap gap-3">
                          <Button type="submit" disabled={recordingSubmitting || recordingDeleting}>
                            {recordingSubmitting
                              ? selectedMeeting.recordingUrl
                                ? "Updating recording..."
                                : "Adding recording..."
                              : selectedMeeting.recordingUrl
                                ? "Update recording"
                                : "Add recording link"}
                          </Button>
                          {selectedMeeting.recordingUrl ? (
                            <Button
                              type="button"
                              variant="danger"
                              disabled={recordingSubmitting || recordingDeleting}
                              onClick={handleDeleteRecording}
                            >
                              {recordingDeleting ? "Deleting recording..." : "Delete recording"}
                            </Button>
                          ) : null}
                        </div>
                      </form>
                    ) : null}
                  </div>
                ) : null}
              </div>
            )}
          </Card>
          ) : null}
        </div> : null}
      </div>
    </div>
  );
}
