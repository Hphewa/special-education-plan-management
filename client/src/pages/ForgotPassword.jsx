import { useState } from "react";
import { Link } from "react-router-dom";
import http from "../api/http";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    setLoading(true);
    try {
      const res = await http.post("/api/auth/forgot-password", { email });
      setMsg(res.data.message);
    } catch (e2) {
      setErr(e2?.response?.data?.message || "Failed to send reset link");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border rounded-2xl p-6">
        <h1 className="text-xl font-semibold">Forgot Password</h1>
        <p className="text-sm text-slate-500 mt-1">
          We will send a reset link to your email.
        </p>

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
            <label className="text-sm">Email</label>
            <input
              className="w-full mt-1 border rounded-lg px-3 py-2"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <button
            disabled={loading}
            className="w-full bg-slate-900 text-white py-2 rounded-lg disabled:opacity-60"
          >
            {loading ? "Sending..." : "Send reset link"}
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
