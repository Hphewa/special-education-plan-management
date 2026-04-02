import { Button } from "./ui.jsx";
import { cls } from "../lib/utils.js";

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
  dialogClassName = "",
  bodyClassName = "",
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/35 px-4 py-4 md:py-8">
      <div className="flex min-h-full items-start justify-center">
        <div
          className={cls(
            "flex w-full max-w-lg flex-col overflow-hidden rounded-[30px] border border-[color:var(--line)] bg-white p-6 shadow-[0_28px_60px_rgba(15,23,42,0.18)]",
            "max-h-[calc(100vh-2rem)] md:max-h-[calc(100vh-4rem)]",
            dialogClassName
          )}
        >
          <div className="shrink-0">
          <p className="text-xl font-bold text-slate-900">{title}</p>
          {message ? <p className="mt-2 text-sm leading-6 text-slate-600">{message}</p> : null}
          </div>

          {children ? (
            <div className={cls("mt-5 min-h-0 flex-1 overflow-y-auto pr-1", bodyClassName)}>{children}</div>
          ) : null}

          {!hideActions ? (
            <div className="mt-6 flex shrink-0 flex-col-reverse gap-3 sm:flex-row sm:justify-end">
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
    </div>
  );
}
