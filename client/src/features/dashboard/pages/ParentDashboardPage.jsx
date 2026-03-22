import api from "../../../lib/api";
import { useDashboardData } from "../../../hooks/useDashboardData";
import DashboardHeader from "../components/DashboardHeader";
import SimpleTable from "../components/SimpleTable";
import SectionCard from "../../../components/common/SectionCard";
import StatCard from "../../../components/common/StatCard";
import StatusBadge from "../../../components/common/StatusBadge";

const loadParentDashboard = async () => {
  const [studentsResponse, meetingsResponse] = await Promise.all([
    api.get("/students/my/parent"),
    api.get("/meetings/my/parent"),
  ]);

  return {
    students: studentsResponse.data || [],
    overview: meetingsResponse.data,
  };
};

function ParentDashboardPage() {
  const { data, loading, error, reload } = useDashboardData(loadParentDashboard);

  if (loading) {
    return <div className="panel">Loading parent dashboard...</div>;
  }

  if (error) {
    return (
      <div className="panel">
        <p className="text-lg font-semibold text-text">Parent dashboard failed to load</p>
        <p className="mt-2 text-sm text-muted">{error}</p>
        <button className="btn-secondary mt-5" type="button" onClick={reload}>
          Retry
        </button>
      </div>
    );
  }

  const children = data.students?.length ? data.students : data.overview?.children || [];
  const meetings = data.overview?.meetings || [];
  const payableChildren = children.filter((student) => student.paymentStatus !== "APPROVED").length;

  return (
    <div className="space-y-6">
      <DashboardHeader
        eyebrow="Parent portal"
        title="Child progress and school coordination"
        description="The parent dashboard reads only parent-authorized endpoints, so parents see their own children, fee status, and meetings without exposure to admin or teacher controls."
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Children" value={children.length} accent="amber" />
        <StatCard label="Meetings" value={meetings.length} accent="cyan" />
        <StatCard
          label="Upcoming"
          value={meetings.filter((meeting) => meeting.listStatus === "UPCOMING").length}
          accent="emerald"
        />
        <StatCard label="Need Attention" value={payableChildren} accent="rose" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <SectionCard title="Children summary" subtitle="Class, category, teacher, and fee progress">
          <SimpleTable
            columns={[
              { key: "fullName", label: "Student" },
              { key: "studentClass", label: "Class" },
              {
                key: "assignedTeacher",
                label: "Teacher",
                render: (student) => student.assignedTeacher?.fullName || "Pending",
              },
              {
                key: "paymentStatus",
                label: "Payment",
                render: (student) => <StatusBadge value={student.paymentStatus} />,
              },
              {
                key: "enrolmentStatus",
                label: "Enrolment",
                render: (student) => <StatusBadge value={student.enrolmentStatus} />,
              },
            ]}
            rows={children}
            emptyTitle="No children linked"
            emptyDescription="Children will appear here when an admin links the parent account to a student."
          />
        </SectionCard>

        <SectionCard title="Meeting schedule" subtitle="Parent view of school and teacher coordination">
          <SimpleTable
            columns={[
              { key: "title", label: "Title" },
              { key: "meetingType", label: "Type" },
              {
                key: "startAt",
                label: "Starts",
                render: (meeting) => new Date(meeting.startAt).toLocaleString(),
              },
              {
                key: "listStatus",
                label: "Status",
                render: (meeting) => <StatusBadge value={meeting.listStatus} />,
              },
            ]}
            rows={meetings.slice(0, 8)}
            emptyTitle="No meetings yet"
            emptyDescription="Upcoming parent meetings will appear here."
          />
        </SectionCard>
      </div>
    </div>
  );
}

export default ParentDashboardPage;
