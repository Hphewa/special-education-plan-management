import { useState } from "react";
import api from "../../../lib/api";
import { useDashboardData } from "../../../hooks/useDashboardData";
import DashboardHeader from "../components/DashboardHeader";
import IEPPlanCreateSection from "../components/IEPPlanCreateSection";
import SimpleTable from "../components/SimpleTable";
import SectionCard from "../../../components/common/SectionCard";
import StatCard from "../../../components/common/StatCard";
import StatusBadge from "../../../components/common/StatusBadge";

const loadTeacherDashboard = async () => {
  const [studentsResponse, meetingsResponse, plansResponse] = await Promise.all([
    api.get("/students/my/teacher"),
    api.get("/meetings"),
    api.get("/iep-plans"),
  ]);

  return {
    students: studentsResponse.data || [],
    meetings: meetingsResponse.data || [],
    plans: plansResponse.data.data || [],
  };
};

function TeacherDashboardPage() {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const { data, loading, error, reload } = useDashboardData(loadTeacherDashboard);

  if (loading) {
    return <div className="panel">Loading teacher dashboard...</div>;
  }

  if (error) {
    return (
      <div className="panel">
        <p className="text-lg font-semibold text-text">Teacher dashboard failed to load</p>
        <p className="mt-2 text-sm text-muted">{error}</p>
        <button className="btn-secondary mt-5" type="button" onClick={reload}>
          Retry
        </button>
      </div>
    );
  }

  const activePlans = data.plans.filter((plan) => plan.planStatus === "ACTIVE").length;
  const upcomingMeetings = data.meetings.filter((meeting) => meeting.listStatus === "UPCOMING").length;

  return (
    <div className="space-y-6">
      <DashboardHeader
        eyebrow="Teaching"
        title="Assigned learner workspace"
        description="The teacher dashboard only uses the teacher-specific endpoints, so the screen stays focused on assigned students, meetings, and the teacher's own IEP plans."
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Assigned Students" value={data.students.length} accent="emerald" />
        <StatCard label="All Meetings" value={data.meetings.length} accent="cyan" />
        <StatCard label="Upcoming" value={upcomingMeetings} accent="amber" />
        <StatCard label="Active IEPs" value={activePlans} accent="rose" />
      </div>

      <SectionCard
        title="IEP plan actions"
        subtitle="Open the guided plan builder only when you need to create a new plan."
        action={
          <button
            className={showCreateForm ? "btn-secondary" : "btn-primary"}
            type="button"
            onClick={() => setShowCreateForm((current) => !current)}
            disabled={!data.students.length}
          >
            {showCreateForm ? "Close plan builder" : "Create new IEP plan"}
          </button>
        }
      >
        <div className="rounded-3xl border border-primary/15 bg-background p-5 shadow-card">
          <p className="text-sm uppercase tracking-[0.25em] text-primary">Quick action</p>
          <h3 className="mt-3 text-xl font-semibold text-text">
            Build a structured IEP plan for an assigned student
          </h3>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-muted">
            Use the plan builder to enter academic year, strengths, challenges,
            priority areas, and measurable goals in the exact format expected by
            your backend.
          </p>
          {!data.students.length ? (
            <p className="mt-4 text-sm text-muted">
              No assigned students are available yet, so plan creation is disabled.
            </p>
          ) : null}
        </div>
      </SectionCard>

      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <SectionCard title="Student snapshot" subtitle="Category, class, and active payment state">
          <SimpleTable
            columns={[
              { key: "fullName", label: "Student" },
              { key: "studentClass", label: "Class" },
              {
                key: "category",
                label: "Category",
                render: (student) => student.category.replaceAll("_", " "),
              },
              {
                key: "paymentStatus",
                label: "Payment",
                render: (student) => <StatusBadge value={student.paymentStatus} />,
              },
            ]}
            rows={data.students.slice(0, 6)}
            emptyTitle="No assigned students"
            emptyDescription="Students will appear here after an admin assigns them to this teacher."
          />
        </SectionCard>

        <SectionCard title="Upcoming meetings" subtitle="Teacher-owned or teacher-relevant meetings">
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
            rows={data.meetings.slice(0, 6)}
            emptyTitle="No meetings"
            emptyDescription="Meeting schedules will appear here after creation."
          />
        </SectionCard>
      </div>

      {showCreateForm ? (
        <IEPPlanCreateSection
          students={data.students}
          onCreated={async () => {
            await reload();
            setShowCreateForm(false);
          }}
        />
      ) : null}

      <SectionCard title="IEP plan tracking" subtitle="Plans created by this teacher">
        <SimpleTable
          columns={[
            { key: "planTitle", label: "Plan" },
            { key: "studentName", label: "Student" },
            { key: "academicYear", label: "Academic Year" },
            {
              key: "planStatus",
              label: "Status",
              render: (plan) => <StatusBadge value={plan.planStatus} />,
            },
            {
              key: "goals",
              label: "Goals",
              render: (plan) => plan.goals?.length || 0,
            },
          ]}
          rows={data.plans.slice(0, 8)}
          emptyTitle="No IEP plans"
          emptyDescription="Plans created by the teacher will appear here."
        />
      </SectionCard>
    </div>
  );
}

export default TeacherDashboardPage;
