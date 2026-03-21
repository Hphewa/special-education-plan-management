import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { Button, Card, Field, Input, Notice } from "../components/ui.jsx";
import { safeMessage } from "../lib/utils.js";

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (isAuthenticated) return <Navigate to="/" replace />;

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
    <div className="app-grid min-h-screen px-4 py-8">
      <div className="mx-auto grid w-full max-w-7xl gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="glass rounded-[36px] p-8 text-slate-900 lg:p-12">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-[color:var(--brand)]">
            Inclusive Learning
          </p>
          <h1 className="section-title mt-6 max-w-3xl text-5xl font-black leading-tight lg:text-7xl">
            Build and manage special education plans with clarity.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-slate-600">
            One system for student profiles, IEP plans, activities, family coordination,
            meetings, and payments.
          </p>
        </div>

        <Card className="self-center rounded-[36px] p-8 lg:p-10">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-[color:var(--accent)]">
            Sign In
          </p>
          <h2 className="section-title mt-4 text-3xl font-bold">Welcome back</h2>
          <p className="mt-2 text-sm text-slate-600">
            Use the account credentials created from the backend admin panel.
          </p>

          <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
            <Field label="Email">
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
              {loading ? "Signing in..." : "Access Workspace"}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
