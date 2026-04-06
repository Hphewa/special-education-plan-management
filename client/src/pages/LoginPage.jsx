import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import AuthPageFrame from "../components/AuthPageFrame.jsx";
import PasswordField from "../components/PasswordField.jsx";
import { useAuth } from "../context/useAuth.jsx";
import { Button, Card, Input, Notice } from "../components/ui.jsx";
import { validateLoginForm } from "../lib/accountValidation.js";
import { safeMessage } from "../lib/utils.js";
import loginBackgroundImage from "../images/login.jpg";

const loginHighlights = [
  "Your account is set up by the BrightPath administration team.",
  "Teachers, parents, and admins each have a personalised workspace based on their role.",
  "If you have trouble signing in, contact the BrightPath office for account support.",
];

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (isAuthenticated) return <Navigate to="/dashboard" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validateLoginForm(form);
    setErrors(validationErrors);
    setError("");
    if (Object.keys(validationErrors).length > 0) return;

    setLoading(true);
    try {
      await login(form.email.trim(), form.password);
    } catch (err) {
      const message = safeMessage(err, "Unable to sign in. Please try again.");
      setError(
        message.toLowerCase().includes("invalid credentials")
          ? "Invalid email address or password. Please try again."
          : message
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthPageFrame
      eyebrow="Welcome back"
      title="Sign in to your BrightPath account."
      subtitle="Access your personalised portal to manage student plans, meetings, and progress updates."
      heroBackgroundImage={loginBackgroundImage}
      aside={loginHighlights.map((item) => (
        <div key={item} className="rounded-[24px] bg-white/76 px-4 py-4 text-sm leading-6 text-slate-700">
          {item}
        </div>
      ))}
    >
      <Card className="self-start p-6 md:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.28em] text-[color:var(--accent-deep)]">
          Sign in
        </p>
        <h2 className="section-title mt-4 text-3xl font-bold text-slate-900">Sign in to BrightPath</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Enter the email address and password provided to you by the BrightPath team.
        </p>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-800">Email address</span>
            <Input
              type="email"
              value={form.email}
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              placeholder="name@gmail.com"
              autoComplete="email"
              required
            />
            {errors.email ? <span className="mt-2 block text-xs leading-5 text-[#a04d66]">{errors.email}</span> : null}
          </label>

          <PasswordField
            label="Password"
            value={form.password}
            onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
            placeholder="Enter your password"
            autoComplete="current-password"
            error={errors.password}
            required
          />

          {error ? <Notice tone="error">{error}</Notice> : null}

          <div className="text-sm">
            <Link to="/forgot-password" className="font-medium text-[color:var(--brand-deep)] transition hover:text-[color:var(--brand)]">
              Forgot password?
            </Link>
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Signing in..." : "Login"}
          </Button>
        </form>
      </Card>
    </AuthPageFrame>
  );
}
