import { useMemo, useState } from "react";
import api from "../../lib/api.js";
import {
  clearRememberedStripeReturnStudent,
  extractCheckoutResponsePayload,
  getStripePublishableKey,
  isStripePublishableKey,
  rememberStripeReturnStudent,
} from "../../lib/paymentFlow.js";
import {
  formatSriLankanCurrency,
  getEnrolmentLabel,
  getEnrolmentTone,
  getPaymentMethodLabel,
  getPaymentMethodTone,
  getPaymentStatusLabel,
  getPaymentStatusTone,
  toBackendAssetUrl,
} from "../../lib/studentProfile.js";
import { cls, formatDateTime, safeMessage } from "../../lib/utils.js";
import { Badge, Card, Notice } from "../ui.jsx";
import PaymentSlipUploadForm from "./PaymentSlipUploadForm.jsx";
import StripeCheckoutButton from "./StripeCheckoutButton.jsx";
import StudentStatusBadges from "./StudentStatusBadges.jsx";

function SummaryTile({ label, value, hint }) {
  return (
    <div className="rounded-[24px] border border-[color:var(--line)] bg-white/78 px-4 py-4">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <div className="mt-3">
        {typeof value === "string" ? <p className="text-base font-semibold text-slate-900">{value}</p> : value}
      </div>
      {hint ? <p className="mt-2 text-xs leading-5 text-slate-500">{hint}</p> : null}
    </div>
  );
}

function StatusBadgeTile({ label, tone, text, rawValue }) {
  return (
    <SummaryTile
      label={label}
      value={
        <Badge tone={tone} className="text-[0.8rem]">
          {text}
        </Badge>
      }
      hint={rawValue ? `Backend value: ${rawValue}` : ""}
    />
  );
}

function OptionCard({ title, subtitle, children, className = "" }) {
  return (
    <div
      className={cls(
        "rounded-[28px] border border-[color:var(--line)] bg-[linear-gradient(180deg,rgba(255,255,255,0.96),rgba(246,244,239,0.96))] p-5 shadow-[0_16px_34px_rgba(102,95,76,0.08)]",
        className
      )}
    >
      <p className="text-xl font-bold text-slate-900">{title}</p>
      <p className="mt-2 text-sm leading-6 text-slate-600">{subtitle}</p>
      <div className="mt-5">{children}</div>
    </div>
  );
}

export default function PaymentOptionsSection({
  student,
  onRefresh,
  className = "",
}) {
  const [slipSubmitting, setSlipSubmitting] = useState(false);
  const [stripeBusy, setStripeBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const currentSlipUrl = useMemo(
    () => toBackendAssetUrl(student?.paymentSlip?.url),
    [student?.paymentSlip?.url]
  );

  const slipUploadedText = useMemo(() => {
    if (!student?.paymentSlip?.url) return "You have not uploaded a payment receipt yet.";

    return `${student.paymentSlip?.name || "Payment slip"} uploaded ${formatDateTime(
      student.paymentSlip?.uploadedAt
    )}`;
  }, [student?.paymentSlip]);

  async function handleSlipUpload(file) {
    if (!student?._id) return false;

    setSlipSubmitting(true);
    setError("");
    setNotice("");

    try {
      const body = new FormData();
      body.append("slip", file);

      const response = await api.post(`/payments/students/${student._id}/slip`, body, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      await onRefresh?.();
      setNotice(response.data?.message || "Slip uploaded. Waiting for admin approval.");
      return true;
    } catch (err) {
      setError(safeMessage(err));
      return false;
    } finally {
      setSlipSubmitting(false);
    }
  }

  async function handleStripeCheckout() {
    if (!student?._id || stripeBusy) return;

    setStripeBusy(true);
    setError("");
    setNotice("");

    try {
      rememberStripeReturnStudent(student._id);
      const response = await api.post("/payments/stripe/checkout-session", {
        studentId: student._id,
      });

      const { checkoutUrl, sessionId } = extractCheckoutResponsePayload(response);

      if (checkoutUrl) {
        window.location.href = checkoutUrl;
        return;
      }

      if (sessionId) {
        const stripeFactory = window.Stripe;
        const publishableKey = getStripePublishableKey();

        if (typeof stripeFactory !== "function") {
          throw new Error("Unable to start online payment. Stripe Checkout is not available in this frontend.");
        }

        if (!isStripePublishableKey(publishableKey)) {
          throw new Error("Unable to start online payment. Stripe publishable key is missing or invalid.");
        }

        const stripe = stripeFactory(publishableKey);
        if (!stripe?.redirectToCheckout) {
          throw new Error("Unable to start online payment. Stripe Checkout is not available in this frontend.");
        }

        const result = await stripe.redirectToCheckout({ sessionId });
        if (result?.error) {
          throw new Error(result.error.message || "Unable to start online payment. Invalid checkout response.");
        }

        return;
      }

      throw new Error("Unable to start online payment. Invalid checkout response.");
    } catch (err) {
      clearRememberedStripeReturnStudent();
      setError(safeMessage(err));
      setStripeBusy(false);
    }
  }

  return (
    <Card className={cls("border border-[color:var(--line)] bg-white/82", className)}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xl font-bold text-slate-900">Enrolment and payment</p>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Choose how you want to complete the term fee for this student using the current backend payment flow.
          </p>
        </div>
        <StudentStatusBadges
          enrolmentStatus={student?.enrolmentStatus}
          paymentStatus={student?.paymentStatus}
          paymentMethod={student?.paymentMethod}
          className="lg:justify-end"
        />
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatusBadgeTile
          label="Enrolment status"
          tone={getEnrolmentTone(student?.enrolmentStatus)}
          text={getEnrolmentLabel(student?.enrolmentStatus)}
          rawValue={student?.enrolmentStatus}
        />
        <StatusBadgeTile
          label="Payment status"
          tone={getPaymentStatusTone(student?.paymentStatus)}
          text={getPaymentStatusLabel(student?.paymentStatus)}
          rawValue={student?.paymentStatus}
        />
        <StatusBadgeTile
          label="Payment method"
          tone={getPaymentMethodTone(student?.paymentMethod)}
          text={getPaymentMethodLabel(student?.paymentMethod)}
          rawValue={student?.paymentMethod}
        />
        <SummaryTile
          label="Term fee amount"
          value={formatSriLankanCurrency(student?.termFeeAmount)}
          hint="Taken directly from the current student record."
        />
      </div>

      <div className="mt-5">
        <Notice tone="info">
          Demo mode: use Stripe test payment details only.
        </Notice>
      </div>

      {notice ? <div className="mt-5"><Notice tone="success">{notice}</Notice></div> : null}
      {error ? <div className="mt-5"><Notice tone="error">{error}</Notice></div> : null}

      <div className="mt-6">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-slate-500">
          Choose payment method
        </p>
        <div className="mt-4 grid gap-5 xl:grid-cols-2">
          <OptionCard
            title="Pay Online"
            subtitle="Secure demo card payment"
            className="border-[#D9E3FF] bg-[linear-gradient(180deg,rgba(244,247,255,0.98),rgba(255,255,255,0.96))]"
          >
            <StripeCheckoutButton onCheckout={handleStripeCheckout} busy={stripeBusy} />
          </OptionCard>

          <OptionCard
            title="Upload Bank Slip"
            subtitle="Upload your payment receipt so the school can review and confirm it."
          >
            <PaymentSlipUploadForm
              onSubmit={handleSlipUpload}
              submitting={slipSubmitting}
              error=""
              notice=""
              currentSlipUrl={currentSlipUrl}
              currentSlipName={student?.paymentSlip?.name || ""}
              disabled={stripeBusy}
            />
            <div className="mt-4 rounded-[22px] bg-[#F7F4ED] px-4 py-3 text-sm leading-6 text-slate-600">
              <p>{slipUploadedText}</p>
              <p className="mt-2">
                Once you upload it, your child's payment will stay under review until the school approves it.
              </p>
            </div>
          </OptionCard>
        </div>
      </div>
    </Card>
  );
}
