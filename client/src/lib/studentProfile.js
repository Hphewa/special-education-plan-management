import { isValidEmail, isValidPhone } from "./accountValidation.js";

export const STUDENT_GENDER_OPTIONS = [
  { value: "MALE", label: "Male" },
  { value: "FEMALE", label: "Female" },
  { value: "OTHER", label: "Other" },
];

export const STUDENT_CATEGORY_OPTIONS = [
  { value: "SPECIFIC_LEARNING_DISABILITIES", label: "Specific learning disabilities" },
  { value: "AUTISM_SPECTRUM_DISORDER_ASD", label: "Autism spectrum disorder (ASD)" },
  { value: "ADHD", label: "ADHD" },
  { value: "SPEECH_LANGUAGE_DISORDERS", label: "Speech and language disorders" },
  { value: "OTHER", label: "Other" },
];

export const COMMUNICATION_MODE_OPTIONS = [
  { value: "", label: "Select communication mode" },
  { value: "VERBAL", label: "Verbal" },
  { value: "NON_VERBAL", label: "Non verbal" },
  { value: "ASSISTIVE", label: "Assistive" },
];

export const PREFERRED_SEATING_OPTIONS = [
  { value: "", label: "Select preferred seating" },
  { value: "FRONT", label: "Front" },
  { value: "MIDDLE", label: "Middle" },
  { value: "BACK", label: "Back" },
];

export const REINFORCEMENT_TYPE_OPTIONS = [
  { value: "", label: "Select reinforcement type" },
  { value: "PRAISE", label: "Praise" },
  { value: "TOKEN", label: "Token" },
  { value: "BREAKS", label: "Breaks" },
];

export const SPEECH_LEVEL_OPTIONS = [
  { value: "", label: "Select speech level" },
  { value: "MILD", label: "Mild" },
  { value: "MODERATE", label: "Moderate" },
  { value: "SEVERE", label: "Severe" },
];

export const THERAPY_FREQUENCY_OPTIONS = [
  { value: "", label: "Select therapy frequency" },
  { value: "WEEKLY", label: "Weekly" },
  { value: "BI_WEEKLY", label: "Bi-weekly" },
  { value: "MONTHLY", label: "Monthly" },
];

export const BOOLEAN_SELECT_OPTIONS = [
  { value: "", label: "Not set" },
  { value: "true", label: "Yes" },
  { value: "false", label: "No" },
];

export const ENROLMENT_FILTER_OPTIONS = [
  { value: "ALL", label: "All enrolment statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "ACTIVE", label: "Active" },
];

export const PAYMENT_STATUS_FILTER_OPTIONS = [
  { value: "ALL", label: "All payment statuses" },
  { value: "NOT_PAID", label: "Not paid" },
  { value: "PENDING_APPROVAL", label: "Pending approval" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "PAID_AUTO", label: "Paid automatically" },
];

export const PAYMENT_METHOD_FILTER_OPTIONS = [
  { value: "ALL", label: "All payment methods" },
  { value: "NONE", label: "None" },
  { value: "SLIP", label: "Slip" },
  { value: "STRIPE", label: "Stripe" },
];

const ENROLMENT_LABELS = {
  PENDING: "Pending",
  ACTIVE: "Active",
};

const PAYMENT_STATUS_LABELS = {
  NOT_PAID: "Not paid",
  PENDING_APPROVAL: "Pending approval",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  PAID_AUTO: "Paid automatically",
};

const PAYMENT_METHOD_LABELS = {
  NONE: "Not selected",
  SLIP: "Bank slip",
  STRIPE: "Online payment",
};

export function emptyStudentForm() {
  return {
    fullName: "",
    dob: "",
    gender: "MALE",
    studentClass: "",
    assignedTeacher: "",
    adminTeacherNotes: "",
    parentUserId: "",
    parentName: "",
    parentPhone: "",
    parentEmail: "",
    parentNIC: "",
    parentJob: "",
    parentAddress: "",
    category: "SPECIFIC_LEARNING_DISABILITIES",
    categoryOther: "",
    primaryChallenges: "",
    strengths: "",
    medicalNotes: "",
    emergencyNotes: "",
    termFeeAmount: "",
    communicationMode: "",
    sensoryTriggers: "",
    preferredRoutine: "",
    attentionSpanMinutes: "",
    preferredSeating: "",
    reinforcementType: "",
    speechLevel: "",
    therapyFrequency: "",
    keyWordsToPractice: "",
    readingLevel: "",
    writingDifficulty: "",
    writingDifficultyNotes: "",
    mathDifficulty: "",
    mathDifficultyNotes: "",
  };
}

function booleanToFormValue(value) {
  if (value === true) return "true";
  if (value === false) return "false";
  return "";
}

function formValueToBoolean(value) {
  if (value === "true") return true;
  if (value === "false") return false;
  return null;
}

export function normalizeStudentRecord(student) {
  if (!student) return null;

  return {
    ...student,
    _id: student._id || "",
    studentCode: student.studentCode || "",
    parentInfo: student.parentInfo || {},
    profileExtensions: student.profileExtensions || {},
    emergencyUploads: Array.isArray(student.emergencyUploads) ? student.emergencyUploads : [],
    paymentSlip: student.paymentSlip || {},
    stripe: student.stripe || {},
  };
}

export function studentToForm(student) {
  const normalized = normalizeStudentRecord(student);
  const parentInfo = normalized?.parentInfo || {};
  const profileExtensions = normalized?.profileExtensions || {};

  return {
    fullName: normalized?.fullName || "",
    dob: normalized?.dob ? new Date(normalized.dob).toISOString().slice(0, 10) : "",
    gender: normalized?.gender || "MALE",
    studentClass: normalized?.studentClass || "",
    assignedTeacher: normalized?.assignedTeacher?._id || normalized?.assignedTeacher || "",
    adminTeacherNotes: normalized?.adminTeacherNotes || "",
    parentUserId: parentInfo.parentUser?._id || parentInfo.parentUser || "",
    parentName: parentInfo.name || "",
    parentPhone: parentInfo.phone || "",
    parentEmail: parentInfo.email || "",
    parentNIC: parentInfo.nic || "",
    parentJob: parentInfo.job || "",
    parentAddress: parentInfo.address || "",
    category: normalized?.category || "SPECIFIC_LEARNING_DISABILITIES",
    categoryOther: normalized?.categoryOther || "",
    primaryChallenges: normalized?.primaryChallenges || "",
    strengths: normalized?.strengths || "",
    medicalNotes: normalized?.medicalNotes || "",
    emergencyNotes: normalized?.emergencyNotes || "",
    termFeeAmount:
      normalized?.termFeeAmount === 0 || normalized?.termFeeAmount
        ? String(normalized.termFeeAmount)
        : "",
    communicationMode: profileExtensions.communicationMode || "",
    sensoryTriggers: profileExtensions.sensoryTriggers || "",
    preferredRoutine: profileExtensions.preferredRoutine || "",
    attentionSpanMinutes:
      profileExtensions.attentionSpanMinutes === 0 || profileExtensions.attentionSpanMinutes
        ? String(profileExtensions.attentionSpanMinutes)
        : "",
    preferredSeating: profileExtensions.preferredSeating || "",
    reinforcementType: profileExtensions.reinforcementType || "",
    speechLevel: profileExtensions.speechLevel || "",
    therapyFrequency: profileExtensions.therapyFrequency || "",
    keyWordsToPractice: profileExtensions.keyWordsToPractice || "",
    readingLevel: profileExtensions.readingLevel || "",
    writingDifficulty: booleanToFormValue(profileExtensions.writingDifficulty),
    writingDifficultyNotes: profileExtensions.writingDifficultyNotes || "",
    mathDifficulty: booleanToFormValue(profileExtensions.mathDifficulty),
    mathDifficultyNotes: profileExtensions.mathDifficultyNotes || "",
  };
}

export function categoryLabel(value) {
  return STUDENT_CATEGORY_OPTIONS.find((option) => option.value === value)?.label || value || "-";
}

export function profileExtensionsFromForm(form) {
  const category = form.category;

  if (category === "AUTISM_SPECTRUM_DISORDER_ASD") {
    return {
      communicationMode: form.communicationMode,
      sensoryTriggers: form.sensoryTriggers.trim(),
      preferredRoutine: form.preferredRoutine.trim(),
    };
  }

  if (category === "ADHD") {
    return {
      attentionSpanMinutes: Number(form.attentionSpanMinutes),
      preferredSeating: form.preferredSeating,
      reinforcementType: form.reinforcementType,
    };
  }

  if (category === "SPEECH_LANGUAGE_DISORDERS") {
    return {
      speechLevel: form.speechLevel,
      therapyFrequency: form.therapyFrequency,
      keyWordsToPractice: form.keyWordsToPractice.trim(),
    };
  }

  if (category === "SPECIFIC_LEARNING_DISABILITIES") {
    return {
      readingLevel: form.readingLevel.trim(),
      writingDifficulty: formValueToBoolean(form.writingDifficulty),
      writingDifficultyNotes: form.writingDifficultyNotes.trim(),
      mathDifficulty: formValueToBoolean(form.mathDifficulty),
      mathDifficultyNotes: form.mathDifficultyNotes.trim(),
    };
  }

  return {};
}

export function validateStudentForm(form, { isEdit = false } = {}) {
  const errors = {};

  if (!form.fullName.trim()) errors.fullName = "Student full name is required.";
  if (!form.dob) errors.dob = "Date of birth is required.";
  else if (Number.isNaN(new Date(form.dob).getTime())) errors.dob = "Enter a valid date of birth.";
  else if (new Date(form.dob) > new Date()) errors.dob = "Date of birth cannot be in the future.";

  if (!form.gender) errors.gender = "Gender is required.";
  if (!form.studentClass.trim()) errors.studentClass = "Class is required.";
  if (!form.assignedTeacher) errors.assignedTeacher = "Assigned teacher is required.";
  if (!form.parentUserId) errors.parentUserId = "Linked parent account is required.";
  if (!form.parentName.trim()) errors.parentName = "Parent name is required.";
  if (!form.parentEmail.trim()) errors.parentEmail = "Parent email is required.";
  else if (!isValidEmail(form.parentEmail)) errors.parentEmail = "Enter a valid parent email address.";
  if (!form.parentPhone.trim()) errors.parentPhone = "Parent phone is required.";
  else if (!isValidPhone(form.parentPhone)) errors.parentPhone = "Parent phone must be 9 to 12 digits.";
  if (!form.parentNIC.trim()) errors.parentNIC = "Parent NIC is required.";
  else if (!/^(\d{9}[VvXx]|\d{12})$/.test(form.parentNIC.trim())) {
    errors.parentNIC = "Parent NIC must use the valid Sri Lankan format.";
  }
  if (!form.parentJob.trim()) errors.parentJob = "Parent job is required.";
  if (!form.parentAddress.trim()) errors.parentAddress = "Parent address is required.";
  if (!form.category) errors.category = "Category is required.";
  if (form.category === "OTHER" && !form.categoryOther.trim()) {
    errors.categoryOther = "Please describe the selected category.";
  }
  if (!form.primaryChallenges.trim()) errors.primaryChallenges = "Primary challenges are required.";
  if (!form.strengths.trim()) errors.strengths = "Strengths are required.";

  if (form.termFeeAmount && Number.isNaN(Number(form.termFeeAmount))) {
    errors.termFeeAmount = "Term fee amount must be a number.";
  }

  if (form.category === "AUTISM_SPECTRUM_DISORDER_ASD") {
    if (!form.communicationMode) errors.communicationMode = "Communication mode is required for ASD.";
    if (!form.sensoryTriggers.trim()) errors.sensoryTriggers = "Sensory triggers are required for ASD.";
  }

  if (form.category === "ADHD") {
    if (!form.attentionSpanMinutes) errors.attentionSpanMinutes = "Attention span is required for ADHD.";
    else if (Number(form.attentionSpanMinutes) <= 0) {
      errors.attentionSpanMinutes = "Attention span must be greater than zero.";
    }
    if (!form.reinforcementType) errors.reinforcementType = "Reinforcement type is required for ADHD.";
  }

  if (form.category === "SPEECH_LANGUAGE_DISORDERS") {
    if (!form.speechLevel) errors.speechLevel = "Speech level is required.";
    if (!form.therapyFrequency) errors.therapyFrequency = "Therapy frequency is required.";
  }

  if (form.category === "SPECIFIC_LEARNING_DISABILITIES") {
    if (!form.readingLevel.trim()) errors.readingLevel = "Reading level is required.";
  }

  if (!isEdit && form.emergencyFiles && Array.from(form.emergencyFiles).some((file) => file.type !== "application/pdf")) {
    errors.emergencyFiles = "Emergency uploads must be PDF files.";
  }

  return errors;
}

export function buildStudentCreateFormData(form, emergencyFiles = []) {
  const body = new FormData();

  body.append("fullName", form.fullName.trim());
  body.append("dob", form.dob);
  body.append("gender", form.gender);
  body.append("studentClass", form.studentClass.trim());
  body.append("assignedTeacher", form.assignedTeacher);
  body.append("adminTeacherNotes", form.adminTeacherNotes.trim());
  body.append("category", form.category);
  body.append("categoryOther", form.categoryOther.trim());
  body.append("primaryChallenges", form.primaryChallenges.trim());
  body.append("strengths", form.strengths.trim());
  body.append("medicalNotes", form.medicalNotes.trim());
  body.append("emergencyNotes", form.emergencyNotes.trim());

  if (form.termFeeAmount !== "") {
    body.append("termFeeAmount", String(Number(form.termFeeAmount)));
  }

  body.append(
    "parentInfo",
    JSON.stringify({
      parentUser: form.parentUserId,
      name: form.parentName.trim(),
      phone: form.parentPhone.trim(),
      email: form.parentEmail.trim(),
      nic: form.parentNIC.trim(),
      job: form.parentJob.trim(),
      address: form.parentAddress.trim(),
    })
  );

  body.append("profileExtensions", JSON.stringify(profileExtensionsFromForm(form)));

  emergencyFiles.forEach((file) => {
    body.append("emergencyUploads", file);
  });

  return body;
}

export function buildStudentUpdatePayload(form) {
  const payload = {
    fullName: form.fullName.trim(),
    dob: form.dob,
    gender: form.gender,
    studentClass: form.studentClass.trim(),
    assignedTeacher: form.assignedTeacher,
    adminTeacherNotes: form.adminTeacherNotes.trim(),
    category: form.category,
    categoryOther: form.categoryOther.trim(),
    primaryChallenges: form.primaryChallenges.trim(),
    strengths: form.strengths.trim(),
    medicalNotes: form.medicalNotes.trim(),
    emergencyNotes: form.emergencyNotes.trim(),
    parentInfo: {
      parentUser: form.parentUserId,
      name: form.parentName.trim(),
      phone: form.parentPhone.trim(),
      email: form.parentEmail.trim(),
      nic: form.parentNIC.trim(),
      job: form.parentJob.trim(),
      address: form.parentAddress.trim(),
    },
    profileExtensions: profileExtensionsFromForm(form),
  };

  if (form.termFeeAmount !== "") {
    payload.termFeeAmount = Number(form.termFeeAmount);
  }

  return payload;
}

export function getEnrolmentTone(status) {
  if (status === "ACTIVE") return "green";
  return "orange";
}

export function getEnrolmentLabel(status) {
  return ENROLMENT_LABELS[status] || status || "-";
}

export function getPaymentStatusTone(status) {
  if (status === "APPROVED" || status === "PAID_AUTO") return "green";
  if (status === "REJECTED") return "rose";
  if (status === "PENDING_APPROVAL") return "orange";
  return "slate";
}

export function getPaymentStatusLabel(status) {
  return PAYMENT_STATUS_LABELS[status] || status || "-";
}

export function getPaymentMethodTone(method) {
  if (method === "STRIPE") return "blue";
  if (method === "SLIP") return "orange";
  return "slate";
}

export function getPaymentMethodLabel(method) {
  return PAYMENT_METHOD_LABELS[method] || method || "-";
}

export function formatSriLankanCurrency(amount) {
  if (amount == null || amount === "") return "Not set";

  const value = Number(amount);
  if (Number.isNaN(value)) return "Not set";

  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function studentMatchesQuery(student, query) {
  const normalized = String(query || "").trim().toLowerCase();
  if (!normalized) return true;

  return [
    student.studentCode,
    student.fullName,
    student.studentClass,
    categoryLabel(student.category),
    student.assignedTeacher?.fullName,
    student.parentInfo?.name,
    student.parentInfo?.email,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .includes(normalized);
}

export function toBackendAssetUrl(path) {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;

  const base = String(import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}
