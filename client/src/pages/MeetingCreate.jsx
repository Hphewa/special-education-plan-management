import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import http from "../api/http";
import { useAuth } from "../auth/AuthContext";

export default function MeetingCreate() {
  const { user } = useAuth();
  const nav = useNavigate();

  const [students, setStudents] = useState([]);
  const [err, setErr] = useState("");
  const [hint, setHint] = useState("");
  const [loading, setLoading] = useState(true);

  const [studentSearch, setStudentSearch] = useState("");

  const [form, setForm] = useState({
    title: "",
    meetingType: "REVIEW",
    objectives: "",
    students: [],
    date: "",
    startTime: "",
    endTime: "",
    platform: "ZOOM",
    meetingLink: "",
    agendaNotes: "",
    reminderOption: "NONE",
  });

  const loadStudents = async () => {
    setErr("");
    setLoading(true);
    try {
      // ✅ ADMIN and TEACHER both see ALL students
      const url = "/api/students";
      const res = await http.get(url);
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
    const exists = form.students.includes(id);
    setForm({
      ...form,
      students: exists ? form.students.filter((x) => x !== id) : [...form.students, id],
    });
  };

  const buildISO = (date, time) => {
    const dt = new Date(`${date}T${time}:00`);
    return dt.toISOString();
  };

  const validateTime = () => {
    setHint("");

    if (!form.date || !form.startTime || !form.endTime) return true;

    const start = new Date(`${form.date}T${form.startTime}:00`);
    const end = new Date(`${form.date}T${form.endTime}:00`);

    if (end <= start) {
      setErr("End time must be after start time");
      return false;
    }

    const diffMin = (end.getTime() - start.getTime()) / (1000 * 60);
    if (diffMin > 180) {
      setHint("Warning: Meeting duration is more than 3 hours. (Optional check)");
    }

    return true;
  };

  const isValidLink = (link) => {
    if (!link) return false;
    try {
      const u = new URL(link);
      return u.protocol === "http:" || u.protocol === "https:";
    } catch {
      return false;
    }
  };

  const selectedCount = useMemo(() => form.students.length, [form.students]);

  const canSubmit = useMemo(() => {
    if (!form.title.trim()) return false;
    if (!form.date || !form.startTime || !form.endTime) return false;
    if (!form.platform) return false;
    if (!form.students.length) return false;

    if (form.meetingLink && !isValidLink(form.meetingLink)) return false;

    const start = new Date(`${form.date}T${form.startTime}:00`);
    const end = new Date(`${form.date}T${form.endTime}:00`);
    if (end <= start) return false;

    return true;
  }, [form]);

  const create = async (e) => {
    e.preventDefault();
    setErr("");
    setHint("");

    if (!validateTime()) return;

    if (form.meetingLink && !isValidLink(form.meetingLink)) {
      setErr("Meeting link must be a valid URL (https://...)");
      return;
    }

    try {
      const payload = {
        title: form.title,
        meetingType: form.meetingType,
        objectives: form.objectives,
        students: form.students, // ✅ always IDs
        startAt: buildISO(form.date, form.startTime),
        endAt: buildISO(form.date, form.endTime),
        platform: form.platform,
        meetingLink: form.meetingLink,
        agendaNotes: form.agendaNotes,
        reminderOption: form.reminderOption,
      };

      const res = await http.post("/api/meetings", payload);
      nav(`/meetings/${res.data._id}`);
    } catch (e2) {
      setErr(e2?.response?.data?.message || "Create meeting failed");
    }
  };

  // ✅ ADMIN & TEACHER: Select ALL -> tick all checkboxes (store all IDs)
  const selectAllStudents = () => {
    const allIds = studentOptions.map((s) => s.id);
    setForm({ ...form, students: allIds });
  };

  const clearStudents = () => {
    setForm({ ...form, students: [] });
  };

  const previewStart = useMemo(() => {
    if (!form.date || !form.startTime) return "";
    return new Date(`${form.date}T${form.startTime}:00`).toLocaleString();
  }, [form.date, form.startTime]);

  const previewEnd = useMemo(() => {
    if (!form.date || !form.endTime) return "";
    return new Date(`${form.date}T${form.endTime}:00`).toLocaleString();
  }, [form.date, form.endTime]);

  return (
    <DashboardLayout>
      <div className="bg-white border rounded-xl p-5">
        <h2 className="text-lg font-semibold">Create Meeting</h2>

        <p className="mt-1 text-xs text-slate-500">
          Status: <span className="font-medium">Upcoming (auto)</span>
        </p>

        {err && (
          <div className="mt-4 text-sm bg-red-50 text-red-700 p-3 rounded-lg">
            {err}
          </div>
        )}

        {hint && (
          <div className="mt-4 text-sm bg-amber-50 text-amber-800 p-3 rounded-lg">
            {hint}
          </div>
        )}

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
            <option value="REVIEW">Review</option>
            <option value="THERAPY">Therapy</option>
            <option value="ONLINE_TEACHING">Online Teaching</option>
            <option value="PARENT_CONSULTATION">Parent Consultation</option>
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

          <div className="md:col-span-2 border rounded-xl p-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <p className="text-sm font-medium">Select Students</p>
                <p className="text-xs text-slate-500">Selected: {selectedCount}</p>
              </div>

              <div className="flex gap-2">
                {(user?.role === "ADMIN" || user?.role === "TEACHER") && (
                  <button
                    type="button"
                    onClick={selectAllStudents}
                    className="text-xs border px-2 py-1 rounded hover:bg-slate-50"
                  >
                    Select ALL
                  </button>
                )}

                <button
                  type="button"
                  onClick={clearStudents}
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

          <div>
            <label className="text-xs text-slate-600">Date</label>
            <input
              className="border rounded-lg px-3 py-2 w-full"
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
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
            <p className="mt-1 text-xs text-slate-500">
              Email will be sent based on this option (if enabled).
            </p>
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

          <input
            className="border rounded-lg px-3 py-2 md:col-span-2"
            placeholder="Meeting Link (Zoom/Teams/Meet URL)"
            value={form.meetingLink}
            onChange={(e) => setForm({ ...form, meetingLink: e.target.value })}
          />
          {form.meetingLink && !isValidLink(form.meetingLink) && (
            <p className="text-xs text-red-600 md:col-span-2">
              Link should be a valid URL (https://...)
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
              <span className="font-medium">Time:</span> {previewStart || "-"} → {previewEnd || "-"}
            </p>
            <p className="text-xs text-slate-600">
              <span className="font-medium">Students:</span> {selectedCount}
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
