import {
  Button,
  Card,
  Field,
  Input,
  Notice,
  SectionHeader,
  Select,
  Textarea,
} from "../../components/ui.jsx";
import { cls } from "../../lib/utils.js";
import {
  PLATFORM_OPTIONS,
  REMINDER_OPTIONS,
  platformHints,
  platformLaunchers,
  extractReviewPlanIds,
  openPlatformWorkspace,
} from "./meetingShared.js";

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

export default function MeetingForm({
  role,
  form,
  setForm,
  students,
  reviewOptions,
  reviewLoading,
  meetingTypeOptions,
  submitting,
  submitLabel,
  error,
  mode = "create",
  onSubmit,
  onCancel,
}) {
  const isAdmin = role === "ADMIN";
  const isTeacherReviewMeeting = role === "TEACHER" && form.meetingType === "REVIEW";
  const selectedStudentId = form.students[0] || "";
  const reviewPlanOptions = selectedStudentId ? reviewOptions[selectedStudentId] || [] : [];

  function handleMeetingTypeChange(value) {
    setForm((current) => ({
      ...current,
      meetingType: value,
      students: value === "REVIEW" && current.students.length > 1 ? current.students.slice(0, 1) : current.students,
      reviewLinks: value === "REVIEW" ? current.reviewLinks : [],
    }));
  }

  function handleStudentSelection(selectedIds) {
    if (form.meetingType === "REVIEW") {
      const nextStudentId = selectedIds[0] || "";
      setForm((current) => ({
        ...current,
        students: nextStudentId ? [nextStudentId] : [],
        reviewLinks: nextStudentId
          ? [{ studentId: nextStudentId, iepPlanIds: extractReviewPlanIds(current.reviewLinks, nextStudentId) }]
          : [],
      }));
      return;
    }

    setForm((current) => ({ ...current, students: selectedIds, reviewLinks: [] }));
  }

  function handleReviewPlanSelection(planIds) {
    if (!selectedStudentId) return;
    setForm((current) => ({
      ...current,
      reviewLinks: [{ studentId: selectedStudentId, iepPlanIds: planIds }],
    }));
  }

  function handleClear() {
    setForm((current) => ({
      ...current,
      title: "",
      students: [],
      startAt: "",
      endAt: "",
      meetingLink: "",
      agendaNotes: "",
      objectives: "",
      reminderOption: "NONE",
      reviewLinks: [],
    }));
  }

  return (
    <Card className="bg-white/82">
      <SectionHeader
        eyebrow={mode === "edit" ? "Edit meeting" : "Create meeting"}
        title={mode === "edit" ? "Update meeting" : "Schedule a meeting"}
        subtitle={
          isAdmin
            ? "Admin meetings target all students and linked parents through the existing backend behavior."
            : form.meetingType === "REVIEW"
              ? "Review meetings use one assigned student and one or more linked IEP plans."
              : "Choose one or more assigned students for the meeting."
        }
        actions={onCancel || null}
      />

      {error ? <Notice tone="error" className="mt-6">{error}</Notice> : null}

      <form className="mt-6 space-y-6" onSubmit={onSubmit}>
        <div className="grid gap-4">
          <Field label="Meeting title">
            <Input
              value={form.title}
              onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
              placeholder="Example: Term review meeting"
              required
            />
          </Field>

          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Meeting type">
              <Select value={form.meetingType} onChange={(event) => handleMeetingTypeChange(event.target.value)}>
                {meetingTypeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Reminder">
              <Select
                value={form.reminderOption}
                onChange={(event) => setForm((current) => ({ ...current, reminderOption: event.target.value }))}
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
                  const selected = form.students.includes(String(student._id));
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
                              ? form.students.filter((id) => id !== String(student._id))
                              : [...form.students, String(student._id)]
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
                      const checked = form.reviewLinks[0]?.iepPlanIds?.includes(String(plan._id)) || false;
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
                                  ? [...(form.reviewLinks[0]?.iepPlanIds || []), String(plan._id)]
                                  : (form.reviewLinks[0]?.iepPlanIds || []).filter((id) => id !== String(plan._id))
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
              value={form.startAt}
              onChange={(event) => setForm((current) => ({ ...current, startAt: event.target.value }))}
              required
            />
          </Field>

          <Field label="End date and time">
            <Input
              type="datetime-local"
              value={form.endAt}
              onChange={(event) => setForm((current) => ({ ...current, endAt: event.target.value }))}
              required
            />
          </Field>
        </div>

        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <Field label="Meeting platform">
            <Select
              value={form.platform}
              onChange={(event) => setForm((current) => ({ ...current, platform: event.target.value }))}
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
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Platform action</p>
              <Button type="button" variant="secondary" onClick={() => openPlatformWorkspace(form.platform)}>
                {platformLaunchers[form.platform]?.label || "Open platform"}
              </Button>
            </div>
          </div>
        </div>

        <div className="rounded-[24px] bg-[#f8f6ef] p-5">
          <p className="text-sm leading-6 text-slate-700">
            {platformLaunchers[form.platform]?.help ||
              "Create the meeting in your chosen platform, then paste the link below."}
          </p>
        </div>

        <Field label="Meeting link" hint={platformHints[form.platform]}>
          <Input
            value={form.meetingLink}
            onChange={(event) => setForm((current) => ({ ...current, meetingLink: event.target.value }))}
            placeholder="https://..."
          />
        </Field>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Objectives">
            <Textarea
              rows={4}
              value={form.objectives}
              onChange={(event) => setForm((current) => ({ ...current, objectives: event.target.value }))}
              placeholder="What should this meeting help clarify or achieve?"
            />
          </Field>

          <Field label="Agenda notes">
            <Textarea
              rows={4}
              value={form.agendaNotes}
              onChange={(event) => setForm((current) => ({ ...current, agendaNotes: event.target.value }))}
              placeholder="Add key topics, reminders, or follow-up notes."
            />
          </Field>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={submitting}>
            {submitting ? (mode === "edit" ? "Updating..." : "Scheduling...") : submitLabel}
          </Button>
          {mode === "create" ? (
            <Button type="button" variant="ghost" onClick={handleClear}>
              Clear form
            </Button>
          ) : null}
        </div>
      </form>
    </Card>
  );
}
