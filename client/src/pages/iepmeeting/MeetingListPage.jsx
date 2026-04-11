import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../context/useAuth.jsx";
import { Badge, Button, Card, EmptyState, Field, Input, Notice, PageIntro, SectionHeader, Select, StatCard } from "../../components/ui.jsx";
import { cls, safeMessage } from "../../lib/utils.js";
import MeetingDetailsPanel from "./MeetingDetailsPanel.jsx";
import {
  deleteMeeting,
  fetchMeeting,
  fetchMeetings,
  getMeetingCreatorId,
  getMeetingTypeFilterOptions,
  getMeetingTypeLabel,
  getPlatformLabel,
  getStudentNames,
  hasMeetingStarted,
  meetingMatchesQuery,
} from "./meetingShared.js";

export default function MeetingListPage() {
  const { user } = useAuth();
  const location = useLocation();
  const isParent = user.role === "PARENT";
  const canCreate = user.role === "ADMIN" || user.role === "TEACHER";
  const [meetings, setMeetings] = useState([]);
  const [selectedMeetingId, setSelectedMeetingId] = useState("");
  const [selectedMeeting, setSelectedMeeting] = useState(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const meetingTypeFilterOptions = getMeetingTypeFilterOptions(user.role);

  const loadMeetings = useCallback(async () => {
    setLoading(true);
    try {
      const items = await fetchMeetings(isParent);
      setMeetings(items);
      setError("");
      return items;
    } catch (err) {
      setError(safeMessage(err));
      return [];
    } finally {
      setLoading(false);
    }
  }, [isParent]);

  useEffect(() => {
    loadMeetings();
  }, [loadMeetings]);

  useEffect(() => {
    const state = location.state;
    if (!state) return;
    if (state.success) setSuccess(state.success);
    if (state.openMeetingId) setSelectedMeetingId(state.openMeetingId);
  }, [location.state]);

  useEffect(() => {
    if (!selectedMeetingId) {
      setSelectedMeeting(null);
      return;
    }

    let active = true;
    setDetailLoading(true);
    fetchMeeting(selectedMeetingId)
      .then((item) => {
        if (active) setSelectedMeeting(item);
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
  }, [selectedMeetingId]);

  const filteredMeetings = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return meetings.filter((meeting) => {
      const matchesStatus = statusFilter === "ALL" || meeting.listStatus === statusFilter;
      const matchesType = typeFilter === "ALL" || meeting.meetingType === typeFilter;
      return matchesStatus && matchesType && meetingMatchesQuery(meeting, normalizedQuery);
    });
  }, [meetings, query, statusFilter, typeFilter]);

  async function handleDeleteMeeting(meeting) {
    if (!meeting) return;
    if (!window.confirm(`Delete "${meeting.title}"?`)) return;

    setDeletingId(meeting._id);
    setError("");
    setSuccess("");
    try {
      const response = await deleteMeeting(meeting._id);
      setSuccess(
        response?.syncMessage ||
          "Meeting deleted. Calendar and email updates will continue in the background."
      );
      if (selectedMeetingId === meeting._id) {
        setSelectedMeetingId("");
        setSelectedMeeting(null);
      }
      await loadMeetings();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setDeletingId("");
    }
  }

  const upcomingCount = meetings.filter((meeting) => meeting.listStatus === "UPCOMING").length;
  const completedCount = meetings.filter((meeting) => meeting.listStatus === "COMPLETED").length;
  const canManageSelectedMeeting =
    !isParent &&
    selectedMeeting &&
    String(getMeetingCreatorId(selectedMeeting)) === String(user?._id);
  const canEditSelectedMeeting = canManageSelectedMeeting && !hasMeetingStarted(selectedMeeting);

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow={user.role}
        title="Meeting list and follow-up"
        subtitle={
          isParent
            ? "See your child-related meetings, schedule details, review links, and available recordings in one place."
            : "Review created meetings, open details, and manage follow-up actions from one place."
        }
        actions={
          canCreate ? (
            <Link to="/meetings/new">
              <Button>Schedule meeting</Button>
            </Link>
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

      <Card>
        <SectionHeader
          eyebrow={canCreate ? "Manage meetings" : "Meetings"}
          title="Meeting list"
          subtitle={
            isParent
              ? "Only meetings connected to your child are shown here."
              : "Use view, edit, and delete actions to manage meetings."
          }
          actions={
            <Button variant="secondary" onClick={loadMeetings} disabled={loading}>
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
            <EmptyState title="No meetings found" text="Try adjusting the filters or schedule a new meeting to begin." showIcon={false} />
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
                        <p>{meeting.startAt ? new Date(meeting.startAt).toLocaleString() : ""}</p>
                        <p>{getStudentNames(meeting)}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 lg:w-auto lg:justify-end">
                      <Button
                        variant={isSelected ? "accent" : "secondary"}
                        className="min-w-[96px]"
                        onClick={() => setSelectedMeetingId((current) => (current === meeting._id ? "" : meeting._id))}
                      >
                        {isSelected ? "Hide" : "View"}
                      </Button>
                      {canManageMeeting ? (
                        <Link to={`/meetings/${meeting._id}/edit`}>
                          <Button variant="secondary" className="min-w-[96px]" disabled={!canEditMeeting}>
                            Edit
                          </Button>
                        </Link>
                      ) : null}
                      {canManageMeeting ? (
                        <Button
                          variant="danger"
                          className="min-w-[96px]"
                          onClick={() => handleDeleteMeeting(meeting)}
                          disabled={Boolean(deletingId)}
                        >
                          {deletingId === meeting._id ? "Deleting..." : "Delete"}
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
        <MeetingDetailsPanel
          meeting={selectedMeeting}
          detailLoading={detailLoading}
          canManageMeeting={canManageSelectedMeeting}
          canEditMeeting={canEditSelectedMeeting}
          onRefreshMeetings={loadMeetings}
        />
      ) : null}
    </div>
  );
}
