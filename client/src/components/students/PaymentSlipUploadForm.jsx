import { useMemo, useState } from "react";
import { Button, Field, Input, Notice } from "../ui.jsx";

export default function PaymentSlipUploadForm({
  onSubmit,
  onStripeCheckout,
  submitting = false,
  stripeBusy = false,
  error = "",
  notice = "",
  currentSlipUrl = "",
  currentSlipName = "",
}) {
  const [file, setFile] = useState(null);
  const canSubmit = useMemo(() => Boolean(file) && !submitting, [file, submitting]);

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
    <form className="space-y-4 rounded-[26px] border border-[color:var(--line)] bg-white/78 p-5" onSubmit={handleSubmit}>
      <div>
        <p className="text-lg font-bold text-slate-900">Parent payment actions</p>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          Upload a payment slip for admin review or continue to Stripe checkout.
        </p>
      </div>

      <Field label="Upload payment slip" hint="Accepted formats depend on the backend upload settings.">
        <Input
          type="file"
          accept=".pdf,image/*"
          onChange={(event) => setFile(event.target.files?.[0] || null)}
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

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={!canSubmit}>
          {submitting ? "Uploading..." : "Upload slip"}
        </Button>
        <Button type="button" variant="accent" disabled={stripeBusy} onClick={onStripeCheckout}>
          {stripeBusy ? "Redirecting..." : "Pay with Stripe"}
        </Button>
      </div>

      {notice ? <Notice tone="success">{notice}</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}
    </form>
  );
}
