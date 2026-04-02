const STRIPE_RETURN_STUDENT_KEY = "sep-stripe-return-student-id";

export function rememberStripeReturnStudent(studentId) {
  if (!studentId) return;
  window.localStorage.setItem(STRIPE_RETURN_STUDENT_KEY, studentId);
}

export function getRememberedStripeReturnStudent() {
  return window.localStorage.getItem(STRIPE_RETURN_STUDENT_KEY) || "";
}

export function clearRememberedStripeReturnStudent() {
  window.localStorage.removeItem(STRIPE_RETURN_STUDENT_KEY);
}
