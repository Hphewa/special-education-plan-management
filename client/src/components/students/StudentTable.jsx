import { Link } from "react-router-dom";
import { Button } from "../ui.jsx";
import StudentStatusBadges from "./StudentStatusBadges.jsx";
import { categoryLabel } from "../../lib/studentProfile.js";

export default function StudentTable({
  items,
  canEdit = false,
  canDelete = false,
  showTeacher = true,
  showParent = true,
  renderExtraActions,
  onEdit,
  onDelete,
}) {
  return (
    <div className="hidden overflow-hidden rounded-[24px] border border-[color:var(--line)] bg-white md:block">
      <table className="min-w-full divide-y divide-[color:var(--line)]">
        <thead className="bg-white">
          <tr className="text-left text-xs font-bold uppercase tracking-[0.18em] text-slate-500">
            <th className="px-4 py-4">Code</th>
            <th className="px-4 py-4">Student</th>
            <th className="px-4 py-4">Class</th>
            <th className="px-4 py-4">Category</th>
            {showTeacher ? <th className="px-4 py-4">Teacher</th> : null}
            {showParent ? <th className="px-4 py-4">Parent</th> : null}
            <th className="px-4 py-4">Statuses</th>
            <th className="px-4 py-4">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[color:var(--line)] bg-white">
          {items.map((student) => (
            <tr key={student._id} className="align-top">
              <td className="px-4 py-4 text-sm font-semibold text-slate-700">{student.studentCode}</td>
              <td className="px-4 py-4">
                <p className="text-sm font-semibold text-slate-900">{student.fullName}</p>
                <p className="mt-1 text-xs text-slate-500">{student.parentInfo?.email || "-"}</p>
              </td>
              <td className="px-4 py-4 text-sm text-slate-700">{student.studentClass || "-"}</td>
              <td className="px-4 py-4 text-sm text-slate-700">{categoryLabel(student.category)}</td>
              {showTeacher ? (
                <td className="px-4 py-4 text-sm text-slate-700">{student.assignedTeacher?.fullName || "-"}</td>
              ) : null}
              {showParent ? (
                <td className="px-4 py-4 text-sm text-slate-700">{student.parentInfo?.name || "-"}</td>
              ) : null}
              <td className="px-4 py-4">
                <StudentStatusBadges
                  enrolmentStatus={student.enrolmentStatus}
                  paymentStatus={student.paymentStatus}
                  paymentMethod={student.paymentMethod}
                />
              </td>
              <td className="px-4 py-4">
                <div className="flex flex-wrap gap-2">
                  <Link to={`/students/${student._id}`}>
                    <Button variant="secondary" className="px-4 py-2">
                      View
                    </Button>
                  </Link>
                  {renderExtraActions ? renderExtraActions(student) : null}
                  {canEdit ? (
                    <Button className="px-4 py-2" onClick={() => onEdit?.(student)}>
                      Edit
                    </Button>
                  ) : null}
                  {canDelete ? (
                    <Button variant="danger" className="px-4 py-2" onClick={() => onDelete?.(student)}>
                      Delete
                    </Button>
                  ) : null}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
