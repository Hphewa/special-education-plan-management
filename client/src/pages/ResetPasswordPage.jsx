import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AuthPageFrame from "../components/AuthPageFrame.jsx";
import PasswordField from "../components/PasswordField.jsx";
import { Button, Card, Input, Notice } from "../components/ui.jsx";
import api from "../lib/api.js";
import { validateResetPasswordForm } from "../lib/accountValidation.js";
import { safeMessage } from "../lib/utils.js";

const resetPoints = [
  "Use the token from the reset email sent by the backend.",
  "The new password must follow the same strong-password rule as the API.",
  "After success, you can return to the login page immediately.",
];

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({
    email: searchParams.get("email") || "",
    token: searchParams.get("token") || "",
    newPassword: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setForm((current) => ({
      ...current,
      email: searchParams.get("email") || current.email,
      token: searchParams.get("token") || current.token,
    }));
  }, [searchParams]);

  async function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validateResetPasswordForm(form);
    setErrors(validationErrors);
    setError("");
    setSuccess("");
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      const response = await api.post("/auth/reset-password", {
        email: form.email.trim(),
        token: form.token.trim(),
        newPassword: form.newPassword,
      });
      setSuccess(response.data.message || "Password reset successful.");
      setTimeout(() => navigate("/login", { replace: true }), 1400);
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthPageFrame
      eyebrow="Set a new password"
      title="Create a strong new password and return to BrightPath safely."
      subtitle="This page follows the existing backend reset flow, including the required email, token, and strong password validation."
      aside={resetPoints.map((item) => (
        <div key={item} className="rounded-[24px] bg-white/76 px-4 py-4 text-sm leading-6 text-slate-700">
          {item}
        </div>
      ))}
    >
      <Card className="self-start p-6 md:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.28em] text-[color:var(--accent-deep)]">
          Reset password
        </p>
        <h2 className="section-title mt-4 text-3xl font-bold text-slate-900">Update your password</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          If your reset link already contains the token and email, they will appear here automatically.
        </p>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-800">Email address</span>
            <Input
              type="email"
              value={form.email}
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              autoComplete="email"
              required
            />
            {errors.email ? <span className="mt-2 block text-xs leading-5 text-[#a04d66]">{errors.email}</span> : null}
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-800">Reset token</span>
            <Input
              value={form.token}
              onChange={(event) => setForm((current) => ({ ...current, token: event.target.value }))}
              placeholder="Paste the token from your email"
              required
            />
            {errors.token ? <span className="mt-2 block text-xs leading-5 text-[#a04d66]">{errors.token}</span> : null}
          </label>

          <PasswordField
            label="New password"
            value={form.newPassword}
            onChange={(event) => setForm((current) => ({ ...current, newPassword: event.target.value }))}
            error={errors.newPassword}
            hint="Use 8+ characters with an uppercase letter, number, and special character."
            autoComplete="new-password"
            required
          />

          <PasswordField
            label="Confirm new password"
            value={form.confirmPassword}
            onChange={(event) => setForm((current) => ({ ...current, confirmPassword: event.target.value }))}
            error={errors.confirmPassword}
            autoComplete="new-password"
            required
          />

          {success ? <Notice tone="success">{success}</Notice> : null}
          {error ? <Notice tone="error">{error}</Notice> : null}

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? "Updating..." : "Reset password"}
          </Button>
        </form>
      </Card>
    </AuthPageFrame>
  );
}
