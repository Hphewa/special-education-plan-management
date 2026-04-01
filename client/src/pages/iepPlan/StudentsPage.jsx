import { useCallback, useEffect, useState } from "react";
import api from "../../lib/api.js";
import { useAuth } from "../../context/useAuth.jsx";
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
  Textarea,
} from "../../components/ui.jsx";
import { safeMessage } from "../../lib/utils.js";

const initialForm = {
  fullName: "",
  dob: "",
  gender: "MALE",
  studentClass: "",
  assignedTeacher: "",
  parentUserId: "",
  parentName: "",
  parentPhone: "",
  parentEmail: "",
  parentNIC: "",
  parentJob: "",
  parentAddress: "",
  category: "SPECIFIC_LEARNING_DISABILITIES",
  primaryChallenges: "",
  strengths: "",
};

export default function StudentsPage() {
  const { user } = useAuth();
  const isAdmin = user.role === "ADMIN";
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [parents, setParents] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (isAdmin) {
        const [studentRes, userRes] = await Promise.all([
          api.get("/students"),
          api.get("/users?limit=200"),
        ]);
        const items = userRes.data.items || [];
        setStudents(studentRes.data || []);
        setTeachers(items.filter((item) => item.role === "TEACHER" && item.isActive));
        setParents(items.filter((item) => item.role === "PARENT" && item.isActive));
      } else if (user.role === "TEACHER") {
        const response = await api.get("/students/my/teacher");
        setStudents(response.data || []);
      } else {
        const response = await api.get("/students/my/parent");
        setStudents(response.data || []);
      }
      setError("");
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setLoading(false);
    }
  }, [isAdmin, user.role]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      const profileExtensions =
        form.category === "AUTISM_SPECTRUM_DISORDER_ASD"
          ? { communicationMode: "VERBAL", sensoryTriggers: "General sensitivity" }
          : form.category === "ADHD"
            ? { attentionSpanMinutes: 10, reinforcementType: "PRAISE" }
            : form.category === "SPEECH_LANGUAGE_DISORDERS"
              ? { speechLevel: "MILD", therapyFrequency: "WEEKLY" }
              : form.category === "SPECIFIC_LEARNING_DISABILITIES"
                ? { readingLevel: "Developing" }
                : {};

      await api.post("/students", {
        fullName: form.fullName,
        dob: form.dob,
        gender: form.gender,
        studentClass: form.studentClass,
        assignedTeacher: form.assignedTeacher,
        category: form.category,
        primaryChallenges: form.primaryChallenges,
        strengths: form.strengths,
        parentInfo: {
          parentUser: form.parentUserId,
          name: form.parentName,
          phone: form.parentPhone,
          email: form.parentEmail,
          nic: form.parentNIC,
          job: form.parentJob,
          address: form.parentAddress,
        },
        profileExtensions,
      });
      setNotice("Student created.");
      setForm(initialForm);
      await load();
    } catch (err) {
      setError(safeMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow={isAdmin ? "Admin" : user.role === "TEACHER" ? "Teacher" : "Parent"}
        title={isAdmin ? "Student records" : user.role === "TEACHER" ? "Assigned students" : "My children"}
        subtitle="Browse the student profiles already managed in your backend and keep the special education context visible."
      />
      <div className={isAdmin ? "grid gap-6 xl:grid-cols-[0.95fr_1.05fr]" : "space-y-6"}>
        {isAdmin ? (
          <Card>
            <h2 className="section-title text-2xl font-bold">Create student profile</h2>
            <form className="mt-5 space-y-4" onSubmit={handleCreate}>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Full name">
                  <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
                </Field>
                <Field label="Date of birth">
                  <Input type="date" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} required />
                </Field>
                <Field label="Gender">
                  <Select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </Select>
                </Field>
                <Field label="Class">
                  <Input value={form.studentClass} onChange={(e) => setForm({ ...form, studentClass: e.target.value })} required />
                </Field>
                <Field label="Assigned teacher">
                  <Select value={form.assignedTeacher} onChange={(e) => setForm({ ...form, assignedTeacher: e.target.value })} required>
                    <option value="">Select teacher</option>
                    {teachers.map((teacher) => <option key={teacher._id} value={teacher._id}>{teacher.fullName}</option>)}
                  </Select>
                </Field>
                <Field label="Linked parent account">
                  <Select value={form.parentUserId} onChange={(e) => setForm({ ...form, parentUserId: e.target.value })} required>
                    <option value="">Select parent</option>
                    {parents.map((parent) => <option key={parent._id} value={parent._id}>{parent.fullName}</option>)}
                  </Select>
                </Field>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Parent name">
                  <Input value={form.parentName} onChange={(e) => setForm({ ...form, parentName: e.target.value })} required />
                </Field>
                <Field label="Parent email">
                  <Input type="email" value={form.parentEmail} onChange={(e) => setForm({ ...form, parentEmail: e.target.value })} required />
                </Field>
                <Field label="Parent phone">
                  <Input value={form.parentPhone} onChange={(e) => setForm({ ...form, parentPhone: e.target.value })} required />
                </Field>
                <Field label="Parent NIC">
                  <Input value={form.parentNIC} onChange={(e) => setForm({ ...form, parentNIC: e.target.value })} required />
                </Field>
                <Field label="Parent job">
                  <Input value={form.parentJob} onChange={(e) => setForm({ ...form, parentJob: e.target.value })} required />
                </Field>
                <Field label="Parent address">
                  <Input value={form.parentAddress} onChange={(e) => setForm({ ...form, parentAddress: e.target.value })} required />
                </Field>
              </div>
              <Field label="Category">
                <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  <option value="SPECIFIC_LEARNING_DISABILITIES">Specific learning disabilities</option>
                  <option value="AUTISM_SPECTRUM_DISORDER_ASD">Autism spectrum disorder</option>
                  <option value="ADHD">ADHD</option>
                  <option value="SPEECH_LANGUAGE_DISORDERS">Speech language disorders</option>
                  <option value="OTHER">Other</option>
                </Select>
              </Field>
              <Field label="Primary challenges">
                <Textarea rows={3} value={form.primaryChallenges} onChange={(e) => setForm({ ...form, primaryChallenges: e.target.value })} required />
              </Field>
              <Field label="Strengths">
                <Textarea rows={3} value={form.strengths} onChange={(e) => setForm({ ...form, strengths: e.target.value })} required />
              </Field>
              {notice ? <Notice tone="success">{notice}</Notice> : null}
              {error ? <Notice tone="error">{error}</Notice> : null}
              <Button type="submit" disabled={submitting}>
                {submitting ? "Saving..." : "Create student"}
              </Button>
            </form>
          </Card>
        ) : null}
        <Card>
          <h2 className="section-title text-2xl font-bold">Student list</h2>
          <div className="mt-5 space-y-4">
            {loading ? (
              <p className="text-sm text-slate-500">Loading students...</p>
            ) : students.length === 0 ? (
              <EmptyState title="No student records yet" text="Students will appear here once they are linked to your role." />
            ) : (
              students.map((student) => (
                <div key={student._id} className="rounded-[24px] bg-white/75 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.24em] text-slate-500">{student.studentCode}</p>
                      <p className="mt-2 text-xl font-bold">{student.fullName}</p>
                      <p className="mt-1 text-sm text-slate-600">{student.studentClass} | {student.category}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge tone={student.enrolmentStatus === "ACTIVE" ? "green" : "orange"}>{student.enrolmentStatus}</Badge>
                      <Badge tone="blue">{student.paymentStatus}</Badge>
                    </div>
                  </div>
                  <div className="mt-4 grid gap-2 text-sm text-slate-600 md:grid-cols-2">
                    <p>Teacher: {student.assignedTeacher?.fullName || "-"}</p>
                    <p>Parent: {student.parentInfo?.name || "-"}</p>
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
