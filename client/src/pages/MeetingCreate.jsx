import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import http from "../api/http";
import { useAuth } from "../auth/AuthContext";

export default function MeetingCreate() {
  const { user } = useAuth();
  const nav = useNavigate();

  const isAdmin = user?.role === "ADMIN";
  const isTeacher = user?.role === "TEACHER";

  const [students, setStudents] = useState([]);
  const [err, setErr] = useState("");
  const [hint, setHint] = useState("");
  const [loading, setLoading] = useState(true);
  const [studentSearch, setStudentSearch] = useState("");

  const [form, setForm] = useState({
    title: "",
    meetingType: isAdmin ? "THERAPY" : "REVIEW",
    objectives: "",
    students: isAdmin ? ["ALL"] : [],
    date: "",
    startTime: "",
    endTime: "",
    platform: "ZOOM",
    meetingLink: "",
    agendaNotes: "",
    reminderOption: "NONE",
  });

  // -------------------------
  // Students load (Teacher only)
  // -------------------------
  const loadStudents = async () => {
    if (!isTeacher) {
      setLoading(false);
      return;
    }

    setErr("");
    setLoading(true);
    try {
      const res = await http.get("/api/students/my/teacher");
      setStudents(res.data || []);
    } catch (e) {
      setErr(e?.response?.data?.message || "Failed to load students");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
    // eslint-disable-next-line
  }, []);

  // -------------------------
  // Helpers
  // -------------------------
  const isValidUrl = (link) => {
    try {
      const u = new URL(link);
      return u.protocol === "http:" || u.protocol === "https:";
    } catch {
      return false;
    }
  };

  const hostMatches = (host, allowed) => {
    const h = host.toLowerCase();
    return allowed.some((a) => h === a || h.endsWith(`.${a}`));
  };

  const isValidLinkByPlatform = (platform, link) => {
    if (!link) return false;
    if (!isValidUrl(link)) return false;

    const u = new URL(link);
    const host = u.hostname.toLowerCase();

    if (platform === "ZOOM") {
      return hostMatches(host, ["zoom.us", "zoom.com"]);
    }
    if (platform === "GOOGLE_MEET") {
      return hostMatches(host, ["meet.google.com"]);
    }
    if (platform === "TEAMS") {
      return hostMatches(host, ["teams.microsoft.com", "meet.teams.microsoft.com"]);
    }

    return true;
  };

  const buildISO = (date, time) => {
    const dt = new Date(`${date}T${time}:00`);
    return dt.toISOString();
  };

  const validateTime = () => {
    setHint("");

    if (!form.date || !form.startTime || !form.endTime) return false;

    const start = new Date(`${form.date}T${form.startTime}:00`);
    const end = new Date(`${form.date}T${form.endTime}:00`);

    if (end <= start) {
      setErr("End time must be after start time");
      return false;
    }

    const diffMin = (end.getTime() - start.getTime()) / (1000 * 60);
    if (diffMin > 180) {
      setHint("Warning: Meeting duration is more than 3 hours.");
    }

    return true;
  };

  // -------------------------
  // Teacher student list (checkbox)
  // -------------------------
  const studentOptions = useMemo(() => {
    return (students || []).map((s) => ({
      id: s._id,
      label: `${s.fullName || "Unknown Name"} (${s.studentCode || "No Code"})`,
      rawName: (s.fullName || "").toLowerCase(),
      rawCode: (s.studentCode || "").toLowerCase(),
    }));
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return studentOptions;
    return studentOptions.filter((s) => s.rawName.includes(q) || s.rawCode.includes(q));
  }, [studentOptions, studentSearch]);

  const toggleStudent = (id) => {
    setForm((prev) => {
      const exists = prev.students.includes(id);
      return {
        ...prev,
        students: exists ? prev.students.filter((x) => x !== id) : [...prev.students, id],
      };
    });
  };

  const selectAllTeacher = () => {
    setForm((prev) => ({ ...prev, students: studentOptions.map((s) => s.id) }));
  };

  const clearTeacher = () => {
    setForm((prev) => ({ ...prev, students: [] }));
  };

  // -------------------------
  // Open external platform pages
  // -------------------------
  const openZoom = () => window.open("https://zoom.us/meeting/schedule", "_blank", "noreferrer");
  const openGoogleMeet = () => window.open("https://meet.google.com/new", "_blank", "noreferrer");
  const openTeams = () => window.open("https://teams.microsoft.com", "_blank", "noreferrer");

  const openPlatform = () => {
    if (form.platform === "ZOOM") openZoom();
    else if (form.platform === "GOOGLE_MEET") openGoogleMeet();
    else if (form.platform === "TEAMS") openTeams();
  };

  const platformButtonLabel = useMemo(() => {
    if (form.platform === "ZOOM") return "Open Zoom (Create Meeting Link)";
    if (form.platform === "GOOGLE_MEET") return "Open Google Meet (Create Meeting Link)";
    if (form.platform === "TEAMS") return "Open Microsoft Teams (Create Meeting Link)";
    return "Open Platform";
  }, [form.platform]);

  // -------------------------
  // Can submit
  // -------------------------
  const linkOk = useMemo(() => {
    if (!form.meetingLink.trim()) return false;
    return isValidLinkByPlatform(form.platform, form.meetingLink.trim());
  }, [form.platform, form.meetingLink]);

  const studentsOk = useMemo(() => {
    if (isAdmin) return true; // always ALL
    return form.students.length > 0;
  }, [isAdmin, form.students]);

  const canSubmit = useMemo(() => {
    if (!form.title.trim()) return false;
    if (!form.date || !form.startTime || !form.endTime) return false;

    const start = new Date(`${form.date}T${form.startTime}:00`);
    const end = new Date(`${form.date}T${form.endTime}:00`);
    if (end <= start) return false;

    if (!studentsOk) return false;
    if (!linkOk) return false;

    // Role based meeting types (UI safeguard)
    if (isAdmin && !["THERAPY", "PARENT_CONSULTATION"].includes(form.meetingType)) return false;
    if (isTeacher && !["REVIEW", "ONLINE_TEACHING"].includes(form.meetingType)) return false;

    return true;
  }, [form, studentsOk, linkOk, isAdmin, isTeacher]);

  // -------------------------
  // Submit
  // -------------------------
  const create = async (e) => {
    e.preventDefault();
    setErr("");
    setHint("");

    if (!validateTime()) return;

    if (!form.meetingLink.trim()) {
      setErr("Meeting link is required");
      return;
    }

    if (!isValidLinkByPlatform(form.platform, form.meetingLink.trim())) {
      if (form.platform === "ZOOM") {
        setErr("Zoom link must be from zoom.us or zoom.com");
      } else if (form.platform === "GOOGLE_MEET") {
        setErr("Google Meet link must be from meet.google.com");
      } else if (form.platform === "TEAMS") {
        setErr("Teams link must be from teams.microsoft.com");
      } else {
        setErr("Meeting link must be a valid URL");
      }
      return;
    }

    try {
      const payload = {
        title: form.title,
        meetingType: form.meetingType,
        objectives: form.objectives,
        students: isAdmin ? ["ALL"] : form.students,
        startAt: buildISO(form.date, form.startTime),
        endAt: buildISO(form.date, form.endTime),
        platform: form.platform,
        meetingLink: form.meetingLink.trim(),
        agendaNotes: form.agendaNotes,
        reminderOption: form.reminderOption,
      };

      const res = await http.post("/api/meetings", payload);
      nav(`/meetings/${res.data._id}`);
    } catch (e2) {
      setErr(e2?.response?.data?.message || "Create meeting failed");
    }
  };

  const previewStart = useMemo(() => {
    if (!form.date || !form.startTime) return "-";
    return new Date(`${form.date}T${form.startTime}:00`).toLocaleString();
  }, [form.date, form.startTime]);

  const previewEnd = useMemo(() => {
    if (!form.date || !form.endTime) return "-";
    return new Date(`${form.date}T${form.endTime}:00`).toLocaleString();
  }, [form.date, form.endTime]);

  const linkHelp = useMemo(() => {
    if (form.platform === "ZOOM") return "Only zoom.us / zoom.com links allowed.";
    if (form.platform === "GOOGLE_MEET") return "Only meet.google.com links allowed.";
    if (form.platform === "TEAMS") return "Only teams.microsoft.com links allowed.";
    return "";
  }, [form.platform]);

  return (
    <DashboardLayout>
      <div className="bg-white border rounded-xl p-5">
        <h2 className="text-lg font-semibold">Create Meeting</h2>

        <p className="mt-1 text-xs text-slate-500">
          Status: <span className="font-medium">Upcoming (auto)</span>
        </p>

        {err && <div className="mt-4 text-sm bg-red-50 text-red-700 p-3 rounded-lg">{err}</div>}
        {hint && <div className="mt-4 text-sm bg-amber-50 text-amber-800 p-3 rounded-lg">{hint}</div>}

        <form onSubmit={create} className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            className="border rounded-lg px-3 py-2 md:col-span-2"
            placeholder="Meeting Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />

          <select
            className="border rounded-lg px-3 py-2"
            value={form.meetingType}
            onChange={(e) => setForm({ ...form, meetingType: e.target.value })}
          >
            {isAdmin ? (
              <>
                <option value="THERAPY">Therapy</option>
                <option value="PARENT_CONSULTATION">Parent Consultation</option>
              </>
            ) : (
              <>
                <option value="REVIEW">Review</option>
                <option value="ONLINE_TEACHING">Online Teaching</option>
              </>
            )}
          </select>

          <select
            className="border rounded-lg px-3 py-2"
            value={form.platform}
            onChange={(e) => setForm({ ...form, platform: e.target.value })}
          >
            <option value="ZOOM">Zoom</option>
            <option value="TEAMS">Teams</option>
            <option value="GOOGLE_MEET">Google Meet</option>
          </select>

          <input
            className="border rounded-lg px-3 py-2 md:col-span-2"
            placeholder="Purpose / Objectives"
            value={form.objectives}
            onChange={(e) => setForm({ ...form, objectives: e.target.value })}
          />

          {/* Students */}
          {isAdmin ? (
            <div className="md:col-span-2 border rounded-xl p-3 bg-slate-50">
              <p className="text-sm font-medium">Students</p>
              <p className="text-xs text-slate-600 mt-1">
                Admin: All students will be included automatically.
              </p>
            </div>
          ) : (
            <div className="md:col-span-2 border rounded-xl p-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <p className="text-sm font-medium">Select Students (Assigned to you)</p>
                  <p className="text-xs text-slate-500">Selected: {form.students.length}</p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={selectAllTeacher}
                    className="text-xs border px-2 py-1 rounded hover:bg-slate-50"
                  >
                    Select ALL
                  </button>
                  <button
                    type="button"
                    onClick={clearTeacher}
                    className="text-xs border px-2 py-1 rounded hover:bg-slate-50"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <input
                className="mt-3 w-full border rounded-lg px-3 py-2 text-sm"
                placeholder="Search students by name or code..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
              />

              {loading ? (
                <p className="mt-2 text-xs text-slate-500">Loading students...</p>
              ) : (
                <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2">
                  {filteredStudents.map((s) => (
                    <label key={s.id} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={form.students.includes(s.id)}
                        onChange={() => toggleStudent(s.id)}
                      />
                      <span>{s.label}</span>
                    </label>
                  ))}
                  {filteredStudents.length === 0 && (
                    <p className="text-xs text-slate-500">No students match your search.</p>
                  )}
                </div>
              )}
            </div>
          )}

          <div>
            <label className="text-xs text-slate-600">Date</label>
            <input
              className="border rounded-lg px-3 py-2 w-full"
              type="date"
              value={form.date}
              onChange={(e) => {
                setErr("");
                setForm({ ...form, date: e.target.value });
              }}
              required
            />
          </div>

          <div>
            <label className="text-xs text-slate-600">Reminder Option</label>
            <select
              className="border rounded-lg px-3 py-2 w-full"
              value={form.reminderOption}
              onChange={(e) => setForm({ ...form, reminderOption: e.target.value })}
            >
              <option value="NONE">None</option>
              <option value="BEFORE_24H">24h before</option>
              <option value="BEFORE_1H">1h before</option>
            </select>
            <p className="mt-1 text-xs text-slate-500">Email will be sent later (you will do reminders later).</p>
          </div>

          <div>
            <label className="text-xs text-slate-600">Start Time</label>
            <input
              className="border rounded-lg px-3 py-2 w-full"
              type="time"
              value={form.startTime}
              onChange={(e) => {
                setErr("");
                setForm({ ...form, startTime: e.target.value });
              }}
              required
            />
          </div>

          <div>
            <label className="text-xs text-slate-600">End Time</label>
            <input
              className="border rounded-lg px-3 py-2 w-full"
              type="time"
              value={form.endTime}
              onChange={(e) => {
                setErr("");
                setForm({ ...form, endTime: e.target.value });
              }}
              required
            />
          </div>

          {/* Open platform */}
          <button
            type="button"
            onClick={openPlatform}
            className="md:col-span-2 border rounded-lg px-3 py-2 hover:bg-slate-50"
          >
            {platformButtonLabel}
          </button>

          <input
            className="border rounded-lg px-3 py-2 md:col-span-2"
            placeholder={
              form.platform === "ZOOM"
                ? "Zoom meeting link (zoom.us / zoom.com)"
                : form.platform === "GOOGLE_MEET"
                ? "Google Meet link (meet.google.com)"
                : "Teams meeting link (teams.microsoft.com)"
            }
            value={form.meetingLink}
            onChange={(e) => setForm({ ...form, meetingLink: e.target.value })}
          />

          <p className="text-xs text-slate-500 md:col-span-2">{linkHelp}</p>

          {form.meetingLink && !linkOk && (
            <p className="text-xs text-red-600 md:col-span-2">
              Link is not valid for selected platform.
            </p>
          )}

          <textarea
            className="border rounded-lg px-3 py-2 md:col-span-2"
            placeholder="Agenda / Notes"
            value={form.agendaNotes}
            onChange={(e) => setForm({ ...form, agendaNotes: e.target.value })}
          />

          <div className="md:col-span-2 border rounded-xl p-3 bg-slate-50">
            <p className="text-sm font-medium">Preview</p>
            <p className="text-xs text-slate-600 mt-1">
              <span className="font-medium">Type:</span> {form.meetingType} •{" "}
              <span className="font-medium">Platform:</span> {form.platform}
            </p>
            <p className="text-xs text-slate-600">
              <span className="font-medium">Time:</span> {previewStart} → {previewEnd}
            </p>
            <p className="text-xs text-slate-600">
              <span className="font-medium">Students:</span> {isAdmin ? "ALL" : form.students.length}
            </p>
          </div>

          <button
            disabled={!canSubmit}
            className="bg-slate-900 text-white rounded-lg px-4 py-2 md:col-span-2 disabled:opacity-60"
          >
            Create Meeting
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}
