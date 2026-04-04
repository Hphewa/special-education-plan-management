import { useEffect, useState } from "react";
import { Badge, Button, Card, EmptyState, Field, Input, SectionHeader, Textarea } from "../../components/ui.jsx";
import { formatDateTime, safeMessage } from "../../lib/utils.js";
import {
  addMeetingRecording,
  deleteMeetingRecording,
  getMeetingTypeLabel,
  getParentNames,
  getPlatformLabel,
  getReminderLabel,
  getStudentNames,
} from "./meetingShared.js";

export default function MeetingDetailsPanel({
  meeting,
  detailLoading,
  canManageMeeting,
  canEditMeeting,
  onRefreshMeetings,
}) {
  const [recordingForm, setRecordingForm] = useState({
    recordingUrl: "",
    recordingTitle: "",
    recordingNotes: "",
  });
  const [recordingSubmitting, setRecordingSubmitting] = useState(false);
  const [recordingDeleting, setRecordingDeleting] = useState(false);
  const [error, setError] = useState("");
  const [selectedMeeting, setSelectedMeeting] = useState(meeting);

  useEffect(() => {
    setSelectedMeeting(meeting);
  }, [meeting]);

  const currentMeeting = meeting?._id === selectedMeeting?._id ? selectedMeeting : meeting;

  const canAddRecording = canManageMeeting && currentMeeting?.listStatus === "COMPLETED";
  const isMeetingLinkOpenable = (() => {
    if (!currentMeeting?.meetingLink) return false;
    const now = new Date();
    const start = new Date(currentMeeting.startAt);
    const end = new Date(currentMeeting.endAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return false;
    return now >= start && now < end;
  })();

  async function handleRecordingSubmit(event) {
    event.preventDefault();
    if (!currentMeeting || !canAddRecording) return;

    setRecordingSubmitting(true);
    setError("");
    try {
      const updated = await addMeetingRecording(currentMeeting._id, {
        recordingUrl: recordingForm.recordingUrl.trim(),
        recordingTitle: recordingForm.recordingTitle.trim(),
        recordingNotes: recordingForm.recordingNotes.trim(),
      });
      setSelectedMeeting(updated);
      setRecordingForm({ recordingUrl: "", recordingTitle: "", recordingNotes: "" });
      await onRefreshMeetings?.();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setRecordingSubmitting(false);
    }
  }

  async function handleDeleteRecording() {
    if (!currentMeeting?.recordingUrl || !canAddRecording) return;
    if (!window.confirm("Delete this recording?")) return;

    setRecordingDeleting(true);
    setError("");
    try {
      const updated = await deleteMeetingRecording(currentMeeting._id);
      setSelectedMeeting(updated);
      setRecordingForm({ recordingUrl: "", recordingTitle: "", recordingNotes: "" });
      await onRefreshMeetings?.();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setRecordingDeleting(false);
    }
  }

  return (
    <Card className="bg-white/82">
      <SectionHeader
        eyebrow="Meeting details"
        title="Selected meeting"
        subtitle="Review the selected meeting schedule, participants, links, and recording details."
      />

      {detailLoading ? (
        <p className="mt-6 text-sm text-slate-500">Loading meeting details...</p>
      ) : !currentMeeting ? (
        <div className="mt-6">
          <EmptyState
            title="Select a meeting"
            text="Choose an item from the meeting list to see the full schedule and available actions."
            showIcon={false}
          />
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {error ? <p className="text-sm text-red-600">{error}</p> : null}

          <div className="rounded-[26px] bg-[#f8f6ef] p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="section-title text-2xl font-bold text-slate-900">{currentMeeting.title}</p>
                <p className="mt-2 text-sm text-slate-600">
                  {getMeetingTypeLabel(currentMeeting.meetingType)} | {getPlatformLabel(currentMeeting.platform)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge tone={currentMeeting.listStatus === "UPCOMING" ? "green" : "slate"}>
                  {currentMeeting.listStatus}
                </Badge>
                {currentMeeting.googleEventLink ? <Badge tone="blue">Calendar synced</Badge> : null}
                {currentMeeting.recordingUrl ? <Badge tone="orange">Recording ready</Badge> : null}
                {!canEditMeeting && canManageMeeting ? <Badge tone="slate">Edit locked</Badge> : null}
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-[24px] bg-white/78 p-5">
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Schedule</p>
              <p className="mt-3 text-sm text-slate-700">Start: {formatDateTime(currentMeeting.startAt)}</p>
              <p className="mt-2 text-sm text-slate-700">End: {formatDateTime(currentMeeting.endAt)}</p>
              <p className="mt-2 text-sm text-slate-700">Reminder: {getReminderLabel(currentMeeting.reminderOption)}</p>
            </div>
            <div className="rounded-[24px] bg-white/78 p-5">
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Participants</p>
              <p className="mt-3 text-sm text-slate-700">Students: {getStudentNames(currentMeeting)}</p>
              <p className="mt-2 text-sm text-slate-700">Parents: {getParentNames(currentMeeting)}</p>
              <p className="mt-2 text-sm text-slate-700">
                Creator: {currentMeeting.createdBy?.fullName || currentMeeting.createdBy?.email || "Unknown user"}
              </p>
            </div>
          </div>

          {(currentMeeting.objectives || currentMeeting.agendaNotes) ? (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-[24px] bg-white/78 p-5">
                <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Objectives</p>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                  {currentMeeting.objectives || "No objectives added."}
                </p>
              </div>
              <div className="rounded-[24px] bg-white/78 p-5">
                <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Agenda notes</p>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                  {currentMeeting.agendaNotes || "No agenda notes added."}
                </p>
              </div>
            </div>
          ) : null}

          <div className="rounded-[24px] bg-white/78 p-5">
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Links</p>
            <div className="mt-4 flex flex-wrap gap-3">
              {currentMeeting.meetingLink ? (
                isMeetingLinkOpenable ? (
                  <a
                    href={currentMeeting.meetingLink}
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
              {currentMeeting.googleEventLink ? (
                <a
                  href={currentMeeting.googleEventLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-900 shadow-[0_10px_22px_rgba(111,110,92,0.08)]"
                >
                  Open calendar event
                </a>
              ) : null}
              {currentMeeting.recordingUrl ? (
                <a
                  href={currentMeeting.recordingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center rounded-full bg-[color:var(--brand)] px-5 py-3 text-sm font-semibold text-slate-900 shadow-[0_10px_22px_rgba(111,110,92,0.08)]"
                >
                  Watch recording
                </a>
              ) : null}
            </div>
          </div>

          {currentMeeting.meetingType === "REVIEW" ? (
            <div className="rounded-[24px] bg-white/78 p-5">
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Linked review plans</p>
              <div className="mt-4 space-y-3">
                {(currentMeeting.reviewLinks || []).length === 0 ? (
                  <p className="text-sm text-slate-500">No review-linked plans were attached to this meeting.</p>
                ) : (
                  currentMeeting.reviewLinks.map((link) => (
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

          {(currentMeeting.recordingUrl || canAddRecording) ? (
            <div className="rounded-[24px] bg-white/78 p-5">
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-slate-500">Recording</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Completed meetings can store a parent-safe recording link and summary notes.
              </p>
              {currentMeeting.recordingUrl ? (
                <div className="mt-4 rounded-[20px] bg-white p-4">
                  <p className="font-semibold text-slate-900">{currentMeeting.recordingTitle || "Session recording"}</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                    {currentMeeting.recordingNotes || "No recording notes added."}
                  </p>
                  <p className="mt-3 text-xs text-slate-500">Added at {formatDateTime(currentMeeting.recordingAddedAt)}</p>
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
                        ? currentMeeting.recordingUrl
                          ? "Updating recording..."
                          : "Adding recording..."
                        : currentMeeting.recordingUrl
                          ? "Update recording"
                          : "Add recording link"}
                    </Button>
                    {currentMeeting.recordingUrl ? (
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
  );
}
