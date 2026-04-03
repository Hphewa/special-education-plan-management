import { useEffect, useState } from "react";
import PaymentOptionsSection from "../../components/students/PaymentOptionsSection.jsx";
import api from "../../lib/api.js";
import {
  EmptyState,
  Notice,
  PageIntro,
  LoadingBlock,
} from "../../components/ui.jsx";
import { normalizeStudentRecord } from "../../lib/studentProfile.js";
import { safeMessage } from "../../lib/utils.js";

export default function PaymentsPage() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
        subtitle="Choose either the Stripe demo checkout or the existing slip upload flow for each linked child using the current backend payment rules."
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
      ) : (
        <div className="space-y-6">
          {students.map((student) => (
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
