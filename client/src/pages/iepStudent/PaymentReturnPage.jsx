import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import StudentStatusBadges from "../../components/students/StudentStatusBadges.jsx";
import { Button, Card, LoadingBlock, Notice, PageIntro } from "../../components/ui.jsx";
import api from "../../lib/api.js";
import {
  formatSriLankanCurrency,
  getEnrolmentLabel,
  getPaymentMethodLabel,
  getPaymentStatusLabel,
  normalizeStudentRecord,
} from "../../lib/studentProfile.js";
import {
  clearRememberedStripeReturnStudent,
  getRememberedStripeReturnStudent,
} from "../../lib/paymentFlow.js";
import { safeMessage } from "../../lib/utils.js";

function SummaryItem({ label, value }) {
  return (
    <div className="rounded-[24px] border border-[color:var(--line)] bg-white/82 px-4 py-4">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <p className="mt-2 text-sm font-semibold leading-6 text-slate-900">{value}</p>
    </div>
  );
}

export default function PaymentReturnPage({ mode = "success" }) {
  const [searchParams] = useSearchParams();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pendingSync, setPendingSync] = useState(false);
  const successPopupShownRef = useRef(false);

  const studentId = useMemo(
    () => getRememberedStripeReturnStudent() || searchParams.get("studentId") || "",
    [searchParams]
  );
  const paymentsPath = student?._id
    ? `/payments?studentId=${encodeURIComponent(student._id)}`
    : "/payments";

  useEffect(() => {
    let active = true;
    let timeoutId;

    async function loadStudent(attempt = 0) {
      if (!studentId) {
        setError("We could not find the payment details. Please return to the payments page and try again.");
        setLoading(false);
        return;
      }

      try {
        const response = await api.get(`/students/${studentId}`);
        if (!active) return;

        const nextStudent = normalizeStudentRecord(response.data);
        const webhookComplete =
          nextStudent.paymentStatus === "PAID_AUTO" ||
          (nextStudent.paymentMethod === "STRIPE" && nextStudent.enrolmentStatus === "ACTIVE");

        setStudent(nextStudent);

        if (mode === "success" && !webhookComplete && attempt < 5) {
          setPendingSync(true);
          timeoutId = window.setTimeout(() => loadStudent(attempt + 1), 2000);
          return;
        }

        setPendingSync(mode === "success" && !webhookComplete);
        clearRememberedStripeReturnStudent();
        setLoading(false);
      } catch (err) {
        if (!active) return;
        setError(safeMessage(err));
        setLoading(false);
      }
    }

    loadStudent();

    return () => {
      active = false;
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, [mode, studentId]);

  useEffect(() => {
    if (mode !== "success" || !student || loading || error || pendingSync || successPopupShownRef.current) {
      return;
    }

    const paymentConfirmed =
      student.paymentStatus === "PAID_AUTO" &&
      student.enrolmentStatus === "ACTIVE";

    if (!paymentConfirmed) return;

    successPopupShownRef.current = true;
    window.alert("Payment is successful.");
  }, [error, loading, mode, pendingSync, student]);

  const title = mode === "success" ? "Payment submitted" : "Stripe checkout canceled";
  const subtitle =
    mode === "success"
      ? "We are refreshing the student payment status using the existing backend student endpoint."
      : "No backend payment rules were changed. You can return and choose either payment option again.";

  return (
    <div className="space-y-6">
      <PageIntro eyebrow="Parent" title={title} subtitle={subtitle} />

      {loading ? (
        <LoadingBlock
          text={
            mode === "success"
              ? "Checking the latest Stripe payment status..."
              : "Loading the latest student payment state..."
          }
        />
      ) : null}

      {!loading && error ? <Notice tone="error">{error}</Notice> : null}

      {!loading && student ? (
        <Card className="border border-[color:var(--line)] bg-white/82">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">
                {student.studentCode}
              </p>
              <p className="mt-2 text-3xl font-bold text-slate-900">{student.fullName}</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Review the latest enrolment and payment state for this student.
              </p>
            </div>
            <StudentStatusBadges
              enrolmentStatus={student.enrolmentStatus}
              paymentStatus={student.paymentStatus}
              paymentMethod={student.paymentMethod}
            />
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <SummaryItem
              label="Enrolment status"
              value={`${getEnrolmentLabel(student.enrolmentStatus)} (${student.enrolmentStatus})`}
            />
            <SummaryItem
              label="Payment status"
              value={`${getPaymentStatusLabel(student.paymentStatus)} (${student.paymentStatus})`}
            />
            <SummaryItem
              label="Payment method"
              value={`${getPaymentMethodLabel(student.paymentMethod)} (${student.paymentMethod})`}
            />
            <SummaryItem
              label="Term fee amount"
              value={formatSriLankanCurrency(student.termFeeAmount)}
            />
          </div>

          <div className="mt-5 space-y-3">
            {mode === "success" && !pendingSync ? (
              <Notice tone="success">
                Stripe checkout returned successfully. Final payment activation is still controlled by your current backend webhook logic.
              </Notice>
            ) : null}
            {mode === "success" && pendingSync ? (
              <Notice tone="info">
                Stripe checkout completed, but the backend webhook may still be finalizing the payment. Please refresh again in a moment if the status has not updated yet.
              </Notice>
            ) : null}
            {mode === "cancel" ? (
              <Notice tone="info">
                Checkout was canceled. You can go back and either retry the Stripe demo flow or upload a bank slip.
              </Notice>
            ) : null}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link to={paymentsPath}>
              <Button>Open payments</Button>
            </Link>
            {student?._id ? (
              <Link to={`/students/${student._id}`}>
                <Button variant="secondary">Return to student profile</Button>
              </Link>
            ) : null}
          </div>
        </Card>
      ) : null}

      {!loading && !student && !error ? (
        <Card className="border border-[color:var(--line)] bg-white/82">
          <div className="space-y-4">
            <Notice tone="info">
              Open the parent payments page to choose a student and continue the existing payment flow.
            </Notice>
            <Link to={paymentsPath}>
              <Button>Go to payments</Button>
            </Link>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
