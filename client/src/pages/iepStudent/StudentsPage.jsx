import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import ConfirmDialog from "../../components/ConfirmDialog.jsx";
import StudentCard from "../../components/students/StudentCard.jsx";
import StudentFilters from "../../components/students/StudentFilters.jsx";
import StudentForm from "../../components/students/StudentForm.jsx";
import StudentTable from "../../components/students/StudentTable.jsx";
import { useAuth } from "../../context/useAuth.jsx";
import {
  Button,
  EmptyState,
  LoadingBlock,
  Notice,
  PageIntro,
  StatCard,
} from "../../components/ui.jsx";
import api from "../../lib/api.js";
import {
  buildStudentCreateFormData,
  buildStudentUpdatePayload,
  emptyStudentForm,
  normalizeStudentRecord,
  studentMatchesQuery,
  studentToForm,
  toBackendAssetUrl,
  validateStudentForm,
} from "../../lib/studentProfile.js";
import { safeMessage } from "../../lib/utils.js";

function createStudentFormState(student = null) {
  return {
    ...(student ? studentToForm(student) : emptyStudentForm()),
    emergencyFiles: [],
  };
}

const CREATE_STUDENT_FULL_NAME_REGEX = /^[\p{L}\s]+$/u;
const CREATE_PARENT_NAME_REGEX = /^[\p{L}\s]+$/u;
const CREATE_PARENT_JOB_REGEX = /^[\p{L}\s]+$/u;
const CREATE_PARENT_PHONE_REGEX = /^\d{10}$/;

function normalizeCreateStudentFullName(value) {
  return String(value || "").replace(/[^\p{L}\s]/gu, "");
}

function normalizeCreateParentName(value) {
  return String(value || "").replace(/[^\p{L}\s]/gu, "");
}

function normalizeCreateParentJob(value) {
  return String(value || "").replace(/[^\p{L}\s]/gu, "");
}

function normalizeCreateParentPhone(value) {
  return String(value || "").replace(/\D/g, "").slice(0, 10);
}

const INITIAL_FILTERS = {
  query: "",
  enrolmentStatus: "ALL",
  paymentStatus: "ALL",
};

export default function StudentsPage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isAdmin = user?.role === "ADMIN";
  const isTeacher = user?.role === "TEACHER";
  const isParent = user?.role === "PARENT";

  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [parents, setParents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(createStudentFormState());
  const [createErrors, setCreateErrors] = useState({});
  const [createError, setCreateError] = useState("");
  const [createSubmitting, setCreateSubmitting] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [editForm, setEditForm] = useState(createStudentFormState());
  const [editErrors, setEditErrors] = useState({});
  const [editError, setEditError] = useState("");
  const [editSubmitting, setEditSubmitting] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      if (isAdmin) {
        const [studentResponse, userResponse] = await Promise.all([
          api.get("/students"),
          api.get("/users?limit=200"),
        ]);
        const nextUsers = userResponse.data.items || [];
        setStudents((studentResponse.data || []).map(normalizeStudentRecord));
        setTeachers(nextUsers.filter((item) => item.role === "TEACHER" && item.isActive));
        setParents(nextUsers.filter((item) => item.role === "PARENT" && item.isActive));
      } else if (isTeacher) {
        const response = await api.get("/students/my/teacher");
        setStudents((response.data || []).map(normalizeStudentRecord));
      } else {
        const response = await api.get("/students/my/parent");
        setStudents((response.data || []).map(normalizeStudentRecord));
      }
      setError("");
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setLoading(false);
    }
  }, [isAdmin, isTeacher]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  useEffect(() => {
    if (!location.state?.notice) return;
    setNotice(location.state.notice);
    navigate(location.pathname, { replace: true, state: {} });
  }, [location.pathname, location.state, navigate]);

  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      if (!studentMatchesQuery(student, filters.query)) return false;
      if (filters.enrolmentStatus !== "ALL" && student.enrolmentStatus !== filters.enrolmentStatus) {
        return false;
      }
      if (filters.paymentStatus !== "ALL" && student.paymentStatus !== filters.paymentStatus) {
        return false;
      }
      return true;
    });
  }, [filters, students]);

  const stats = useMemo(() => {
    return {
      total: students.length,
      active: students.filter((student) => student.enrolmentStatus === "ACTIVE").length,
      pending: students.filter((student) => student.paymentStatus === "PENDING_APPROVAL").length,
      linked: students.filter((student) => student.parentInfo?.parentUser || student.parentInfo?.name).length,
    };
  }, [students]);

  function handleFilterChange(field, value) {
    setFilters((current) => ({ ...current, [field]: value }));
  }

  function resetFilters() {
    setFilters(INITIAL_FILTERS);
  }

  function openCreateModal() {
    setCreateForm(createStudentFormState());
    setCreateErrors({});
    setCreateError("");
    setCreateOpen(true);
  }

  function openEditModal(student) {
    setSelectedStudent(student);
    setEditForm(createStudentFormState(student));
    setEditErrors({});
    setEditError("");
    setEditOpen(true);
  }

  function handleFormChange(setter, field, value) {
    setter((current) => {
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
        const clearedFields = {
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
        return { ...next, ...clearedFields, categoryOther: value === "OTHER" ? current.categoryOther : "" };
      }

      return next;
    });
  }

  async function handleCreateSubmit(event) {
    event.preventDefault();
    const validationErrors = validateStudentForm(createForm);
    if (createForm.fullName.trim() && !CREATE_STUDENT_FULL_NAME_REGEX.test(createForm.fullName.trim())) {
      validationErrors.fullName = "Please enter the student's full name using letters only.";
    }
    if (createForm.parentName.trim() && !CREATE_PARENT_NAME_REGEX.test(createForm.parentName.trim())) {
      validationErrors.parentName = "Please enter the parent or guardian name using letters only.";
    }
    if (createForm.parentJob.trim() && !CREATE_PARENT_JOB_REGEX.test(createForm.parentJob.trim())) {
      validationErrors.parentJob = "Please enter the parent job using letters only.";
    }
    if (createForm.parentPhone.trim() && !CREATE_PARENT_PHONE_REGEX.test(createForm.parentPhone.trim())) {
      validationErrors.parentPhone = "Please enter a parent phone number using numbers only and 10 digits.";
    }
    setCreateErrors(validationErrors);
    setCreateError("");
    if (Object.keys(validationErrors).length > 0) return;

    setCreateSubmitting(true);
    try {
      const response = await api.post(
        "/students",
        buildStudentCreateFormData(createForm, Array.from(createForm.emergencyFiles || []))
      );
      setNotice(
        response.data?.studentCode
          ? `Student created. Generated code: ${response.data.studentCode}`
          : "Student created."
      );
      setCreateOpen(false);
      setCreateForm(createStudentFormState());
      await loadStudents();
    } catch (err) {
      setCreateError(safeMessage(err));
    } finally {
      setCreateSubmitting(false);
    }
  }

  async function handleEditSubmit(event) {
    event.preventDefault();
    const validationErrors = validateStudentForm(editForm, { isEdit: true });
    setEditErrors(validationErrors);
    setEditError("");
    if (Object.keys(validationErrors).length > 0 || !selectedStudent?._id) return;

    setEditSubmitting(true);
    try {
      const response = await api.put(`/students/${selectedStudent._id}`, buildStudentUpdatePayload(editForm));
      const updatedStudent = normalizeStudentRecord(response.data);
      setStudents((current) =>
        current.map((item) => (item._id === updatedStudent._id ? updatedStudent : item))
      );
      setNotice("Student profile updated.");
      setEditOpen(false);
      setSelectedStudent(null);
    } catch (err) {
      setEditError(safeMessage(err));
    } finally {
      setEditSubmitting(false);
    }
  }

  async function handleDeleteStudent() {
    if (!selectedStudent?._id) return;

    setDeleteSubmitting(true);
    try {
      const response = await api.delete(`/students/${selectedStudent._id}`);
      setStudents((current) => current.filter((item) => item._id !== selectedStudent._id));
      setNotice(response.data?.message || "Student deleted.");
      setDeleteOpen(false);
      setSelectedStudent(null);
    } catch (err) {
      setError(safeMessage(err));
      setDeleteOpen(false);
    } finally {
      setDeleteSubmitting(false);
    }
  }

  function renderParentActions(student) {
    if (!isParent) return null;

    return (
      <>
        <Link key={`${student._id}-payments`} to={`/payments?studentId=${encodeURIComponent(student._id)}`}>
          <Button variant="ghost">Payments</Button>
        </Link>
        <Link key={`${student._id}-meetings`} to="/meetings">
          <Button variant="ghost">Meetings</Button>
        </Link>
      </>
    );
  }

  const pageTitle = isAdmin
    ? "Student profile and enrolment management"
    : isTeacher
      ? "Assigned students"
      : "Linked children";

  const pageSubtitle = isAdmin
    ? "Manage student records, linked families, support information, and enrolment statuses using the current backend flow."
    : isTeacher
      ? "Review the students assigned to you and quickly move into the support details you need."
      : "See your linked children, their current enrolment state, and the next family actions clearly.";

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow={isAdmin ? "Admin" : isTeacher ? "Teacher" : "Parent"}
        title={pageTitle}
        subtitle={pageSubtitle}
        actions={
          isAdmin ? (
            <Button onClick={openCreateModal}>Create student profile</Button>
          ) : null
        }
      />

      {notice ? <Notice tone="success">{notice}</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Students" value={stats.total} hint="Total visible records" tone="sky" />
        <StatCard label="Active enrolment" value={stats.active} hint="Students currently active" tone="sage" />
        <StatCard label="Pending review" value={stats.pending} hint="Slips waiting for approval" tone="cream" />
        <StatCard
          label={isParent ? "Children" : "Linked families"}
          value={stats.linked}
          hint={isParent ? "Profiles linked to your account" : "Students with parent records"}
          tone="blush"
        />
      </div>

      <StudentFilters
        query={filters.query}
        enrolmentStatus={filters.enrolmentStatus}
        paymentStatus={filters.paymentStatus}
        onChange={handleFilterChange}
        onReset={resetFilters}
      />

      {loading ? (
        <LoadingBlock text="Loading student profiles..." />
      ) : filteredStudents.length === 0 ? (
        <EmptyState
          title="No student profiles found"
          text={
            students.length === 0
              ? "Student profiles will appear here once they are available for your role."
              : "No students match the current filters."
          }
          showIcon={isAdmin}
          actions={
            isAdmin ? <Button onClick={openCreateModal}>Create student profile</Button> : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          <StudentTable
            items={filteredStudents}
            canEdit={isAdmin}
            canDelete={isAdmin}
            showTeacher={!isTeacher}
            showParent={!isParent}
            renderExtraActions={renderParentActions}
            onEdit={openEditModal}
            onDelete={(student) => {
              setSelectedStudent(student);
              setDeleteOpen(true);
            }}
          />

          <div className="grid gap-4 md:hidden">
            {filteredStudents.map((student) => (
              <StudentCard
                key={student._id}
                student={{
                  ...student,
                  emergencyUploads: (student.emergencyUploads || []).map((file) => ({
                    ...file,
                    url: toBackendAssetUrl(file.url),
                  })),
                }}
                canEdit={isAdmin}
                canDelete={isAdmin}
                showTeacher={!isTeacher}
                showParent={!isParent}
                extraActions={renderParentActions(student)}
                onEdit={openEditModal}
                onDelete={(currentStudent) => {
                  setSelectedStudent(currentStudent);
                  setDeleteOpen(true);
                }}
              />
            ))}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={createOpen}
        title="Create student profile"
        dialogClassName="max-w-5xl"
        onCancel={() => {
          setCreateOpen(false);
          setCreateErrors({});
          setCreateError("");
        }}
        hideActions
      >
        <StudentForm
          mode="create"
          form={createForm}
          errors={createErrors}
          formError={createError}
          submitting={createSubmitting}
          teachers={teachers}
          parents={parents}
          onChange={(field, value) =>
            handleFormChange(
              setCreateForm,
              field,
              field === "fullName"
                ? normalizeCreateStudentFullName(value)
                : field === "parentName"
                  ? normalizeCreateParentName(value)
                : field === "parentJob"
                  ? normalizeCreateParentJob(value)
                : field === "parentPhone"
                  ? normalizeCreateParentPhone(value)
                  : value
            )
          }
          onEmergencyFilesChange={(files) =>
            setCreateForm((current) => ({ ...current, emergencyFiles: Array.from(files || []) }))
          }
          onSubmit={handleCreateSubmit}
          onCancel={() => {
            setCreateOpen(false);
            setCreateErrors({});
            setCreateError("");
          }}
        />
      </ConfirmDialog>

      <ConfirmDialog
        open={editOpen}
        title="Edit student profile"
        dialogClassName="max-w-5xl"
        onCancel={() => {
          setEditOpen(false);
          setSelectedStudent(null);
          setEditErrors({});
          setEditError("");
        }}
        hideActions
      >
        <StudentForm
          mode="edit"
          form={editForm}
          errors={editErrors}
          formError={editError}
          submitting={editSubmitting}
          teachers={teachers}
          parents={parents}
          currentEmergencyUploads={(selectedStudent?.emergencyUploads || []).map((file) => ({
            ...file,
            url: toBackendAssetUrl(file.url),
          }))}
          onChange={(field, value) => handleFormChange(setEditForm, field, value)}
          onSubmit={handleEditSubmit}
          onCancel={() => {
            setEditOpen(false);
            setSelectedStudent(null);
            setEditErrors({});
            setEditError("");
          }}
        />
      </ConfirmDialog>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this student profile?"
        message="This will call the existing backend delete endpoint and remove the student record."
        confirmLabel="Delete student"
        confirmVariant="danger"
        onConfirm={handleDeleteStudent}
        onCancel={() => {
          setDeleteOpen(false);
          setSelectedStudent(null);
        }}
        busy={deleteSubmitting}
      />
    </div>
  );
}
