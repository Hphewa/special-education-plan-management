import { useState } from "react";
import AuthPageFrame from "../components/AuthPageFrame.jsx";
import { Button, Card, Input, Notice } from "../components/ui.jsx";
import api from "../lib/api.js";
import { validateForgotPasswordForm } from "../lib/accountValidation.js";
import { safeMessage } from "../lib/utils.js";

const supportPoints = [
  "Enter the email address linked to your account.",
  "If the account exists, the backend sends the reset instructions.",
  "No account details are exposed during this flow.",
];

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validateForgotPasswordForm({ email });
    setFieldError(validationErrors.email || "");
    setError("");
    setSuccess("");
    if (validationErrors.email) return;

    setSubmitting(true);
    try {
      const response = await api.post("/auth/forgot-password", { email: email.trim() });
      setSuccess(response.data.message || "If the email exists, a reset link has been sent.");
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthPageFrame
      eyebrow="Password support"
      title="Reset access without calling your school office."
      subtitle="Use the email already stored in the system and BrightPath will follow the backend reset process exactly."
      aside={supportPoints.map((item) => (
        <div key={item} className="rounded-[24px] bg-white/76 px-4 py-4 text-sm leading-6 text-slate-700">
          {item}
        </div>
      ))}
    >
      <Card className="self-start p-6 md:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.28em] text-[color:var(--accent-deep)]">
          Forgot password
        </p>
        <h2 className="section-title mt-4 text-3xl font-bold text-slate-900">Request a reset link</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          The backend will send the same neutral success message whether the email exists or not.
        </p>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-800">Email address</span>
            <Input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.com"
              autoComplete="email"
              required
            />
            {fieldError ? <span className="mt-2 block text-xs leading-5 text-[#a04d66]">{fieldError}</span> : null}
          </label>

          {success ? <Notice tone="success">{success}</Notice> : null}
          {error ? <Notice tone="error">{error}</Notice> : null}

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? "Sending..." : "Send reset link"}
          </Button>
        </form>
      </Card>
    </AuthPageFrame>
  );
}
