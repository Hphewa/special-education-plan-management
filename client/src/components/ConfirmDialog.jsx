import { Button } from "./ui.jsx";

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  confirmVariant = "primary",
  onConfirm,
  onCancel,
  children,
  busy = false,
  hideActions = false,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 px-4">
      <div className="w-full max-w-lg rounded-[30px] border border-[color:var(--line)] bg-white p-6 shadow-[0_28px_60px_rgba(15,23,42,0.18)]">
        <div>
          <p className="text-xl font-bold text-slate-900">{title}</p>
          {message ? <p className="mt-2 text-sm leading-6 text-slate-600">{message}</p> : null}
        </div>

        {children ? <div className="mt-5">{children}</div> : null}

        {!hideActions ? (
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={onCancel} disabled={busy}>
              {cancelLabel}
            </Button>
            <Button variant={confirmVariant} onClick={onConfirm} disabled={busy}>
              {busy ? "Working..." : confirmLabel}
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
