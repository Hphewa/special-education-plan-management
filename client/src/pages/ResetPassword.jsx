import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import http from "../api/http";

export default function ResetPassword() {
  const [sp] = useSearchParams();
  const nav = useNavigate();

  const email = useMemo(() => sp.get("email") || "", [sp]);
  const token = useMemo(() => sp.get("token") || "", [sp]);

  const [newPassword, setNewPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    setLoading(true);
    try {
      const res = await http.post("/api/auth/reset-password", {
        email,
        token,
        newPassword,
      });
      setMsg(res.data.message);
      setTimeout(() => nav("/login"), 900);
    } catch (e2) {
      setErr(e2?.response?.data?.message || "Reset failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border rounded-2xl p-6">
        <h1 className="text-xl font-semibold">Reset Password</h1>
        <p className="text-sm text-slate-500 mt-1">Email: {email || "(missing)"}</p>

        {!email || !token ? (
          <div className="mt-4 text-sm bg-red-50 text-red-700 p-3 rounded-lg">
            Reset link is invalid (missing token/email).
          </div>
        ) : null}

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

        <form onSubmit={submit} className="mt-5 space-y-3">
          <div>
            <label className="text-sm">New Password</label>
            <input
              className="w-full mt-1 border rounded-lg px-3 py-2"
              type="password"
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              disabled={!email || !token}
            />
          </div>

          <button
            disabled={loading || !email || !token}
            className="w-full bg-slate-900 text-white py-2 rounded-lg disabled:opacity-60"
          >
            {loading ? "Resetting..." : "Reset password"}
          </button>
        </form>

        <div className="mt-4 text-sm">
          <Link className="text-blue-600" to="/login">
            Back to login
          </Link>
        </div>
      </div>
    </div>
  );
}
