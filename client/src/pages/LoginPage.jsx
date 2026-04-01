import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import BrandLogo from "../components/BrandLogo.jsx";
import Footer from "../components/Footer.jsx";
import { useAuth } from "../context/useAuth.jsx";
import { Button, Card, Field, Input, Notice } from "../components/ui.jsx";
import { safeMessage } from "../lib/utils.js";
import { SYSTEM_NAME } from "../lib/appMeta.js";

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      await login(email, password);
    } catch (err) {
      setError(safeMessage(err, "Login failed."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-grid min-h-screen px-4 py-5 md:px-6 md:py-6">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <div className="flex items-center justify-between rounded-[28px] border border-white/60 bg-white/65 px-5 py-4 shadow-[0_12px_30px_rgba(111,110,92,0.08)]">
          <div className="flex items-center gap-3">
            <BrandLogo compact />
            <div>
              <p className="section-title text-xl font-bold text-slate-900">{SYSTEM_NAME}</p>
              <p className="text-sm text-slate-600">Sign in to access your role-based workspace.</p>
            </div>
          </div>
          <Link to="/">
            <Button variant="secondary">Back to home</Button>
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.08fr_0.92fr]">
          <section className="relative overflow-hidden rounded-[38px] border border-white/70 bg-white/72 px-7 py-8 shadow-[var(--shadow-soft)] md:px-10 md:py-12">
            <div className="absolute -left-8 top-10 h-40 w-40 rounded-full bg-[color:var(--accent)]/60 blur-3xl" />
            <div className="absolute bottom-0 right-10 h-36 w-36 rounded-full bg-[color:var(--highlight)]/55 blur-3xl" />

            <div className="relative">
              <p className="text-xs font-bold uppercase tracking-[0.3em] text-[color:var(--accent-deep)]">
                Welcome back
              </p>
              <h1 className="section-title mt-6 max-w-3xl text-4xl font-bold leading-tight text-slate-900 md:text-6xl">
                Log in to continue supporting students with clarity.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-8 text-slate-600">
                Use the same existing login flow and account credentials. The frontend has been simplified, but your
                backend-connected permissions and actions stay the same.
              </p>

              <div className="mt-8 grid gap-4 md:grid-cols-3">
                {[
                  "Clearer navigation for each role",
                  "Better spacing on desktop and mobile",
                  "Consistent forms, cards, and status views",
                ].map((item) => (
                  <div key={item} className="rounded-[24px] bg-white/76 px-4 py-4 text-sm leading-6 text-slate-700">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </section>

          <Card className="self-start p-6 md:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-[color:var(--accent-deep)]">
              Sign in
            </p>
            <h2 className="section-title mt-4 text-3xl font-bold text-slate-900">Access your workspace</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Teachers, admins, and parents can continue using their current accounts.
            </p>

            <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
              <Field label="Email address">
                <Input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="teacher@school.com"
                  required
                />
              </Field>

              <Field label="Password">
                <Input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  required
                />
              </Field>

              {error ? <Notice tone="error">{error}</Notice> : null}

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Signing in..." : "Login"}
              </Button>
            </form>
          </Card>
        </div>

        <Footer />
      </div>
    </div>
  );
}
