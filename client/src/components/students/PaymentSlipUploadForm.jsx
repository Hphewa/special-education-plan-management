import { useMemo, useState } from "react";
import { Button, Field, Input, Notice } from "../ui.jsx";

export default function PaymentSlipUploadForm({
  onSubmit,
  submitting = false,
  error = "",
  notice = "",
  currentSlipUrl = "",
  currentSlipName = "",
  disabled = false,
}) {
  const [file, setFile] = useState(null);
  const canSubmit = useMemo(
    () => Boolean(file) && !submitting && !disabled,
    [disabled, file, submitting]
  );

  async function handleSubmit(event) {
    event.preventDefault();
    if (!file) return;
    const ok = await onSubmit?.(file);
    if (ok) {
      setFile(null);
      event.target.reset();
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <div>
        <p className="text-lg font-bold text-slate-900">Upload Bank Slip</p>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          Upload your payment receipt for admin approval using the existing slip flow.
        </p>
      </div>

      <Field label="Choose receipt file" hint="Accepted formats depend on the current backend upload settings.">
        <Input
          type="file"
          accept=".pdf,image/*"
          onChange={(event) => setFile(event.target.files?.[0] || null)}
          disabled={disabled || submitting}
        />
      </Field>

      {file ? (
        <p className="text-sm text-slate-600">
          Selected file: <span className="font-semibold text-slate-900">{file.name}</span>
        </p>
      ) : null}

      {currentSlipUrl ? (
        <a
          href={currentSlipUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex text-sm font-semibold text-[color:var(--accent-deep)] underline-offset-4 hover:underline"
        >
          View current slip{currentSlipName ? `: ${currentSlipName}` : ""}
        </a>
      ) : null}

      <Button type="submit" disabled={!canSubmit} className="w-full sm:w-auto">
        {submitting ? "Uploading..." : "Upload Slip"}
      </Button>

      {notice ? <Notice tone="success">{notice}</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}
    </form>
  );
}
