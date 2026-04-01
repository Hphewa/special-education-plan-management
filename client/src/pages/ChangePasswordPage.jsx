import { useState } from "react";
import { Link } from "react-router-dom";
import PasswordField from "../components/PasswordField.jsx";
import { useAuth } from "../context/useAuth.jsx";
import { Button, Card, Notice, PageIntro } from "../components/ui.jsx";
import api from "../lib/api.js";
import { validateChangePasswordForm } from "../lib/accountValidation.js";
import { safeMessage } from "../lib/utils.js";

export default function ChangePasswordPage() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validateChangePasswordForm(form);
    setErrors(validationErrors);
    setError("");
    setSuccess("");
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      const response = await api.put("/auth/change-password", {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      setSuccess(response.data.message || "Password updated.");
      setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 xl:px-10">
      <PageIntro
        eyebrow="Account security"
        title="Change your password"
        subtitle="Update your BrightPath password using the same backend validation and secure hashing flow already implemented on the server."
        actions={
          <Link to="/profile">
            <Button variant="secondary">Back to profile</Button>
          </Link>
        }
      />

      <Card className="border border-[color:var(--line)] bg-white/82">
        <div className="flex flex-col gap-2">
          <p className="text-xl font-semibold text-slate-900">Update login password</p>
          <p className="text-sm leading-6 text-slate-600">
            Signed in as {user?.fullName}. The backend will reject incorrect current passwords and weak new passwords.
          </p>
        </div>

        <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
          <PasswordField
            label="Current password"
            value={form.currentPassword}
            onChange={(event) => setForm((current) => ({ ...current, currentPassword: event.target.value }))}
            error={errors.currentPassword}
            autoComplete="current-password"
            required
          />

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

          <Button type="submit" disabled={submitting}>
            {submitting ? "Updating..." : "Save password"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
