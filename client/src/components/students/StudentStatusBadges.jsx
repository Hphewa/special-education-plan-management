import { Badge } from "../ui.jsx";
import {
  getEnrolmentLabel,
  getEnrolmentTone,
  getPaymentMethodLabel,
  getPaymentMethodTone,
  getPaymentStatusLabel,
  getPaymentStatusTone,
} from "../../lib/studentProfile.js";

export default function StudentStatusBadges({
  enrolmentStatus,
  paymentStatus,
  paymentMethod,
  showPaymentMethod = true,
  className = "",
}) {
  return (
    <div className={`flex flex-wrap gap-2 ${className}`.trim()}>
      {enrolmentStatus ? (
        <Badge tone={getEnrolmentTone(enrolmentStatus)}>{getEnrolmentLabel(enrolmentStatus)}</Badge>
      ) : null}
      {paymentStatus ? (
        <Badge tone={getPaymentStatusTone(paymentStatus)}>{getPaymentStatusLabel(paymentStatus)}</Badge>
      ) : null}
      {showPaymentMethod && paymentMethod ? (
        <Badge tone={getPaymentMethodTone(paymentMethod)}>{getPaymentMethodLabel(paymentMethod)}</Badge>
      ) : null}
    </div>
  );
}
