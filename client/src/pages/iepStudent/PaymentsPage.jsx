import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PaymentOptionsSection from "../../components/students/PaymentOptionsSection.jsx";
import api from "../../lib/api.js";
import {
  Button,
  EmptyState,
  Notice,
  PageIntro,
  LoadingBlock,
} from "../../components/ui.jsx";
import { normalizeStudentRecord } from "../../lib/studentProfile.js";
import { safeMessage } from "../../lib/utils.js";

export default function PaymentsPage() {
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const selectedStudentId = searchParams.get("studentId") || "";

  const visibleStudents = useMemo(() => {
    if (!selectedStudentId) return students;
    return students.filter((student) => String(student._id) === String(selectedStudentId));
  }, [selectedStudentId, students]);

  const selectedStudent = useMemo(
    () => visibleStudents.find((student) => String(student._id) === String(selectedStudentId)) || null,
    [selectedStudentId, visibleStudents]
  );

  const subtitle = selectedStudentId
    ? "Use the current backend payment rules for the selected child only."
    : "Choose either the Stripe demo checkout or the existing slip upload flow for each linked child using the current backend payment rules.";

  async function load() {
    setLoading(true);
    try {
      const response = await api.get("/students/my/parent");
      setStudents((response.data || []).map(normalizeStudentRecord));
      setError("");
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function refreshStudent(studentId) {
    const response = await api.get(`/students/${studentId}`);
    const nextStudent = normalizeStudentRecord(response.data);
    setStudents((current) =>
      current.map((student) => (student._id === nextStudent._id ? nextStudent : student))
    );
    return nextStudent;
  }

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Parent"
        title="Payments"
        subtitle={subtitle}
        actions={
          selectedStudentId ? (
            <Link to="/payments">
              <Button variant="secondary">View all children</Button>
            </Link>
          ) : null
        }
      />

      {error ? <Notice tone="error">{error}</Notice> : null}

      {loading ? (
        <LoadingBlock text="Loading payment options..." />
      ) : students.length === 0 ? (
        <EmptyState
          title="No linked students"
          text="Payment actions become available when your child account is linked to a student profile."
          showIcon={false}
        />
      ) : selectedStudentId && !selectedStudent ? (
        <EmptyState
          title="Selected child not found"
          text="That payment view is not available for this parent account. You can return to the full payments page and choose another child."
          showIcon={false}
          actions={
            <Link to="/payments">
              <Button>Open all payments</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          {visibleStudents.map((student) => (
            <PaymentOptionsSection
              key={student._id}
              student={student}
              onRefresh={() => refreshStudent(student._id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
