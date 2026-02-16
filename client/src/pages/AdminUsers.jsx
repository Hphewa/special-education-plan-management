import { useEffect, useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import http from "../api/http";

export default function AdminUsers() {
  const [items, setItems] = useState([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    role: "TEACHER",
    phone: "",
  });

  const load = async () => {
    setErr("");
    setLoading(true);
    try {
      const res = await http.get("/api/users?limit=50&page=1");
      setItems(res.data.items || []);
    } catch (e) {
      setErr(e?.response?.data?.message || "Failed to load users");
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
      await http.post("/api/users", form);
      setForm({ fullName: "", email: "", password: "", role: "TEACHER", phone: "" });
      await load();
    } catch (e2) {
      setErr(e2?.response?.data?.message || "Create user failed");
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="bg-white border rounded-xl p-5">
          <h2 className="text-lg font-semibold">Create User</h2>

          {err && (
            <div className="mt-4 text-sm bg-red-50 text-red-700 p-3 rounded-lg">
              {err}
            </div>
          )}

          <form onSubmit={create} className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              className="border rounded-lg px-3 py-2"
              placeholder="Full Name"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              required
            />
            <input
              className="border rounded-lg px-3 py-2"
              placeholder="Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
            <input
              className="border rounded-lg px-3 py-2"
              placeholder="Temporary Password"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
            <select
              className="border rounded-lg px-3 py-2"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              <option value="TEACHER">TEACHER</option>
              <option value="PARENT">PARENT</option>
              <option value="ADMIN">ADMIN</option>
            </select>
            <input
              className="border rounded-lg px-3 py-2 md:col-span-2"
              placeholder="Phone (optional)"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />

            <button className="bg-slate-900 text-white rounded-lg px-4 py-2 md:col-span-2">
              Create User
            </button>
          </form>
        </div>

        <div className="bg-white border rounded-xl p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Users</h2>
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
                    <th className="py-2">Username</th>
                    <th>Email</th>
                    <th>Full Name</th>
                    <th>Role</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((u) => (
                    <tr key={u._id} className="border-t">
                      <td className="py-2">{u.username}</td>
                      <td>{u.email}</td>
                      <td>{u.fullName}</td>
                      <td>{u.role}</td>
                      <td>{u.isActive ? "Active" : "Inactive"}</td>
                    </tr>
                  ))}
                  {items.length === 0 && (
                    <tr>
                      <td className="py-3 text-slate-500" colSpan={5}>
                        No users found.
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
