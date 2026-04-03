import { Link } from "react-router-dom";
import { Badge, Button } from "../ui.jsx";
import StudentStatusBadges from "./StudentStatusBadges.jsx";
import { categoryLabel } from "../../lib/studentProfile.js";

export default function StudentCard({
  student,
  canEdit = false,
  canDelete = false,
  showTeacher = true,
  showParent = true,
  extraActions,
  onEdit,
  onDelete,
}) {
  return (
    <div className="rounded-[24px] border border-[color:var(--line)] bg-white/82 p-5 shadow-[0_12px_28px_rgba(108,138,228,0.08)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">
            {student.studentCode || "Student"}
          </p>
          <p className="mt-2 text-xl font-bold text-slate-900">{student.fullName}</p>
          <p className="mt-1 text-sm text-slate-600">
            {student.studentClass || "Class not set"} | {categoryLabel(student.category)}
          </p>
        </div>
        <StudentStatusBadges
          enrolmentStatus={student.enrolmentStatus}
          paymentStatus={student.paymentStatus}
          paymentMethod={student.paymentMethod}
        />
      </div>

      <div className="mt-5 grid gap-3 text-sm text-slate-600 md:grid-cols-2">
        {showTeacher ? (
          <p>
            <span className="font-semibold text-slate-800">Teacher:</span>{" "}
            {student.assignedTeacher?.fullName || "-"}
          </p>
        ) : null}
        {showParent ? (
          <p>
            <span className="font-semibold text-slate-800">Parent:</span>{" "}
            {student.parentInfo?.name || "-"}
          </p>
        ) : null}
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <Link to={`/students/${student._id}`}>
          <Button variant="secondary">View details</Button>
        </Link>
        {extraActions}
        {canEdit ? <Button onClick={() => onEdit?.(student)}>Edit</Button> : null}
        {canDelete ? (
          <Button variant="danger" onClick={() => onDelete?.(student)}>
            Delete
          </Button>
        ) : null}
      </div>

      {student.termFeeAmount ? (
        <div className="mt-4">
          <Badge tone="blue">Term fee: LKR {Number(student.termFeeAmount).toLocaleString()}</Badge>
        </div>
      ) : null}
    </div>
  );
}
