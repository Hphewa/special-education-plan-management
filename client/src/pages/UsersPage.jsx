import { useEffect, useState } from "react";
import api from "../lib/api.js";
import {
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Notice,
  PageIntro,
  Select,
} from "../components/ui.jsx";
import { safeMessage } from "../lib/utils.js";

const initialForm = {
  fullName: "",
  email: "",
  phone: "",
  password: "",
  role: "TEACHER",
};

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function loadUsers() {
    setLoading(true);
    try {
      const response = await api.get("/users?limit=100");
      setUsers(response.data.items || []);
      setError("");
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      await api.post("/users", form);
      setNotice("User created and credentials email sent.");
      setForm(initialForm);
      await loadUsers();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  const filtered = users.filter((user) => {
    const text = `${user.fullName} ${user.email} ${user.role}`.toLowerCase();
    return text.includes(query.toLowerCase());
  });

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Admin"
        title="User management"
        subtitle="Create teacher, parent, and admin accounts directly from the frontend."
      />
      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <h2 className="section-title text-2xl font-bold">Create account</h2>
          <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
            <Field label="Full name">
              <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
            </Field>
            <Field label="Email">
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </Field>
            <Field label="Phone">
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </Field>
            <Field label="Temporary password">
              <Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            </Field>
            <Field label="Role">
              <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="TEACHER">Teacher</option>
                <option value="PARENT">Parent</option>
                <option value="ADMIN">Admin</option>
              </Select>
            </Field>
            {notice ? <Notice tone="success">{notice}</Notice> : null}
            {error ? <Notice tone="error">{error}</Notice> : null}
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Create user"}
            </Button>
          </form>
        </Card>
        <Card>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="section-title text-2xl font-bold">Directory</h2>
              <p className="mt-1 text-sm text-slate-600">Search through all current platform users.</p>
            </div>
            <Input
              placeholder="Search by name, email, role"
              className="md:max-w-xs"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="mt-5 space-y-4">
            {loading ? (
              <p className="text-sm text-slate-500">Loading users...</p>
            ) : filtered.length === 0 ? (
              <EmptyState title="No users found" text="Try a different search or create the first account." />
            ) : (
              filtered.map((user) => (
                <div key={user._id} className="rounded-[24px] bg-white/75 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-lg font-bold">{user.fullName}</p>
                      <p className="text-sm text-slate-600">{user.email}</p>
                    </div>
                    <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                      {user.role}
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-slate-500">
                    Username: {user.username || "-"} | Phone: {user.phone || "-"}
                  </p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
