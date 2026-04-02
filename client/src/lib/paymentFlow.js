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

export function extractCheckoutResponsePayload(response) {
  const data = response?.data || {};

  const checkoutUrl =
    data.url ||
    data.checkoutUrl ||
    response?.url ||
    response?.checkoutUrl ||
    "";

  const sessionId =
    data.sessionId ||
    response?.sessionId ||
    "";

  return {
    checkoutUrl: typeof checkoutUrl === "string" ? checkoutUrl.trim() : "",
    sessionId: typeof sessionId === "string" ? sessionId.trim() : "",
  };
}

export function getStripePublishableKey() {
  const key = String(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || "").trim();
  return key;
}

export function isStripePublishableKey(key) {
  return /^pk_(test|live)_/i.test(String(key || "").trim());
}
