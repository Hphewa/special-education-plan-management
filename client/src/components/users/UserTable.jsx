import { Link } from "react-router-dom";
import { Badge, Button, Card } from "../ui.jsx";
import { normalizeUserRecord } from "../../lib/accountValidation.js";

function StatusBadge({ active }) {
  return <Badge tone={active ? "green" : "orange"}>{active ? "Active" : "Inactive"}</Badge>;
}

export default function UserTable({ items, onEdit, onResetPassword, onDelete }) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-[28px] border border-[color:var(--line)] bg-white/82 lg:block">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[color:var(--line)] text-left">
            <thead className="bg-slate-50/80 text-xs font-bold uppercase tracking-[0.18em] text-slate-500">
              <tr>
                <th className="px-5 py-4">User</th>
                <th className="px-5 py-4">Username</th>
                <th className="px-5 py-4">Role</th>
                <th className="px-5 py-4">Phone</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--line)] text-sm text-slate-700">
              {items.map((item) => {
                const user = normalizeUserRecord(item);
                return (
                  <tr key={user._id} className="align-top">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">{user.fullName}</p>
                      <p className="mt-1 text-slate-500">{user.email}</p>
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-700">{user.username || "-"}</td>
                    <td className="px-5 py-4">{user.role}</td>
                    <td className="px-5 py-4">{user.phone || "-"}</td>
                    <td className="px-5 py-4">
                      <StatusBadge active={user.isActive} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <Link to={`/users/${user._id}`}>
                          <Button variant="secondary">Open</Button>
                        </Link>
                        <Button variant="ghost" onClick={() => onEdit(user)}>
                          Edit
                        </Button>
                        <Button variant="ghost" onClick={() => onResetPassword(user)}>
                          Reset Password
                        </Button>
                        <Button variant="danger" onClick={() => onDelete(user)}>
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-4 lg:hidden">
        {items.map((item) => {
          const user = normalizeUserRecord(item);
          return (
            <Card key={user._id} className="border border-[color:var(--line)] bg-white/82">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-bold text-slate-900">{user.fullName}</p>
                  <p className="mt-1 text-sm text-slate-600">{user.email}</p>
                </div>
                <StatusBadge active={user.isActive} />
              </div>

              <div className="mt-4 grid gap-2 text-sm text-slate-600">
                <p>Username: {user.username || "-"}</p>
                <p>Role: {user.role}</p>
                <p>Phone: {user.phone || "-"}</p>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <Link to={`/users/${user._id}`}>
                  <Button variant="secondary">Open</Button>
                </Link>
                <Button variant="ghost" onClick={() => onEdit(user)}>
                  Edit
                </Button>
                <Button variant="ghost" onClick={() => onResetPassword(user)}>
                  Reset Password
                </Button>
                <Button variant="danger" onClick={() => onDelete(user)}>
                  Delete
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}
