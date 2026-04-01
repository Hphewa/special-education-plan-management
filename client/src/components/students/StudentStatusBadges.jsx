import { Badge } from "../ui.jsx";
import {
  getEnrolmentTone,
  getPaymentMethodTone,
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
        <Badge tone={getEnrolmentTone(enrolmentStatus)}>{enrolmentStatus}</Badge>
      ) : null}
      {paymentStatus ? (
        <Badge tone={getPaymentStatusTone(paymentStatus)}>{paymentStatus}</Badge>
      ) : null}
      {showPaymentMethod && paymentMethod ? (
        <Badge tone={getPaymentMethodTone(paymentMethod)}>{paymentMethod}</Badge>
      ) : null}
    </div>
  );
}
