import { useEffect, useMemo, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import http from "../api/http";

export default function AdminStudents() {
  const [students, setStudents] = useState([]);
  const [users, setUsers] = useState([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    fullName: "",
    dob: "",
    gender: "MALE",
    studentClass: "",
    assignedTeacher: "",
    parentInfo: { parentUser: "", name: "", phone: "", nic: "", job: "" },
    category: "",
    primaryChallenges: "",
    strengths: "",
    medicalNotes: "",
    emergencyNotes: "",
  });

  const teachers = useMemo(() => users.filter((u) => u.role === "TEACHER"), [users]);
  const parents = useMemo(() => users.filter((u) => u.role === "PARENT"), [users]);

  const load = async () => {
    setErr("");
    setLoading(true);
    try {
      const s = await http.get("/api/students");
      setStudents(s.data || []);

      const u = await http.get("/api/users?limit=200&page=1");
      setUsers(u.data.items || []);
    } catch (e) {
      setErr(e?.response?.data?.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const create = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      await http.post("/api/students", form);
      await load();
    } catch (e2) {
      setErr(e2?.response?.data?.message || "Create student failed");
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="bg-white border rounded-xl p-5">
          <h2 className="text-lg font-semibold">Create Student</h2>

          {err && (
            <div className="mt-4 text-sm bg-red-50 text-red-700 p-3 rounded-lg">
              {err}
            </div>
          )}

          <form onSubmit={create} className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              className="border rounded-lg px-3 py-2"
              placeholder="Student Full Name"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              required
            />

            <input
              className="border rounded-lg px-3 py-2"
              type="date"
              value={form.dob}
              onChange={(e) => setForm({ ...form, dob: e.target.value })}
              required
            />

            <select
              className="border rounded-lg px-3 py-2"
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
            >
              <option value="MALE">MALE</option>
              <option value="FEMALE">FEMALE</option>
              <option value="OTHER">OTHER</option>
            </select>

            <input
              className="border rounded-lg px-3 py-2"
              placeholder="Class (e.g. Grade 3-A)"
              value={form.studentClass}
              onChange={(e) => setForm({ ...form, studentClass: e.target.value })}
              required
            />

            <select
              className="border rounded-lg px-3 py-2"
              value={form.assignedTeacher}
              onChange={(e) => setForm({ ...form, assignedTeacher: e.target.value })}
              required
            >
              <option value="">Select Teacher</option>
              {teachers.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.fullName} ({t.username})
                </option>
              ))}
            </select>

            <select
              className="border rounded-lg px-3 py-2"
              value={form.parentInfo.parentUser}
              onChange={(e) =>
                setForm({ ...form, parentInfo: { ...form.parentInfo, parentUser: e.target.value } })
              }
              required
            >
              <option value="">Select Parent User</option>
              {parents.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.fullName} ({p.username})
                </option>
              ))}
            </select>

            <input
              className="border rounded-lg px-3 py-2"
              placeholder="Parent Name"
              value={form.parentInfo.name}
              onChange={(e) =>
                setForm({ ...form, parentInfo: { ...form.parentInfo, name: e.target.value } })
              }
              required
            />

            <input
              className="border rounded-lg px-3 py-2"
              placeholder="Parent Phone"
              value={form.parentInfo.phone}
              onChange={(e) =>
                setForm({ ...form, parentInfo: { ...form.parentInfo, phone: e.target.value } })
              }
              required
            />

            <input
              className="border rounded-lg px-3 py-2"
              placeholder="Parent NIC"
              value={form.parentInfo.nic}
              onChange={(e) =>
                setForm({ ...form, parentInfo: { ...form.parentInfo, nic: e.target.value } })
              }
              required
            />

            <input
              className="border rounded-lg px-3 py-2"
              placeholder="Parent Job"
              value={form.parentInfo.job}
              onChange={(e) =>
                setForm({ ...form, parentInfo: { ...form.parentInfo, job: e.target.value } })
              }
              required
            />

            <input
              className="border rounded-lg px-3 py-2"
              placeholder="Category (Autism/ADHD...)"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              required
            />

            <input
              className="border rounded-lg px-3 py-2"
              placeholder="Strengths"
              value={form.strengths}
              onChange={(e) => setForm({ ...form, strengths: e.target.value })}
              required
            />

            <textarea
              className="border rounded-lg px-3 py-2 md:col-span-2"
              placeholder="Primary Challenges"
              value={form.primaryChallenges}
              onChange={(e) => setForm({ ...form, primaryChallenges: e.target.value })}
              required
            />

            <textarea
              className="border rounded-lg px-3 py-2 md:col-span-2"
              placeholder="Medical Notes (optional)"
              value={form.medicalNotes}
              onChange={(e) => setForm({ ...form, medicalNotes: e.target.value })}
            />

            <textarea
              className="border rounded-lg px-3 py-2 md:col-span-2"
              placeholder="Emergency Notes"
              value={form.emergencyNotes}
              onChange={(e) => setForm({ ...form, emergencyNotes: e.target.value })}
            />

            <button className="bg-slate-900 text-white rounded-lg px-4 py-2 md:col-span-2">
              Create Student
            </button>
          </form>
        </div>

        <div className="bg-white border rounded-xl p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Students</h2>
            <button
              onClick={load}
              className="text-sm border px-3 py-1.5 rounded-lg hover:bg-slate-50"
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <p className="mt-4 text-sm text-slate-500">Loading...</p>
          ) : (
            <div className="mt-4 overflow-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-slate-500">
                  <tr>
                    <th className="py-2">Code</th>
                    <th>Name</th>
                    <th>Class</th>
                    <th>Teacher</th>
                    <th>Parent</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s._id} className="border-t">
                      <td className="py-2">{s.studentCode}</td>
                      <td>{s.fullName}</td>
                      <td>{s.studentClass}</td>
                      <td>{s.assignedTeacher?.fullName}</td>
                      <td>{s.parentInfo?.name}</td>
                    </tr>
                  ))}
                  {students.length === 0 && (
                    <tr>
                      <td className="py-3 text-slate-500" colSpan={5}>
                        No students found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
