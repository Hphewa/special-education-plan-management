import { useState } from "react";
import DashboardLayout from "../layouts/DashboardLayout";
import http from "../api/http";

export default function ChangePassword() {
  const [currentPassword, setCurrent] = useState("");
  const [newPassword, setNewPass] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    setLoading(true);
    try {
      const res = await http.put("/api/auth/change-password", {
        currentPassword,
        newPassword,
      });
      setMsg(res.data.message);
      setCurrent("");
      setNewPass("");
    } catch (e2) {
      setErr(e2?.response?.data?.message || "Change password failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="bg-white border rounded-xl p-5">
        <h2 className="text-lg font-semibold">Change Password</h2>

        {msg && (
          <div className="mt-4 text-sm bg-green-50 text-green-700 p-3 rounded-lg">
            {msg}
          </div>
        )}
        {err && (
          <div className="mt-4 text-sm bg-red-50 text-red-700 p-3 rounded-lg">
            {err}
          </div>
        )}

        <form onSubmit={submit} className="mt-5 space-y-3 max-w-md">
          <div>
            <label className="text-sm">Current Password</label>
            <input
              className="w-full mt-1 border rounded-lg px-3 py-2"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrent(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="text-sm">New Password</label>
            <input
              className="w-full mt-1 border rounded-lg px-3 py-2"
              type="password"
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPass(e.target.value)}
              required
            />
          </div>

          <button
            disabled={loading}
            className="bg-slate-900 text-white px-4 py-2 rounded-lg disabled:opacity-60"
          >
            {loading ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}
