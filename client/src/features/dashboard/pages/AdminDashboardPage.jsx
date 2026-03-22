import api from "../../../lib/api";
import { useDashboardData } from "../../../hooks/useDashboardData";
import DashboardHeader from "../components/DashboardHeader";
import SimpleTable from "../components/SimpleTable";
import SectionCard from "../../../components/common/SectionCard";
import StatCard from "../../../components/common/StatCard";
import StatusBadge from "../../../components/common/StatusBadge";

const loadAdminDashboard = async () => {
  const [usersResponse, studentsResponse, meetingsResponse, plansResponse] = await Promise.all([
    api.get("/users?limit=50"),
    api.get("/students"),
    api.get("/meetings"),
    api.get("/iep-plans"),
  ]);

  return {
    users: usersResponse.data.items || [],
    students: studentsResponse.data || [],
    meetings: meetingsResponse.data || [],
    plans: plansResponse.data.data || [],
  };
};

function AdminDashboardPage() {
  const { data, loading, error, reload } = useDashboardData(loadAdminDashboard);

  if (loading) {
    return <div className="panel">Loading admin dashboard...</div>;
  }

  if (error) {
    return (
      <div className="panel">
        <p className="text-lg font-semibold text-text">Admin dashboard failed to load</p>
        <p className="mt-2 text-sm text-muted">{error}</p>
        <button className="btn-secondary mt-5" type="button" onClick={reload}>
          Retry
        </button>
      </div>
    );
  }

  const roleCounts = data.users.reduce(
    (accumulator, user) => {
      accumulator[user.role] = (accumulator[user.role] || 0) + 1;
      return accumulator;
    },
    { ADMIN: 0, TEACHER: 0, PARENT: 0 }
  );

  const pendingPayments = data.students.filter(
    (student) => student.paymentStatus === "PENDING_APPROVAL"
  ).length;

  return (
    <div className="space-y-6">
      <DashboardHeader
        eyebrow="Administration"
        title="System overview"
        description="This dashboard is split for the admin role and surfaces the main entities your backend already manages: users, students, meetings, and IEP plans."
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Users" value={data.users.length} hint="All active and inactive accounts" />
        <StatCard
          label="Students"
          value={data.students.length}
          hint="Registered student profiles"
          accent="emerald"
        />
        <StatCard
          label="Meetings"
          value={data.meetings.length}
          hint="School and therapy sessions"
          accent="amber"
        />
        <StatCard
          label="IEP Plans"
          value={data.plans.length}
          hint="Plans visible to admin"
          accent="cyan"
        />
        <StatCard
          label="Pending Fees"
          value={pendingPayments}
          hint="Slip approvals waiting for action"
          accent="rose"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <SectionCard title="User role distribution" subtitle="Quick role balance across the system">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Admins" value={roleCounts.ADMIN} accent="cyan" />
            <StatCard label="Teachers" value={roleCounts.TEACHER} accent="emerald" />
            <StatCard label="Parents" value={roleCounts.PARENT} accent="amber" />
          </div>
        </SectionCard>

        <SectionCard title="Payment and enrolment watch" subtitle="Students needing admin attention">
          <div className="space-y-4">
            {data.students.slice(0, 4).map((student) => (
              <div
                key={student._id}
                className="rounded-2xl border border-primary/10 bg-background p-4 transition hover:border-primary/20 hover:shadow-soft"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium text-text">{student.fullName}</p>
                    <p className="mt-1 text-sm text-muted">{student.studentCode}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <StatusBadge value={student.enrolmentStatus} />
                    <StatusBadge value={student.paymentStatus} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Recent students" subtitle="Student, teacher, parent, and payment state">
        <SimpleTable
          columns={[
            { key: "fullName", label: "Student" },
            { key: "studentCode", label: "Code" },
            {
              key: "teacher",
              label: "Teacher",
              render: (student) => student.assignedTeacher?.fullName || "Not assigned",
            },
            {
              key: "parent",
              label: "Parent",
              render: (student) => student.parentInfo?.name || "No parent",
            },
            {
              key: "paymentStatus",
              label: "Payment",
              render: (student) => <StatusBadge value={student.paymentStatus} />,
            },
          ]}
          rows={data.students.slice(0, 8)}
          emptyTitle="No students yet"
          emptyDescription="Student profiles will appear here after the admin creates them."
        />
      </SectionCard>
    </div>
  );
}

export default AdminDashboardPage;
