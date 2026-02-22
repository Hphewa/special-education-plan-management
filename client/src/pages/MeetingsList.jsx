import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "../layouts/DashboardLayout";
import http from "../api/http";
import { useAuth } from "../auth/AuthContext";

const typeLabel = {
  REVIEW: "Review",
  THERAPY: "Therapy",
  ONLINE_TEACHING: "Online Teaching",
  PARENT_CONSULTATION: "Parent Consultation",
};

export default function MeetingsList() {
  const { user } = useAuth();

  const [items, setItems] = useState([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  const [tab, setTab] = useState("UPCOMING");
  const [q, setQ] = useState("");
  const [meetingType, setMeetingType] = useState("");

  const isAdmin = user?.role === "ADMIN";
  const isTeacher = user?.role === "TEACHER";
  const isParent = user?.role === "PARENT";

  const load = async () => {
    setErr("");
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (meetingType) params.set("meetingType", meetingType);
      params.set("listStatus", tab);

      const res = await http.get(`/api/meetings?${params.toString()}`);
      setItems(res.data || []);
    } catch (e) {
      setErr(e?.response?.data?.message || "Failed to load meetings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line
  }, [tab]);

  const counts = useMemo(() => {
    const c = { UPCOMING: 0, COMPLETED: 0, CANCELLED: 0 };
    (items || []).forEach((m) => {
      if (m.listStatus && c[m.listStatus] !== undefined) c[m.listStatus] += 1;
    });
    return c;
  }, [items]);

  return (
    <DashboardLayout>
      <div className="bg-white border rounded-xl p-5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-lg font-semibold">Meetings</h2>
            <p className="text-xs text-slate-500">
              {isParent
                ? "You can view meetings for your child."
                : "You can create, update, cancel, and delete meetings."}
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={load}
              className="text-sm border px-3 py-1.5 rounded-lg hover:bg-slate-50"
            >
              Refresh
            </button>

            {(isAdmin || isTeacher) && (
              <Link
                to="/meetings/new"
                className="text-sm bg-slate-900 text-white px-3 py-1.5 rounded-lg"
              >
                + Create
              </Link>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-4 flex gap-2">
          {["UPCOMING", "COMPLETED", "CANCELLED"].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`text-sm px-3 py-1.5 rounded-lg border ${
                tab === t ? "bg-slate-900 text-white" : "hover:bg-slate-50"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Filters */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            className="border rounded-lg px-3 py-2"
            placeholder="Search title / notes..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />

          <select
            className="border rounded-lg px-3 py-2"
            value={meetingType}
            onChange={(e) => setMeetingType(e.target.value)}
          >
            <option value="">All Meeting Types</option>

            {/* ✅ ADMIN dropdown: only Therapy + Parent Consultation */}
            {isAdmin && (
              <>
                <option value="THERAPY">Therapy</option>
                <option value="PARENT_CONSULTATION">Parent Consultation</option>
              </>
            )}

            {/* ✅ TEACHER dropdown: only Review + Online Teaching */}
            {isTeacher && (
              <>
                <option value="REVIEW">Review</option>
                <option value="ONLINE_TEACHING">Online Teaching</option>
              </>
            )}

            {/* Parent can view all types */}
            {isParent && (
              <>
                <option value="REVIEW">Review</option>
                <option value="THERAPY">Therapy</option>
                <option value="ONLINE_TEACHING">Online Teaching</option>
                <option value="PARENT_CONSULTATION">Parent Consultation</option>
              </>
            )}
          </select>

          <button
            onClick={load}
            className="bg-slate-900 text-white rounded-lg px-4 py-2"
          >
            Apply
          </button>
        </div>

        {err && (
          <div className="mt-4 text-sm bg-red-50 text-red-700 p-3 rounded-lg">
            {err}
          </div>
        )}

        {/* List */}
        {loading ? (
          <p className="mt-4 text-sm text-slate-500">Loading...</p>
        ) : (
          <div className="mt-4 overflow-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-slate-500">
                <tr>
                  <th className="py-2">Title</th>
                  <th>Type</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Platform</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((m) => {
                  const s = new Date(m.startAt);
                  const e = new Date(m.endAt);
                  return (
                    <tr key={m._id} className="border-t">
                      <td className="py-2 font-medium">{m.title}</td>
                      <td>{typeLabel[m.meetingType] || m.meetingType}</td>
                      <td>{s.toLocaleDateString()}</td>
                      <td>
                        {s.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} -{" "}
                        {e.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </td>
                      <td>{m.platform}</td>
                      <td>
                        <span className="text-xs border px-2 py-1 rounded">
                          {m.listStatus}
                        </span>
                      </td>
                      <td className="text-right">
                        <Link className="text-blue-600" to={`/meetings/${m._id}`}>
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}

                {items.length === 0 && (
                  <tr>
                    <td className="py-3 text-slate-500" colSpan={7}>
                      No meetings found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
