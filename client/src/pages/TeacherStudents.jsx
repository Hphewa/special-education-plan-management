import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import http from "../api/http";

export default function TeacherStudents() {
  const [students, setStudents] = useState([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    http
      .get("/api/students/my/teacher")
      .then((res) => setStudents(res.data || []))
      .catch((e) => setErr(e?.response?.data?.message || "Failed to load students"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout>
      <div className="bg-white border rounded-xl p-5">
        <h2 className="text-lg font-semibold">My Students</h2>

        {err && (
          <div className="mt-4 text-sm bg-red-50 text-red-700 p-3 rounded-lg">
            {err}
          </div>
        )}

        {loading ? (
          <p className="mt-4 text-sm text-slate-500">Loading...</p>
        ) : (
          <div className="mt-4 space-y-3">
            {students.map((s) => (
              <div key={s._id} className="border rounded-xl p-4">
                <p className="font-semibold">
                  {s.fullName}{" "}
                  <span className="text-slate-500 text-sm">({s.studentCode})</span>
                </p>
                <p className="text-sm text-slate-600">
                  Class: {s.studentClass} • Category: {s.category}
                </p>
                <p className="text-sm text-slate-600">
                  Parent: {s.parentInfo?.name} • {s.parentInfo?.phone}
                </p>
              </div>
            ))}

            {students.length === 0 && (
              <p className="text-sm text-slate-500">No students assigned.</p>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
