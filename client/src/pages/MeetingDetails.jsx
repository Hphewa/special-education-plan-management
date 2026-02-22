import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import http from "../api/http";
import { useAuth } from "../auth/AuthContext";

const typeLabel = {
  REVIEW: "Review",
  THERAPY: "Therapy",
  ONLINE_TEACHING: "Online Teaching",
  PARENT_CONSULTATION: "Parent Consultation",
};

// ✅ FIX helpers: convert ISO <-> datetime-local WITHOUT UTC shift
const toLocalDateTimeInputValue = (isoString) => {
  if (!isoString) return "";
  const d = new Date(isoString);
  // shift date by timezone offset so the input shows local time
  const tzOffset = d.getTimezoneOffset() * 60000;
  const local = new Date(d.getTime() - tzOffset);
  return local.toISOString().slice(0, 16);
};

const fromLocalDateTimeInputToISO = (localValue) => {
  if (!localValue) return "";
  // localValue like "2026-02-20T13:30"
  const d = new Date(localValue);
  return d.toISOString(); // store as ISO UTC (same as your existing logic)
};

export default function MeetingDetails() {
  const { user } = useAuth();
  const { id } = useParams();
  const nav = useNavigate();

  const [meeting, setMeeting] = useState(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  const canManage = user?.role === "ADMIN" || user?.role === "TEACHER";

  const [edit, setEdit] = useState({
    title: "",
    meetingType: "REVIEW",
    objectives: "",
    startAt: "",
    endAt: "",
    platform: "ZOOM",
    meetingLink: "",
    agendaNotes: "",
    reminderOption: "NONE",
  });

  const load = async () => {
    setErr("");
    setLoading(true);
    try {
      const res = await http.get(`/api/meetings/${id}`);
      setMeeting(res.data);

      const m = res.data;
      setEdit({
        title: m.title || "",
        meetingType: m.meetingType || "REVIEW",
        objectives: m.objectives || "",
        startAt: m.startAt || "",
        endAt: m.endAt || "",
        platform: m.platform || "ZOOM",
        meetingLink: m.meetingLink || "",
        agendaNotes: m.agendaNotes || "",
        reminderOption: m.reminderOption || "NONE",
      });
    } catch (e) {
      setErr(e?.response?.data?.message || "Failed to load meeting");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line
  }, [id]);

  const start = useMemo(() => (meeting?.startAt ? new Date(meeting.startAt) : null), [meeting]);
  const end = useMemo(() => (meeting?.endAt ? new Date(meeting.endAt) : null), [meeting]);

  const update = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      await http.put(`/api/meetings/${id}`, {
        title: edit.title,
        meetingType: edit.meetingType,
        objectives: edit.objectives,
        startAt: edit.startAt,
        endAt: edit.endAt,
        platform: edit.platform,
        meetingLink: edit.meetingLink,
        agendaNotes: edit.agendaNotes,
        reminderOption: edit.reminderOption,
      });
      await load();
    } catch (e2) {
      setErr(e2?.response?.data?.message || "Update failed");
    }
  };

  const cancelMeeting = async () => {
    const reason = prompt("Enter cancel reason:");
    if (!reason) return;

    setErr("");
    try {
      await http.patch(`/api/meetings/${id}/cancel`, { cancelReason: reason });
      await load();
    } catch (e) {
      setErr(e?.response?.data?.message || "Cancel failed");
    }
  };

  const del = async () => {
    const ok = confirm("Are you sure you want to delete this meeting?");
    if (!ok) return;

    setErr("");
    try {
      await http.delete(`/api/meetings/${id}`);
      nav("/meetings");
    } catch (e) {
      setErr(e?.response?.data?.message || "Delete failed");
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="bg-white border rounded-xl p-5">
          <p className="text-sm text-slate-500">Loading...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="bg-white border rounded-xl p-5">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h2 className="text-lg font-semibold">{meeting?.title}</h2>
              <p className="text-sm text-slate-500">
                {typeLabel[meeting?.meetingType] || meeting?.meetingType} •{" "}
                <span className="border px-2 py-0.5 rounded text-xs">{meeting?.listStatus}</span>
              </p>
            </div>

            <div className="flex gap-2">
              <Link
                to="/meetings"
                className="text-sm border px-3 py-1.5 rounded-lg hover:bg-slate-50"
              >
                Back
              </Link>

              {canManage && meeting?.listStatus !== "CANCELLED" && (
                <button
                  onClick={cancelMeeting}
                  className="text-sm border px-3 py-1.5 rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
              )}

              {canManage && (
                <button
                  onClick={del}
                  className="text-sm bg-red-600 text-white px-3 py-1.5 rounded-lg"
                >
                  Delete
                </button>
              )}
            </div>
          </div>

          {err && (
            <div className="mt-4 text-sm bg-red-50 text-red-700 p-3 rounded-lg">
              {err}
            </div>
          )}

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <div className="border rounded-xl p-3">
              <p className="text-slate-500 text-xs">Date</p>
              <p className="font-medium">{start?.toLocaleDateString()}</p>
            </div>

            <div className="border rounded-xl p-3">
              <p className="text-slate-500 text-xs">Time</p>
              <p className="font-medium">
                {start?.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} -{" "}
                {end?.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>

            <div className="border rounded-xl p-3">
              <p className="text-slate-500 text-xs">Platform</p>
              <p className="font-medium">{meeting?.platform}</p>
            </div>

            <div className="border rounded-xl p-3">
              <p className="text-slate-500 text-xs">Reminder</p>
              <p className="font-medium">{meeting?.reminderOption}</p>
            </div>

            <div className="border rounded-xl p-3 md:col-span-2">
              <p className="text-slate-500 text-xs">Meeting Link</p>
              {meeting?.meetingLink ? (
                <a
                  className="text-blue-600 break-all"
                  href={meeting.meetingLink}
                  target="_blank"
                  rel="noreferrer"
                >
                  {meeting.meetingLink}
                </a>
              ) : (
                <p className="text-slate-500">No link</p>
              )}
            </div>

            <div className="border rounded-xl p-3 md:col-span-2">
              <p className="text-slate-500 text-xs">Objectives</p>
              <p className="text-slate-700 whitespace-pre-wrap">{meeting?.objectives || "-"}</p>
            </div>

            <div className="border rounded-xl p-3 md:col-span-2">
              <p className="text-slate-500 text-xs">Agenda / Notes</p>
              <p className="text-slate-700 whitespace-pre-wrap">{meeting?.agendaNotes || "-"}</p>
            </div>

            {meeting?.status === "CANCELLED" && (
              <div className="border rounded-xl p-3 md:col-span-2 bg-red-50">
                <p className="text-red-700 text-xs font-medium">Cancelled</p>
                <p className="text-red-700">{meeting?.cancelReason || "No reason"}</p>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white border rounded-xl p-5">
          <h3 className="font-semibold">Participants Preview</h3>

          <div className="mt-3 space-y-3">
            {(meeting?.participantsPreview || []).map((p, idx) => (
              <div key={idx} className="border rounded-xl p-4 text-sm">
                <p className="font-semibold">
                  Student: {p.student?.fullName}{" "}
                  <span className="text-slate-500">({p.student?.studentCode})</span>
                </p>

                <p className="text-slate-600 mt-1">
                  Parent: {p.parent?.fullName || "N/A"} • {p.parent?.phone || "-"}
                </p>

                <p className="text-slate-600">
                  Teacher: {p.teacher?.fullName || "N/A"} • {p.teacher?.email || "-"}
                </p>
              </div>
            ))}

            {(meeting?.participantsPreview || []).length === 0 && (
              <p className="text-sm text-slate-500">No participants preview available.</p>
            )}
          </div>
        </div>

        {canManage && meeting?.listStatus !== "CANCELLED" && (
          <div className="bg-white border rounded-xl p-5">
            <h3 className="font-semibold">Update Meeting</h3>

            <form onSubmit={update} className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                className="border rounded-lg px-3 py-2 md:col-span-2"
                value={edit.title}
                onChange={(e) => setEdit({ ...edit, title: e.target.value })}
                required
              />

              <select
                className="border rounded-lg px-3 py-2"
                value={edit.meetingType}
                onChange={(e) => setEdit({ ...edit, meetingType: e.target.value })}
              >
                <option value="REVIEW">Review</option>
                <option value="THERAPY">Therapy</option>
                <option value="ONLINE_TEACHING">Online Teaching</option>
                <option value="PARENT_CONSULTATION">Parent Consultation</option>
              </select>

              <select
                className="border rounded-lg px-3 py-2"
                value={edit.platform}
                onChange={(e) => setEdit({ ...edit, platform: e.target.value })}
              >
                <option value="ZOOM">Zoom</option>
                <option value="TEAMS">Teams</option>
                <option value="GOOGLE_MEET">Google Meet</option>
              </select>

              <select
                className="border rounded-lg px-3 py-2"
                value={edit.reminderOption}
                onChange={(e) => setEdit({ ...edit, reminderOption: e.target.value })}
              >
                <option value="NONE">None</option>
                <option value="BEFORE_24H">24h before</option>
                <option value="BEFORE_1H">1h before</option>
              </select>

              {/* ✅ FIXED: show local datetime in input */}
              <input
                className="border rounded-lg px-3 py-2"
                type="datetime-local"
                value={toLocalDateTimeInputValue(edit.startAt)}
                onChange={(e) =>
                  setEdit({ ...edit, startAt: fromLocalDateTimeInputToISO(e.target.value) })
                }
                required
              />

              <input
                className="border rounded-lg px-3 py-2"
                type="datetime-local"
                value={toLocalDateTimeInputValue(edit.endAt)}
                onChange={(e) =>
                  setEdit({ ...edit, endAt: fromLocalDateTimeInputToISO(e.target.value) })
                }
                required
              />

              <input
                className="border rounded-lg px-3 py-2 md:col-span-2"
                placeholder="Meeting Link"
                value={edit.meetingLink}
                onChange={(e) => setEdit({ ...edit, meetingLink: e.target.value })}
              />

              <textarea
                className="border rounded-lg px-3 py-2 md:col-span-2"
                placeholder="Objectives"
                value={edit.objectives}
                onChange={(e) => setEdit({ ...edit, objectives: e.target.value })}
              />

              <textarea
                className="border rounded-lg px-3 py-2 md:col-span-2"
                placeholder="Agenda Notes"
                value={edit.agendaNotes}
                onChange={(e) => setEdit({ ...edit, agendaNotes: e.target.value })}
              />

              <button className="bg-slate-900 text-white rounded-lg px-4 py-2 md:col-span-2">
                Save Changes
              </button>
            </form>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}