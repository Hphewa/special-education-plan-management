import { Button, Field, Input, Notice, Select } from "../ui.jsx";
import PasswordField from "../PasswordField.jsx";
import { ROLE_OPTIONS } from "../../lib/accountValidation.js";

export default function UserForm({
  mode = "create",
  form,
  errors,
  formError,
  submitting,
  submitLabel,
  onChange,
  onSubmit,
  onCancel,
}) {
  const isCreate = mode === "create";
  const phoneHint = isCreate
    ? "Optional. Must be 10 digits if provided."
    : "Optional. Must be 9 to 12 digits if provided.";

  return (
    <form className="space-y-4" onSubmit={onSubmit}>
      <Field label="Full name">
        <Input
          value={form.fullName}
          onChange={(event) => onChange("fullName", event.target.value)}
          placeholder="Enter the user's full name"
          required
        />
        {errors.fullName ? <span className="mt-2 block text-xs leading-5 text-[#a04d66]">{errors.fullName}</span> : null}
      </Field>

      {isCreate ? (
        <Field label="Email address">
          <Input
            type="email"
            value={form.email}
            onChange={(event) => onChange("email", event.target.value)}
            placeholder="name@example.com"
            required
          />
          {errors.email ? <span className="mt-2 block text-xs leading-5 text-[#a04d66]">{errors.email}</span> : null}
        </Field>
      ) : null}

      <Field label="Phone" hint={!errors.phone ? phoneHint : undefined}>
        <Input
          value={form.phone}
          onChange={(event) => onChange("phone", event.target.value)}
          placeholder="0771234567"
          inputMode={isCreate ? "numeric" : undefined}
          pattern={isCreate ? "[0-9]*" : undefined}
          maxLength={isCreate ? 10 : undefined}
        />
        {errors.phone ? <span className="mt-2 block text-xs leading-5 text-[#a04d66]">{errors.phone}</span> : null}
      </Field>

      <Field label="Role">
        <Select value={form.role} onChange={(event) => onChange("role", event.target.value)}>
          {ROLE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
        {errors.role ? <span className="mt-2 block text-xs leading-5 text-[#a04d66]">{errors.role}</span> : null}
      </Field>

      {!isCreate ? (
        <Field label="Account status">
          <Select
            value={String(form.isActive)}
            onChange={(event) => onChange("isActive", event.target.value === "true")}
          >
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </Select>
        </Field>
      ) : null}

      {isCreate ? (
        <PasswordField
          label="Temporary password"
          value={form.password}
          onChange={(event) => onChange("password", event.target.value)}
          placeholder="Create a strong password"
          autoComplete="new-password"
          error={errors.password}
          hint="Use 8+ characters with an uppercase letter, number, and special character."
          required
        />
      ) : null}

      {formError ? <Notice tone="error">{formError}</Notice> : null}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {onCancel ? (
          <Button type="button" variant="secondary" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" disabled={submitting}>
          {submitting ? "Saving..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
