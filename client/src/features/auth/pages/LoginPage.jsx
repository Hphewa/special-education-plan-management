import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { extractErrorMessage } from "../../../lib/api";
import { useAuth } from "../../../hooks/useAuth";

function LoginPage() {
  const { login, status } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const from = location.state?.from?.pathname || "/";

  useEffect(() => {
    if (status === "authenticated") {
      navigate("/", { replace: true });
    }
  }, [navigate, status]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      await login(form);
      navigate(from, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-text">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(79,134,198,0.14),_transparent_30%),radial-gradient(circle_at_bottom_right,_rgba(244,201,93,0.18),_transparent_28%)]" />
      <div className="relative mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-4 py-10 lg:grid-cols-[1.1fr_0.9fr] lg:px-8">
        <section className="space-y-6">
          <p className="text-sm uppercase tracking-[0.35em] text-primary">Special Education Plan</p>
          <h1 className="max-w-xl text-4xl font-semibold leading-tight text-text sm:text-5xl">
            Role-based access for admin, teacher, and parent workflows.
          </h1>
          <p className="max-w-2xl text-base leading-7 text-muted">
            This first phase gives your frontend a cleaner React structure, session
            handling, and separate dashboards connected to the backend endpoints you
            already built.
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-3xl border border-primary/15 bg-surface p-5 shadow-card">
              <p className="text-sm uppercase tracking-[0.25em] text-primary">Admin</p>
              <p className="mt-3 text-sm text-muted">Users, students, payments, meetings</p>
            </div>
            <div className="rounded-3xl border border-secondary/20 bg-surface p-5 shadow-card">
              <p className="text-sm uppercase tracking-[0.25em] text-secondary">Teacher</p>
              <p className="mt-3 text-sm text-muted">Assigned students, IEP plans, meetings</p>
            </div>
            <div className="rounded-3xl border border-accent/30 bg-surface p-5 shadow-card">
              <p className="text-sm uppercase tracking-[0.25em] text-text">Parent</p>
              <p className="mt-3 text-sm text-muted">Child profile, fees, meetings, progress</p>
            </div>
          </div>
        </section>

        <section className="panel">
          <p className="text-sm uppercase tracking-[0.3em] text-primary">Login</p>
          <h2 className="mt-3 text-2xl font-semibold text-text">Enter your account</h2>
          <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-text">Email</span>
              <input
                className="input"
                name="email"
                type="email"
                placeholder="name@example.com"
                value={form.email}
                onChange={handleChange}
                required
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-text">Password</span>
              <input
                className="input"
                name="password"
                type="password"
                placeholder="Enter password"
                value={form.password}
                onChange={handleChange}
                required
              />
            </label>

            {error ? (
              <div className="alert-error">{error}</div>
            ) : null}

            <button className="btn-primary w-full" type="submit" disabled={submitting}>
              {submitting ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

export default LoginPage;
