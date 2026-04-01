import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ConfirmDialog from "../../components/ConfirmDialog.jsx";
import NotifyParentModal from "../../components/students/NotifyParentModal.jsx";
import PaymentApprovalActions from "../../components/students/PaymentApprovalActions.jsx";
import PaymentSlipUploadForm from "../../components/students/PaymentSlipUploadForm.jsx";
import StudentForm from "../../components/students/StudentForm.jsx";
import StudentStatusBadges from "../../components/students/StudentStatusBadges.jsx";
import { useAuth } from "../../context/useAuth.jsx";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingBlock,
  Notice,
  PageIntro,
} from "../../components/ui.jsx";
import api from "../../lib/api.js";
import {
  buildStudentUpdatePayload,
  categoryLabel,
  normalizeStudentRecord,
  studentToForm,
  toBackendAssetUrl,
  validateStudentForm,
} from "../../lib/studentProfile.js";
import { formatDate, formatDateTime, safeMessage } from "../../lib/utils.js";

function DetailItem({ label, value }) {
  return (
    <div className="rounded-[22px] border border-[color:var(--line)] bg-white/82 px-4 py-4">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <p className="mt-2 text-sm font-medium leading-6 text-slate-900">{value || "-"}</p>
    </div>
  );
}

function SectionCard({ title, description, actions, children }) {
  return (
    <Card className="border border-[color:var(--line)] bg-white/82">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-xl font-bold text-slate-900">{title}</p>
          {description ? <p className="mt-1 text-sm leading-6 text-slate-600">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
      </div>
      <div className="mt-5">{children}</div>
    </Card>
  );
}

function renderCategorySupport(student) {
  const ext = student.profileExtensions || {};

  if (student.category === "AUTISM_SPECTRUM_DISORDER_ASD") {
    return [
      ["Communication mode", ext.communicationMode || "-"],
      ["Sensory triggers", ext.sensoryTriggers || "-"],
      ["Preferred routine", ext.preferredRoutine || "-"],
    ];
  }

  if (student.category === "ADHD") {
    return [
      ["Attention span", ext.attentionSpanMinutes ? `${ext.attentionSpanMinutes} minutes` : "-"],
      ["Preferred seating", ext.preferredSeating || "-"],
      ["Reinforcement type", ext.reinforcementType || "-"],
    ];
  }

  if (student.category === "SPEECH_LANGUAGE_DISORDERS") {
    return [
      ["Speech level", ext.speechLevel || "-"],
      ["Therapy frequency", ext.therapyFrequency || "-"],
      ["Key words to practice", ext.keyWordsToPractice || "-"],
    ];
  }

  if (student.category === "SPECIFIC_LEARNING_DISABILITIES") {
    return [
      ["Reading level", ext.readingLevel || "-"],
      ["Writing difficulty", ext.writingDifficulty == null ? "-" : ext.writingDifficulty ? "Yes" : "No"],
      ["Writing notes", ext.writingDifficultyNotes || "-"],
      ["Math difficulty", ext.mathDifficulty == null ? "-" : ext.mathDifficulty ? "Yes" : "No"],
      ["Math notes", ext.mathDifficultyNotes || "-"],
    ];
  }

  return [["Support details", "No category-specific extension fields are required."]];
}

export default function StudentDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const isTeacher = user?.role === "TEACHER";
  const isParent = user?.role === "PARENT";

  const [student, setStudent] = useState(null);
  const [teachers, setTeachers] = useState([]);
  const [parents, setParents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const [editErrors, setEditErrors] = useState({});
  const [editError, setEditError] = useState("");
  const [editSubmitting, setEditSubmitting] = useState(false);

  const [notifyOpen, setNotifyOpen] = useState(false);
  const [notifySubmitting, setNotifySubmitting] = useState(false);
  const [notifyError, setNotifyError] = useState("");

  const [slipSubmitting, setSlipSubmitting] = useState(false);
  const [stripeBusy, setStripeBusy] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [approvalBusy, setApprovalBusy] = useState(false);
  const [approvalError, setApprovalError] = useState("");
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  const normalizedStudent = useMemo(() => {
    if (!student) return null;
    return {
      ...student,
      emergencyUploads: (student.emergencyUploads || []).map((file) => ({
        ...file,
        url: toBackendAssetUrl(file.url),
      })),
      paymentSlip: student.paymentSlip?.url
        ? { ...student.paymentSlip, url: toBackendAssetUrl(student.paymentSlip.url) }
        : student.paymentSlip || {},
    };
  }, [student]);

  useEffect(() => {
    let active = true;

    async function loadStudent() {
      setLoading(true);
      try {
        const requests = [api.get(`/students/${id}`)];
        if (isAdmin) {
          requests.push(api.get("/users?limit=200"));
        }

        const [studentResponse, userResponse] = await Promise.all(requests);
        if (!active) return;

        const nextStudent = normalizeStudentRecord(studentResponse.data);
        setStudent(nextStudent);
        setEditForm(studentToForm(nextStudent));

        if (isAdmin && userResponse) {
          const items = userResponse.data.items || [];
          setTeachers(items.filter((item) => item.role === "TEACHER" && item.isActive));
          setParents(items.filter((item) => item.role === "PARENT" && item.isActive));
        }

        setError("");
      } catch (err) {
        if (!active) return;
        setError(safeMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }

    loadStudent();
    return () => {
      active = false;
    };
  }, [id, isAdmin]);

  async function refreshStudent(nextNotice = "") {
    const response = await api.get(`/students/${id}`);
    const nextStudent = normalizeStudentRecord(response.data);
    setStudent(nextStudent);
    setEditForm(studentToForm(nextStudent));
    if (nextNotice) setNotice(nextNotice);
    return nextStudent;
  }

  async function handleEditSubmit(event) {
    event.preventDefault();
    const validationErrors = validateStudentForm(editForm, { isEdit: true });
    setEditErrors(validationErrors);
    setEditError("");
    if (Object.keys(validationErrors).length > 0) return;

    setEditSubmitting(true);
    try {
      const response = await api.put(`/students/${id}`, buildStudentUpdatePayload(editForm));
      const nextStudent = normalizeStudentRecord(response.data);
      setStudent(nextStudent);
      setEditForm(studentToForm(nextStudent));
      setNotice("Student profile updated.");
      setEditOpen(false);
    } catch (err) {
      setEditError(safeMessage(err));
    } finally {
      setEditSubmitting(false);
    }
  }

  async function handleNotifyParent(payload) {
    setNotifySubmitting(true);
    setNotifyError("");
    try {
      const response = await api.post(`/students/${id}/notify-parent`, payload);
      setNotice(response.data?.message || "Email sent to parent.");
      setNotifyOpen(false);
      return true;
    } catch (err) {
      setNotifyError(safeMessage(err));
      return false;
    } finally {
      setNotifySubmitting(false);
    }
  }

  async function handleSlipUpload(file) {
    setSlipSubmitting(true);
    setPaymentError("");
    setPaymentMessage("");
    try {
      const body = new FormData();
      body.append("slip", file);
      const response = await api.post(`/payments/students/${id}/slip`, body, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      await refreshStudent(response.data?.message || "Slip uploaded.");
      setPaymentMessage(response.data?.message || "Slip uploaded.");
      return true;
    } catch (err) {
      setPaymentError(safeMessage(err));
      return false;
    } finally {
      setSlipSubmitting(false);
    }
  }

  async function handleStripeCheckout() {
    setStripeBusy(true);
    setPaymentError("");
    try {
      const response = await api.post("/payments/stripe/checkout-session", {
        studentId: id,
      });
      window.location.href = response.data.url;
    } catch (err) {
      setPaymentError(safeMessage(err));
      setStripeBusy(false);
    }
  }

  async function handleApproval(action) {
    setApprovalBusy(true);
    setApprovalError("");
    try {
      const endpoint = action === "approve" ? "approve" : "reject";
      const response = await api.put(`/payments/students/${id}/${endpoint}`);
      await refreshStudent(response.data?.message || "Payment updated.");
      setPaymentMessage(response.data?.message || "Payment updated.");
      setApproveOpen(false);
      setRejectOpen(false);
    } catch (err) {
      setApprovalError(safeMessage(err));
    } finally {
      setApprovalBusy(false);
    }
  }

  async function handleDelete() {
    setDeleteSubmitting(true);
    try {
      const response = await api.delete(`/students/${id}`);
      navigate("/students", {
        replace: true,
        state: { notice: response.data?.message || "Student deleted." },
      });
    } catch (err) {
      setDeleteOpen(false);
      setError(safeMessage(err));
      setDeleteSubmitting(false);
    }
  }

  if (loading) {
    return <LoadingBlock text="Loading student profile..." />;
  }

  if (!normalizedStudent) {
    return (
      <EmptyState
        title="Student not found"
        text={error || "The requested student record could not be loaded."}
      />
    );
  }

  const supportItems = renderCategorySupport(normalizedStudent);

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow={isAdmin ? "Admin" : isTeacher ? "Teacher" : "Parent"}
        title={isParent ? "Child profile" : "Student details"}
        subtitle={
          isParent
            ? "Review your child's profile, support information, and current payment or enrolment status."
            : "Review the student record exactly as provided by the current backend student and payment flows."
        }
        actions={
          <div className="flex flex-wrap gap-3">
            <Link to="/students">
              <Button variant="secondary">Back to students</Button>
            </Link>
            {isAdmin ? <Button onClick={() => setEditOpen(true)}>Edit student</Button> : null}
            {isAdmin || isTeacher ? (
              <Button variant="accent" onClick={() => setNotifyOpen(true)}>
                Notify parent
              </Button>
            ) : null}
          </div>
        }
      />

      {notice ? <Notice tone="success">{notice}</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}

      <Card className="border border-[color:var(--line)] bg-white/82">
        <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">
              {normalizedStudent.studentCode}
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{normalizedStudent.fullName}</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {normalizedStudent.studentClass} | {categoryLabel(normalizedStudent.category)}
            </p>
          </div>

          <div className="space-y-3">
            <StudentStatusBadges
              enrolmentStatus={normalizedStudent.enrolmentStatus}
              paymentStatus={normalizedStudent.paymentStatus}
              paymentMethod={normalizedStudent.paymentMethod}
            />
            {normalizedStudent.termFeeAmount ? (
              <Badge tone="blue">
                Term fee: LKR {Number(normalizedStudent.termFeeAmount).toLocaleString()}
              </Badge>
            ) : null}
          </div>
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-6">
          <SectionCard title="Basic student profile">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <DetailItem label="Student code" value={normalizedStudent.studentCode} />
              <DetailItem label="Full name" value={normalizedStudent.fullName} />
              <DetailItem label="Date of birth" value={formatDate(normalizedStudent.dob)} />
              <DetailItem label="Gender" value={normalizedStudent.gender} />
              <DetailItem label="Class" value={normalizedStudent.studentClass} />
              <DetailItem label="Category" value={categoryLabel(normalizedStudent.category)} />
            </div>
          </SectionCard>

          <SectionCard title="Teacher assignment">
            <div className="grid gap-4 md:grid-cols-2">
              <DetailItem label="Assigned teacher" value={normalizedStudent.assignedTeacher?.fullName} />
              <DetailItem label="Teacher email" value={normalizedStudent.assignedTeacher?.email} />
            </div>
            {isAdmin || isTeacher ? (
              <div className="mt-4">
                <DetailItem
                  label="Admin teacher notes"
                  value={normalizedStudent.adminTeacherNotes || "No additional notes recorded."}
                />
              </div>
            ) : null}
          </SectionCard>

          <SectionCard
            title={isParent ? "Parent and family information" : "Parent or guardian information"}
          >
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <DetailItem label="Parent name" value={normalizedStudent.parentInfo?.name} />
              <DetailItem label="Parent email" value={normalizedStudent.parentInfo?.email} />
              <DetailItem label="Parent phone" value={normalizedStudent.parentInfo?.phone} />
              <DetailItem label="Parent NIC" value={normalizedStudent.parentInfo?.nic} />
              <DetailItem label="Parent job" value={normalizedStudent.parentInfo?.job} />
              <DetailItem label="Parent address" value={normalizedStudent.parentInfo?.address} />
            </div>
          </SectionCard>

          <SectionCard
            title={isParent ? "Support profile" : "Special education profile"}
            description="These details reflect the current student support information stored in the backend."
          >
            <div className="grid gap-4 md:grid-cols-2">
              <DetailItem
                label="Category"
                value={
                  normalizedStudent.category === "OTHER" && normalizedStudent.categoryOther
                    ? `${categoryLabel(normalizedStudent.category)}: ${normalizedStudent.categoryOther}`
                    : categoryLabel(normalizedStudent.category)
                }
              />
              <DetailItem label="Medical notes" value={normalizedStudent.medicalNotes || "No medical notes recorded."} />
            </div>
            <div className="mt-4 grid gap-4">
              <DetailItem label="Primary challenges" value={normalizedStudent.primaryChallenges} />
              <DetailItem label="Strengths" value={normalizedStudent.strengths} />
            </div>
          </SectionCard>

          <SectionCard title="Category-specific support details">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {supportItems.map(([label, value]) => (
                <DetailItem key={label} label={label} value={value} />
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Medical and emergency notes">
            <div className="grid gap-4">
              <DetailItem
                label="Emergency notes"
                value={normalizedStudent.emergencyNotes || "No emergency notes recorded."}
              />
            </div>
            <div className="mt-4">
              {normalizedStudent.emergencyUploads?.length ? (
                <div className="flex flex-wrap gap-3">
                  {normalizedStudent.emergencyUploads.map((file) => (
                    <a
                      key={`${file.url}-${file.name}`}
                      href={file.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex rounded-full border border-[color:var(--line-strong)] bg-white px-4 py-2 text-sm font-semibold text-[color:var(--accent-deep)]"
                    >
                      {file.name || "Open emergency file"}
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-sm leading-6 text-slate-600">No emergency files uploaded.</p>
              )}
            </div>
          </SectionCard>
        </div>

        <div className="space-y-6">
          <SectionCard title="Enrolment and payment status">
            <div className="grid gap-4">
              <DetailItem label="Enrolment status" value={normalizedStudent.enrolmentStatus} />
              <DetailItem label="Payment status" value={normalizedStudent.paymentStatus} />
              <DetailItem label="Payment method" value={normalizedStudent.paymentMethod} />
              <DetailItem
                label="Term fee amount"
                value={
                  normalizedStudent.termFeeAmount
                    ? `LKR ${Number(normalizedStudent.termFeeAmount).toLocaleString()}`
                    : "Not set"
                }
              />
              <DetailItem
                label="Latest payment slip"
                value={
                  normalizedStudent.paymentSlip?.url
                    ? `${normalizedStudent.paymentSlip.name || "Payment slip"} uploaded ${formatDateTime(
                        normalizedStudent.paymentSlip.uploadedAt
                      )}`
                    : "No payment slip uploaded."
                }
              />
              {normalizedStudent.paymentSlip?.url ? (
                <a
                  href={normalizedStudent.paymentSlip.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex text-sm font-semibold text-[color:var(--accent-deep)] underline-offset-4 hover:underline"
                >
                  Open payment slip
                </a>
              ) : null}
            </div>
          </SectionCard>

          {isParent ? (
            <PaymentSlipUploadForm
              onSubmit={handleSlipUpload}
              onStripeCheckout={handleStripeCheckout}
              submitting={slipSubmitting}
              stripeBusy={stripeBusy}
              error={paymentError}
              notice={paymentMessage}
              currentSlipUrl={normalizedStudent.paymentSlip?.url || ""}
              currentSlipName={normalizedStudent.paymentSlip?.name || ""}
            />
          ) : null}

          {isAdmin ? (
            <PaymentApprovalActions
              visible={normalizedStudent.paymentStatus === "PENDING_APPROVAL"}
              busy={approvalBusy}
              error={approvalError}
              onApprove={() => setApproveOpen(true)}
              onReject={() => setRejectOpen(true)}
            />
          ) : null}

          {isParent ? (
            <SectionCard title="Quick actions">
              <div className="flex flex-wrap gap-3">
                <Link to="/payments">
                  <Button>Open payments</Button>
                </Link>
                <Link to="/meetings">
                  <Button variant="secondary">View meetings</Button>
                </Link>
              </div>
            </SectionCard>
          ) : null}

          {isAdmin ? (
            <SectionCard title="Admin actions">
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => setEditOpen(true)}>Edit student</Button>
                <Button variant="danger" onClick={() => setDeleteOpen(true)}>
                  Delete student
                </Button>
              </div>
            </SectionCard>
          ) : null}
        </div>
      </div>

      <ConfirmDialog
        open={approveOpen}
        title="Approve this payment slip?"
        message="Approving the slip will activate the student according to the existing backend enrolment flow."
        confirmLabel="Approve slip"
        onConfirm={() => handleApproval("approve")}
        onCancel={() => setApproveOpen(false)}
        busy={approvalBusy}
      />

      <ConfirmDialog
        open={rejectOpen}
        title="Reject this payment slip?"
        message="Rejecting the slip will keep the student's enrolment pending."
        confirmLabel="Reject slip"
        confirmVariant="danger"
        onConfirm={() => handleApproval("reject")}
        onCancel={() => setRejectOpen(false)}
        busy={approvalBusy}
      />

      <NotifyParentModal
        open={notifyOpen}
        studentName={normalizedStudent.fullName}
        busy={notifySubmitting}
        error={notifyError}
        onSubmit={handleNotifyParent}
        onCancel={() => {
          setNotifyOpen(false);
          setNotifyError("");
        }}
      />

      <ConfirmDialog
        open={editOpen}
        title="Edit student profile"
        onCancel={() => {
          setEditOpen(false);
          setEditErrors({});
          setEditError("");
        }}
        hideActions
      >
        <StudentForm
          mode="edit"
          form={editForm || {}}
          errors={editErrors}
          formError={editError}
          submitting={editSubmitting}
          teachers={teachers}
          parents={parents}
          currentEmergencyUploads={normalizedStudent.emergencyUploads || []}
          onChange={(field, value) =>
            setEditForm((current) => {
              const next = { ...current, [field]: value };
              if (field === "parentUserId") {
                const selectedParent = parents.find((parent) => parent._id === value);
                if (selectedParent) {
                  next.parentName = current.parentName || selectedParent.fullName || "";
                  next.parentEmail = current.parentEmail || selectedParent.email || "";
                  next.parentPhone = current.parentPhone || selectedParent.phone || "";
                }
              }
              if (field === "category") {
                return {
                  ...next,
                  categoryOther: value === "OTHER" ? current.categoryOther : "",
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
              return next;
            })
          }
          onSubmit={handleEditSubmit}
          onCancel={() => {
            setEditOpen(false);
            setEditErrors({});
            setEditError("");
          }}
        />
      </ConfirmDialog>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this student?"
        message="This action uses the current backend delete endpoint and removes the student record."
        confirmLabel="Delete student"
        confirmVariant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
        busy={deleteSubmitting}
      />
    </div>
  );
}
