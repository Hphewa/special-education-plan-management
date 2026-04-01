import { Button, Notice } from "../ui.jsx";

export default function PaymentApprovalActions({
  visible,
  busy = false,
  error = "",
  onApprove,
  onReject,
}) {
  if (!visible) return null;

  return (
    <div className="space-y-3 rounded-[26px] border border-[color:var(--line)] bg-white/78 p-5">
      <div>
        <p className="text-lg font-bold text-slate-900">Payment approval</p>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          This slip is waiting for admin review. Approving it will activate the student.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button onClick={onApprove} disabled={busy}>
          {busy ? "Working..." : "Approve slip"}
        </Button>
        <Button variant="danger" onClick={onReject} disabled={busy}>
          {busy ? "Working..." : "Reject slip"}
        </Button>
      </div>
      {error ? <Notice tone="error">{error}</Notice> : null}
    </div>
  );
}
