import { useEffect, useState } from "react";
import api from "../../lib/api.js";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Notice,
  PageIntro,
  Select,
} from "../../components/ui.jsx";
import { safeMessage } from "../../lib/utils.js";

export default function PaymentsPage() {
  const [students, setStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    try {
      const response = await api.get("/students/my/parent");
      setStudents(response.data || []);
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

  async function uploadSlip() {
    if (!selectedStudentId || !file) return;
    setWorking(true);
    setError("");
    setNotice("");
    try {
      const body = new FormData();
      body.append("slip", file);
      await api.post(`/payments/students/${selectedStudentId}/slip`, body, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setNotice("Payment slip uploaded.");
      setFile(null);
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setWorking(false);
    }
  }

  async function startStripe() {
    if (!selectedStudentId) return;
    setWorking(true);
    setError("");
    try {
      const response = await api.post("/payments/stripe/checkout-session", {
        studentId: selectedStudentId,
      });
      window.location.href = response.data.url;
    } catch (err) {
      setError(safeMessage(err));
      setWorking(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Parent"
        title="Payments"
        subtitle="Use the backend payment flow directly from the frontend with either bank slip upload or Stripe checkout."
      />
      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Card>
          <h2 className="section-title text-2xl font-bold">Make a payment</h2>
          <div className="mt-5 space-y-4">
            <Field label="Choose child">
              <Select value={selectedStudentId} onChange={(e) => setSelectedStudentId(e.target.value)}>
                <option value="">Select child</option>
                {students.map((student) => <option key={student._id} value={student._id}>{student.fullName}</option>)}
              </Select>
            </Field>
            <Field label="Upload slip">
              <Input type="file" accept=".pdf,image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            </Field>
            <div className="flex flex-wrap gap-3">
              <Button onClick={uploadSlip} disabled={working || !selectedStudentId || !file}>Upload payment slip</Button>
              <Button variant="accent" onClick={startStripe} disabled={working || !selectedStudentId}>Pay with Stripe</Button>
            </div>
            {notice ? <Notice tone="success">{notice}</Notice> : null}
            {error ? <Notice tone="error">{error}</Notice> : null}
          </div>
        </Card>

        <Card>
          <h2 className="section-title text-2xl font-bold">Child payment status</h2>
          <div className="mt-5 space-y-4">
            {loading ? (
              <p className="text-sm text-slate-500">Loading payment data...</p>
            ) : students.length === 0 ? (
              <EmptyState
                title="No linked students"
                text="Payment actions become available when your child account is linked to a student profile."
                showIcon={false}
              />
            ) : (
              students.map((student) => (
                <div key={student._id} className="rounded-[24px] bg-white/75 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-lg font-bold">{student.fullName}</p>
                      <p className="text-sm text-slate-600">{student.studentCode}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge tone={student.enrolmentStatus === "ACTIVE" ? "green" : "orange"}>{student.enrolmentStatus}</Badge>
                      <Badge tone="blue">{student.paymentStatus}</Badge>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
