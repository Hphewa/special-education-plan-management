import { Button } from "../ui.jsx";

export default function StripeCheckoutButton({
  onCheckout,
  busy = false,
  disabled = false,
}) {
  return (
    <div className="space-y-4">
      <div className="space-y-2 text-sm leading-6 text-slate-600">
        <p>Demo mode: use Stripe test payment details only.</p>
      </div>
      <Button
        type="button"
        variant="accent"
        className="w-full sm:w-auto"
        disabled={busy || disabled}
        onClick={onCheckout}
      >
        {busy ? "Redirecting..." : "Pay with Card"}
      </Button>
    </div>
  );
}
