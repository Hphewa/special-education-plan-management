import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import PasswordField from "../components/PasswordField.jsx";
import UserForm from "../components/users/UserForm.jsx";
import { Badge, Button, Card, EmptyState, LoadingBlock, Notice, PageIntro } from "../components/ui.jsx";
import api from "../lib/api.js";
import {
  normalizeUserRecord,
  validateChangePasswordForm,
  validateUpdateUserForm,
} from "../lib/accountValidation.js";
import { safeMessage } from "../lib/utils.js";

function DetailField({ label, value }) {
  return (
    <div className="rounded-[22px] border border-[color:var(--line)] bg-white/86 px-4 py-4">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <p className="mt-2 text-sm font-medium text-slate-900">{value || "-"}</p>
    </div>
  );
}

export default function UserDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    fullName: "",
    role: "TEACHER",
    phone: "",
    isActive: true,
  });
  const [editErrors, setEditErrors] = useState({});
  const [editError, setEditError] = useState("");
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [resetForm, setResetForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [resetErrors, setResetErrors] = useState({});
  const [resetError, setResetError] = useState("");
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  const normalizedUser = useMemo(() => normalizeUserRecord(user), [user]);

  useEffect(() => {
    let active = true;

    async function loadUser() {
      setLoading(true);
      try {
        const response = await api.get(`/users/${id}`);
        if (!active) return;
        const nextUser = normalizeUserRecord(response.data);
        setUser(nextUser);
        setEditForm({
          fullName: nextUser.fullName || "",
          role: nextUser.role || "TEACHER",
          phone: nextUser.phone || "",
          isActive: Boolean(nextUser.isActive),
        });
        setError("");
      } catch (err) {
        if (!active) return;
        setError(safeMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    }

    loadUser();
    return () => {
      active = false;
    };
  }, [id]);

  async function handleEditSubmit(event) {
    event.preventDefault();
    const validationErrors = validateUpdateUserForm(editForm);
    setEditErrors(validationErrors);
    setEditError("");
    if (Object.keys(validationErrors).length > 0) return;

    setEditSubmitting(true);
    try {
      const response = await api.put(`/users/${id}`, {
        fullName: editForm.fullName.trim(),
        role: editForm.role,
        phone: editForm.phone.trim(),
        isActive: editForm.isActive,
      });
      const nextUser = normalizeUserRecord(response.data);
      setUser(nextUser);
      setEditOpen(false);
      setNotice("User details updated.");
    } catch (err) {
      setEditError(safeMessage(err));
    } finally {
      setEditSubmitting(false);
    }
  }

  async function handleResetSubmit() {
    const validationErrors = validateChangePasswordForm(resetForm);
    const nextErrors = {
      newPassword: validationErrors.newPassword || "",
      confirmPassword: validationErrors.confirmPassword || "",
    };
    setResetErrors(nextErrors);
    setResetError("");
    if (nextErrors.newPassword || nextErrors.confirmPassword) return;

    setResetSubmitting(true);
    try {
      const response = await api.put(`/users/${id}/reset-password`, {
        newPassword: resetForm.newPassword,
      });
      setNotice(response.data.message || "Password updated.");
      setResetOpen(false);
      setResetForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      setResetError(safeMessage(err));
    } finally {
      setResetSubmitting(false);
    }
  }

  async function handleDelete() {
    setDeleteSubmitting(true);
    try {
      const response = await api.delete(`/users/${id}`);
      navigate("/users", {
        replace: true,
        state: { notice: response.data.message || "User deleted." },
      });
    } catch (err) {
      setDeleteSubmitting(false);
      setDeleteOpen(false);
      setError(safeMessage(err));
    }
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 xl:px-10">
        <LoadingBlock text="Loading user details..." />
      </div>
    );
  }

  if (!normalizedUser) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8 xl:px-10">
        <EmptyState title="User not found" text={error || "The requested user could not be loaded."} />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 xl:px-10">
      <PageIntro
        eyebrow="Admin"
        title="User details"
        subtitle="Review the account exactly as provided by the current backend user-management API."
        actions={
          <div className="flex flex-wrap gap-3">
            <Link to="/users">
              <Button variant="secondary">Back to users</Button>
            </Link>
            <Button onClick={() => setEditOpen(true)}>Edit user</Button>
          </div>
        }
      />

      {notice ? <Notice tone="success">{notice}</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}

      <Card className="border border-[color:var(--line)] bg-white/82">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-2xl font-bold text-slate-900">{normalizedUser.fullName}</p>
            <p className="mt-1 text-sm text-slate-600">{normalizedUser.email}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge tone="blue">{normalizedUser.role}</Badge>
            <Badge tone={normalizedUser.isActive ? "green" : "orange"}>
              {normalizedUser.isActive ? "Active" : "Inactive"}
            </Badge>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <DetailField label="Username" value={normalizedUser.username} />
          <DetailField label="Full name" value={normalizedUser.fullName} />
          <DetailField label="Email address" value={normalizedUser.email} />
          <DetailField label="Role" value={normalizedUser.role} />
          <DetailField label="Phone" value={normalizedUser.phone} />
          <DetailField label="Account status" value={normalizedUser.isActive ? "Active" : "Inactive"} />
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button
            variant="secondary"
            onClick={() => {
              setResetForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
              setResetErrors({});
              setResetError("");
              setResetOpen(true);
            }}
          >
            Reset password
          </Button>
          <Button variant="danger" onClick={() => setDeleteOpen(true)}>
            Delete user
          </Button>
        </div>
      </Card>

      <ConfirmDialog
        open={editOpen}
        title="Edit user"
        onCancel={() => {
          setEditOpen(false);
          setEditError("");
          setEditErrors({});
        }}
        confirmLabel="Save changes"
        onConfirm={() => {}}
        hideActions
      >
        <UserForm
          mode="edit"
          form={editForm}
          errors={editErrors}
          formError={editError}
          submitting={editSubmitting}
          submitLabel="Save changes"
          onChange={(field, value) => setEditForm((current) => ({ ...current, [field]: value }))}
          onSubmit={handleEditSubmit}
          onCancel={() => {
            setEditOpen(false);
            setEditError("");
            setEditErrors({});
          }}
        />
      </ConfirmDialog>

      <ConfirmDialog
        open={resetOpen}
        title="Reset this user's password?"
        message="The backend will hash the new password and email the reset credentials to the user."
        confirmLabel="Reset password"
        onConfirm={handleResetSubmit}
        onCancel={() => {
          setResetOpen(false);
          setResetForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
          setResetErrors({});
          setResetError("");
        }}
        busy={resetSubmitting}
      >
        <div className="space-y-4">
          <PasswordField
            label="New password"
            value={resetForm.newPassword}
            onChange={(event) => setResetForm((current) => ({ ...current, newPassword: event.target.value }))}
            error={resetErrors.newPassword}
            hint="Use 8+ characters with an uppercase letter, number, and special character."
            autoComplete="new-password"
            required
          />
          <PasswordField
            label="Confirm new password"
            value={resetForm.confirmPassword}
            onChange={(event) => setResetForm((current) => ({ ...current, confirmPassword: event.target.value }))}
            error={resetErrors.confirmPassword}
            autoComplete="new-password"
            required
          />
          {resetError ? <Notice tone="error">{resetError}</Notice> : null}
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this user?"
        message="This action calls the existing backend delete endpoint and will fail if the account is an admin or linked to a student."
        confirmLabel="Delete user"
        confirmVariant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
        busy={deleteSubmitting}
      />
    </div>
  );
}
