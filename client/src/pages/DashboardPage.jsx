import { useEffect, useState } from "react";
import api from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import {
  Card,
  EmptyState,
  LoadingBlock,
  PageIntro,
  StatCard,
  Badge,
} from "../components/ui.jsx";
import { formatDateTime, safeMessage } from "../lib/utils.js";

export default function DashboardPage() {
  const { user } = useAuth();
  const [state, setState] = useState({ loading: true, error: "", data: null });

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        if (user?.role === "ADMIN") {
          const responses = await Promise.all([
            api.get("/users?limit=50"),
            api.get("/students"),
            api.get("/meetings"),
          ]);
          if (!active) return;
          setState({
            loading: false,
            error: "",
            data: {
              users: responses[0].data.items || [],
              students: responses[1].data || [],
              meetings: responses[2].data || [],
            },
          });
        } else if (user?.role === "TEACHER") {
          const responses = await Promise.all([
            api.get("/students/my/teacher"),
            api.get("/iep-plans"),
            api.get("/activities"),
            api.get("/meetings"),
          ]);
          if (!active) return;
          setState({
            loading: false,
            error: "",
            data: {
              students: responses[0].data || [],
              plans: responses[1].data.data || [],
              activities: responses[2].data.data?.items || [],
              meetings: responses[3].data || [],
            },
          });
        } else {
          const responses = await Promise.all([
            api.get("/students/my/parent"),
            api.get(`/student-activities/parent/${user._id}`),
            api.get("/meetings/my/parent"),
          ]);
          if (!active) return;
          setState({
            loading: false,
            error: "",
            data: {
              students: responses[0].data || [],
              assignments: responses[1].data.data?.items || [],
              overview: responses[2].data,
            },
          });
        }
      } catch (error) {
        if (!active) return;
        setState({ loading: false, error: safeMessage(error), data: null });
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [user]);

  if (state.loading) return <LoadingBlock text="Loading workspace overview..." />;
  if (state.error) return <EmptyState title="Dashboard unavailable" text={state.error} />;

  if (user.role === "ADMIN") {
    const { users, students, meetings } = state.data;
    return (
      <div className="space-y-6">
        <PageIntro
          eyebrow="Admin Control"
          title="School-wide overview"
          subtitle="Track platform activity, learner status, and family-facing coordination in one place."
        />

        <div className="grid gap-5 md:grid-cols-3">
          <StatCard label="Users" value={users.length} hint="Admin, teacher, and parent accounts." />
          <StatCard label="Students" value={students.length} hint="Profiles managed in the system." tone="accent" />
          <StatCard label="Meetings" value={meetings.length} hint="Upcoming and completed sessions." tone="rose" />
        </div>

        <Card>
          <div className="flex items-center justify-between">
            <h2 className="section-title text-2xl font-bold">Recent students</h2>
            <Badge tone="orange">{students.filter((item) => item.enrolmentStatus === "PENDING").length} pending</Badge>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {students.slice(0, 6).map((student) => (
              <div key={student._id} className="rounded-[24px] bg-white/75 p-5">
                <p className="text-xs uppercase tracking-[0.24em] text-slate-500">{student.studentCode}</p>
                <p className="mt-2 text-lg font-bold">{student.fullName}</p>
                <p className="mt-1 text-sm text-slate-600">{student.studentClass}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  if (user.role === "TEACHER") {
    const { students, plans, activities, meetings } = state.data;
    return (
      <div className="space-y-6">
        <PageIntro
          eyebrow="Teacher Workspace"
          title="Teaching and progress at a glance"
          subtitle="Everything here is shaped around your assigned learners, the plans you own, and the activities you created."
        />

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Assigned Students" value={students.length} hint="Only active students linked to you." />
          <StatCard label="IEP Plans" value={plans.length} hint="Plans created under your account." tone="accent" />
          <StatCard label="Activities" value={activities.length} hint="Reusable learning activities." tone="rose" />
          <StatCard label="Meetings" value={meetings.length} hint="Sessions you created or attend." tone="slate" />
        </div>

        <Card>
          <h2 className="section-title text-2xl font-bold">Upcoming meeting timeline</h2>
          <div className="mt-5 space-y-4">
            {meetings.slice(0, 5).map((meeting) => (
              <div key={meeting._id} className="rounded-[24px] bg-white/75 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-lg font-bold">{meeting.title}</p>
                    <p className="text-sm text-slate-600">{meeting.meetingType}</p>
                  </div>
                  <Badge tone={meeting.listStatus === "UPCOMING" ? "green" : "slate"}>
                    {meeting.listStatus}
                  </Badge>
                </div>
                <p className="mt-3 text-sm text-slate-600">{formatDateTime(meeting.startAt)}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  const { students, assignments, overview } = state.data;
  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Parent Portal"
        title="Your child’s support journey"
        subtitle="See your children, track current assignments, and stay ready for meetings and school actions."
      />

      <div className="grid gap-5 md:grid-cols-3">
        <StatCard label="Children" value={students.length} hint="Profiles linked to your account." />
        <StatCard label="Assignments" value={assignments.length} hint="Home tasks currently visible to you." tone="accent" />
        <StatCard label="Meetings" value={overview.meetings?.length || 0} hint="Parent meetings and consultations." tone="rose" />
      </div>
    </div>
  );
}
