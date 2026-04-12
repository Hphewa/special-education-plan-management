import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import PasswordField from "../components/PasswordField.jsx";
import UserFilters from "../components/users/UserFilters.jsx";
import UserForm from "../components/users/UserForm.jsx";
import UserTable from "../components/users/UserTable.jsx";
import {
  Button,
  Card,
  EmptyState,
  LoadingBlock,
  Notice,
  PageIntro,
} from "../components/ui.jsx";
import api from "../lib/api.js";
import {
  normalizeUserRecord,
  validateChangePasswordForm,
  validateCreateUserForm,
  validateUpdateUserForm,
} from "../lib/accountValidation.js";
import { safeMessage } from "../lib/utils.js";

const initialCreateForm = {
  fullName: "",
  email: "",
  phone: "",
  password: "",
  role: "TEACHER",
};

const CREATE_FULL_NAME_REGEX = /^[\p{L}\s]+$/u;
const CREATE_PHONE_REGEX = /^\d{10}$/;

function normalizeCreateFullName(value) {
  return String(value || "").replace(/[^\p{L}\s]/gu, "");
}

function normalizeCreatePhone(value) {
  return String(value || "").replace(/\D/g, "").slice(0, 10);
}

const initialFilters = {
  q: "",
  role: "ALL",
  isActive: "ALL",
  page: 1,
  limit: 10,
};

export default function UsersPage() {
  const location = useLocation();
  const [data, setData] = useState({
    items: [],
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [filters, setFilters] = useState(initialFilters);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(location.state?.notice || "");
  const [error, setError] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(initialCreateForm);
  const [createErrors, setCreateErrors] = useState({});
  const [createError, setCreateError] = useState("");
  const [creating, setCreating] = useState(false);

  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({
    fullName: "",
    role: "TEACHER",
    phone: "",
    isActive: true,
  });
  const [editErrors, setEditErrors] = useState({});
  const [editError, setEditError] = useState("");
  const [editing, setEditing] = useState(false);

  const [resetUser, setResetUser] = useState(null);
  const [resetForm, setResetForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [resetErrors, setResetErrors] = useState({});
  const [resetError, setResetError] = useState("");
  const [resetting, setResetting] = useState(false);

  const [deleteUser, setDeleteUser] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get("/users", {
        params: {
          q: filters.q || undefined,
          role: filters.role === "ALL" ? undefined : filters.role,
          isActive: filters.isActive === "ALL" ? undefined : filters.isActive,
          page: filters.page,
          limit: filters.limit,
        },
      });

      setData({
        items: (response.data.items || []).map(normalizeUserRecord),
        page: response.data.page || filters.page,
        limit: response.data.limit || filters.limit,
        total: response.data.total || 0,
        totalPages: response.data.totalPages || 1,
      });
      setError("");
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  function updateFilter(field, value) {
    setFilters((current) => ({
      ...current,
      [field]: value,
      page: field === "page" ? value : 1,
    }));
  }

  function openEdit(user) {
    const nextUser = normalizeUserRecord(user);
    setEditingUser(nextUser);
    setEditForm({
      fullName: nextUser.fullName || "",
      role: nextUser.role || "TEACHER",
      phone: nextUser.phone || "",
      isActive: Boolean(nextUser.isActive),
    });
    setEditErrors({});
    setEditError("");
  }

  async function handleCreateSubmit(event) {
    event.preventDefault();
    const validationErrors = validateCreateUserForm(createForm);
    if (createForm.fullName.trim() && !CREATE_FULL_NAME_REGEX.test(createForm.fullName.trim())) {
      validationErrors.fullName = "Please enter a full name using letters only.";
    }
    if (createForm.phone.trim() && !CREATE_PHONE_REGEX.test(createForm.phone.trim())) {
      validationErrors.phone = "Please enter a 10-digit phone number using numbers only.";
    }
    setCreateErrors(validationErrors);
    setCreateError("");
    if (Object.keys(validationErrors).length > 0) return;

    setCreating(true);
    try {
      const response = await api.post("/users", {
        fullName: createForm.fullName.trim(),
        email: createForm.email.trim(),
        phone: createForm.phone.trim(),
        password: createForm.password,
        role: createForm.role,
      });
      const createdUser = normalizeUserRecord(response.data);
      setNotice(
        `User created and credentials email sent. Generated username: ${createdUser.username || "Pending from backend"}.`
      );
      setCreateForm(initialCreateForm);
      setCreateOpen(false);
      await loadUsers();
    } catch (err) {
      setCreateError(safeMessage(err));
    } finally {
      setCreating(false);
    }
  }

  async function handleEditSubmit(event) {
    event.preventDefault();
    const validationErrors = validateUpdateUserForm(editForm);
    setEditErrors(validationErrors);
    setEditError("");
    if (Object.keys(validationErrors).length > 0 || !editingUser) return;

    setEditing(true);
    try {
      await api.put(`/users/${editingUser._id}`, {
        fullName: editForm.fullName.trim(),
        role: editForm.role,
        phone: editForm.phone.trim(),
        isActive: editForm.isActive,
      });
      setNotice("User details updated.");
      setEditingUser(null);
      await loadUsers();
    } catch (err) {
      setEditError(safeMessage(err));
    } finally {
      setEditing(false);
    }
  }

  async function handleResetPassword() {
    const validationErrors = validateChangePasswordForm(resetForm);
    const nextErrors = {
      newPassword: validationErrors.newPassword || "",
      confirmPassword: validationErrors.confirmPassword || "",
    };
    setResetErrors(nextErrors);
    setResetError("");
    if (nextErrors.newPassword || nextErrors.confirmPassword || !resetUser) return;

    setResetting(true);
    try {
      const response = await api.put(`/users/${resetUser._id}/reset-password`, {
        newPassword: resetForm.newPassword,
      });
      setNotice(response.data.message || "Password updated.");
      setResetUser(null);
      setResetForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      setResetError(safeMessage(err));
    } finally {
      setResetting(false);
    }
  }

  async function handleDeleteUser() {
    if (!deleteUser) return;
    setDeleting(true);
    try {
      const response = await api.delete(`/users/${deleteUser._id}`);
      setNotice(response.data.message || "User deleted.");
      setDeleteUser(null);
      if (data.items.length === 1 && filters.page > 1) {
        setFilters((current) => ({ ...current, page: current.page - 1 }));
      } else {
        await loadUsers();
      }
    } catch (err) {
      setError(safeMessage(err));
      setDeleteUser(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Admin"
        title="Users"
        subtitle="Create, review, and maintain BrightPath user accounts using the existing admin-only backend APIs."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            Create user
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-[linear-gradient(135deg,rgba(108,138,228,0.15),rgba(255,255,255,0.98))]">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Total users</p>
          <p className="mt-4 text-4xl font-extrabold text-slate-900">{data.total}</p>
          <p className="mt-2 text-sm text-slate-600">Accounts matching the current filters.</p>
        </Card>
        <Card className="bg-white/82">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Current page</p>
          <p className="mt-4 text-4xl font-extrabold text-slate-900">{data.page}</p>
          <p className="mt-2 text-sm text-slate-600">Browsing through paginated backend results.</p>
        </Card>
        <Card className="bg-white/82">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Page size</p>
          <p className="mt-4 text-4xl font-extrabold text-slate-900">{data.limit}</p>
          <p className="mt-2 text-sm text-slate-600">Users requested per API response.</p>
        </Card>
      </div>

      <Card className="border border-[color:var(--line)] bg-white/82">
        <UserFilters filters={filters} onChange={updateFilter} />
      </Card>

      {notice ? <Notice tone="success">{notice}</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}

      {loading ? (
        <LoadingBlock text="Loading users..." />
      ) : data.items.length === 0 ? (
        <EmptyState
          title="No users found"
          text="Try adjusting the search, role, or status filters, or create a new account."
          showIcon={false}
          actions={<Button onClick={() => setCreateOpen(true)}>Create user</Button>}
        />
      ) : (
        <Card className="border border-[color:var(--line)] bg-white/76">
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xl font-semibold text-slate-900">Directory</p>
              <p className="text-sm text-slate-600">Responsive desktop table and mobile cards backed by `/api/users`.</p>
            </div>
            <p className="text-sm text-slate-500">
              Showing page {data.page} of {data.totalPages}
            </p>
          </div>

          <div className="mt-5">
            <UserTable
              items={data.items}
              onEdit={openEdit}
              onResetPassword={(user) => {
                setResetUser(user);
                setResetForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
                setResetErrors({});
                setResetError("");
              }}
              onDelete={(user) => setDeleteUser(user)}
            />
          </div>

          {data.totalPages > 1 ? (
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-600">
                Total results: {data.total}
              </p>
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="secondary"
                  onClick={() => updateFilter("page", filters.page - 1)}
                  disabled={filters.page <= 1}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => updateFilter("page", filters.page + 1)}
                  disabled={filters.page >= data.totalPages}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </Card>
      )}

      <ConfirmDialog
        open={createOpen}
        title="Create user"
        onCancel={() => {
          setCreateOpen(false);
          setCreateErrors({});
          setCreateError("");
        }}
        hideActions
      >
        <UserForm
          mode="create"
          form={createForm}
          errors={createErrors}
          formError={createError}
          submitting={creating}
          submitLabel="Create user"
          onChange={(field, value) =>
            setCreateForm((current) => ({
              ...current,
              [field]:
                field === "fullName"
                  ? normalizeCreateFullName(value)
                  : field === "phone"
                    ? normalizeCreatePhone(value)
                    : value,
            }))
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
        open={Boolean(editingUser)}
        title="Edit user"
        onCancel={() => {
          setEditingUser(null);
          setEditErrors({});
          setEditError("");
        }}
        hideActions
      >
        <UserForm
          mode="edit"
          form={editForm}
          errors={editErrors}
          formError={editError}
          submitting={editing}
          submitLabel="Save changes"
          onChange={(field, value) => setEditForm((current) => ({ ...current, [field]: value }))}
          onSubmit={handleEditSubmit}
          onCancel={() => {
            setEditingUser(null);
            setEditErrors({});
            setEditError("");
          }}
        />
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(resetUser)}
        title={`Reset password for ${resetUser?.fullName || "this user"}?`}
        message="This calls the existing admin reset-password endpoint and lets the backend handle hashing and email delivery."
        confirmLabel="Reset password"
        onConfirm={handleResetPassword}
        onCancel={() => {
          setResetUser(null);
          setResetForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
          setResetErrors({});
          setResetError("");
        }}
        busy={resetting}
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
        open={Boolean(deleteUser)}
        title={`Delete ${deleteUser?.fullName || "this user"}?`}
        message="This account may not be deleted if it belongs to an admin or is already linked to a student profile."
        confirmLabel="Delete user"
        confirmVariant="danger"
        onConfirm={handleDeleteUser}
        onCancel={() => setDeleteUser(null)}
        busy={deleting}
      />
    </div>
  );
}
