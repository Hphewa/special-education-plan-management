import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "../lib/api.js";
import { useAuth } from "../context/useAuth.jsx";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingBlock,
  PageIntro,
  SectionHeader,
  StatCard,
} from "../components/ui.jsx";
import { formatDateTime, safeMessage } from "../lib/utils.js";

function StudentMiniCard({ student }) {
  return (
    <div className="rounded-[24px] bg-white/78 p-5">
      <p className="text-xs uppercase tracking-[0.24em] text-slate-500">{student.studentCode || "Student"}</p>
      <p className="mt-2 text-lg font-bold text-slate-900">{student.fullName}</p>
      <p className="mt-1 text-sm text-slate-600">{student.studentClass || "Class not set"}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {student.enrolmentStatus ? (
          <Badge tone={student.enrolmentStatus === "ACTIVE" ? "green" : "orange"}>
            {student.enrolmentStatus}
          </Badge>
        ) : null}
        {student.paymentStatus ? <Badge tone="blue">{student.paymentStatus}</Badge> : null}
      </div>
    </div>
  );
}

function MeetingMiniCard({ meeting }) {
  return (
    <div className="rounded-[24px] bg-white/78 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-lg font-bold text-slate-900">{meeting.title}</p>
          <p className="mt-1 text-sm text-slate-600">{meeting.meetingType}</p>
        </div>
        <Badge tone={meeting.listStatus === "UPCOMING" ? "green" : "slate"}>
          {meeting.listStatus || "Scheduled"}
        </Badge>
      </div>
      <p className="mt-4 text-sm text-slate-600">{formatDateTime(meeting.startAt)}</p>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [state, setState] = useState({ loading: true, error: "", data: null });

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        if (user?.role === "ADMIN") {
          const responses = await Promise.all([api.get("/users?limit=50"), api.get("/students"), api.get("/meetings")]);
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
          return;
        }

        if (user?.role === "TEACHER") {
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
          return;
        }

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
            overview: responses[2].data || {},
          },
        });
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
    const roleCounts = users.reduce(
      (accumulator, current) => ({
        ...accumulator,
        [current.role]: (accumulator[current.role] || 0) + 1,
      }),
      {}
    );

    return (
      <div className="space-y-6">
        <PageIntro
          eyebrow="Admin dashboard"
          title="A calmer school-wide overview"
          subtitle="Track users, students, and meetings from one clear summary instead of jumping between crowded screens."
          actions={
            <Link to="/users">
              <Button>Create or review users</Button>
            </Link>
          }
        />

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Users" value={users.length} hint="All active platform accounts." tone="sage" />
          <StatCard label="Students" value={students.length} hint="Learner profiles in the system." tone="blush" />
          <StatCard label="Meetings" value={meetings.length} hint="Upcoming and completed sessions." tone="sky" />
          <StatCard
            label="Pending enrolment"
            value={students.filter((item) => item.enrolmentStatus === "PENDING").length}
            hint="Students waiting for final activation."
            tone="cream"
          />
        </div>

        <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
          <Card>
            <SectionHeader
              title="User roles"
              subtitle="A quick look at who is active in the platform."
            />
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              {["ADMIN", "TEACHER", "PARENT"].map((role) => (
                <div key={role} className="rounded-[24px] bg-white/78 p-5">
                  <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-500">{role}</p>
                  <p className="mt-3 text-3xl font-extrabold text-slate-900">{roleCounts[role] || 0}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <SectionHeader
              title="Recent students"
              subtitle="Review current learner records and visible statuses."
              actions={
                <Link to="/students">
                  <Button variant="secondary">Open students</Button>
                </Link>
              }
            />
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {students.slice(0, 4).map((student) => (
                <StudentMiniCard key={student._id} student={student} />
              ))}
            </div>
          </Card>
        </div>

        <Card>
          <SectionHeader
            title="Upcoming meetings"
            subtitle="Keep school-parent coordination visible."
            actions={
              <Link to="/meetings">
                <Button variant="secondary">Open meetings</Button>
              </Link>
            }
          />
          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            {meetings.slice(0, 3).map((meeting) => (
              <MeetingMiniCard key={meeting._id} meeting={meeting} />
            ))}
          </div>
        </Card>
      </div>
    );
  }

  if (user.role === "TEACHER") {
    const { students, plans, activities, meetings } = state.data;
    const activePlans = plans.filter((item) => item.planStatus === "ACTIVE").length;

    return (
      <div className="space-y-6">
        <PageIntro
          eyebrow="Teacher dashboard"
          title="Your teaching and support overview"
          subtitle="Move from students to IEP plans, activities, assignments, and meetings through a cleaner daily workspace."
          actions={
            <div className="flex flex-wrap gap-3">
              <Link to="/iep-plans/create">
                <Button>Create IEP plan</Button>
              </Link>
              <Link to="/activities/new">
                <Button variant="secondary">Create activity</Button>
              </Link>
            </div>
          }
        />

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Assigned students" value={students.length} hint="Learners linked to your role." tone="sage" />
          <StatCard label="Active plans" value={activePlans} hint="Plans currently supporting progress." tone="blush" />
          <StatCard label="Activity library" value={activities.length} hint="Reusable tasks ready to assign." tone="sky" />
          <StatCard label="Meetings" value={meetings.length} hint="Consultations, reviews, and sessions." tone="cream" />
        </div>

        <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
          <Card>
            <SectionHeader
              title="Assigned students"
              subtitle="A quick view of the learners you currently support."
              actions={
                <Link to="/students">
                  <Button variant="secondary">Open students</Button>
                </Link>
              }
            />
            <div className="mt-5 grid gap-4">
              {students.slice(0, 4).map((student) => (
                <StudentMiniCard key={student._id} student={student} />
              ))}
            </div>
          </Card>

          <Card>
            <SectionHeader
              title="Upcoming meetings"
              subtitle="Stay ahead of reviews and consultations."
              actions={
                <Link to="/meetings">
                  <Button variant="secondary">Open meetings</Button>
                </Link>
              }
            />
            <div className="mt-5 grid gap-4">
              {meetings.slice(0, 4).map((meeting) => (
                <MeetingMiniCard key={meeting._id} meeting={meeting} />
              ))}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  const { students, assignments, overview } = state.data;
  const parentMeetings = overview.meetings || [];

  return (
    <div className="space-y-6">
      <PageIntro
        eyebrow="Parent dashboard"
        title="A simple view of your child's support journey"
        subtitle="See linked children, homework, and meetings without needing to understand the system's technical details."
        actions={
          <div className="flex flex-wrap gap-3">
            <Link to="/assignments">
              <Button>View assignments</Button>
            </Link>
            <Link to="/meetings">
              <Button variant="secondary">View meetings</Button>
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <StatCard label="Children" value={students.length} hint="Profiles linked to your account." tone="sage" />
        <StatCard label="Assignments" value={assignments.length} hint="Visible homework and activity updates." tone="blush" />
        <StatCard label="Meetings" value={parentMeetings.length} hint="Upcoming and past school meetings." tone="sky" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <Card>
          <SectionHeader
            title="Your children"
            subtitle="Open linked records and current support details."
            actions={
              <Link to="/students">
                <Button variant="secondary">Open children</Button>
              </Link>
            }
          />
          <div className="mt-5 grid gap-4">
            {students.length === 0 ? (
              <EmptyState
                title="No linked children yet"
                text="Your dashboard will update here once a student profile is linked to your account."
              />
            ) : (
              students.map((student) => <StudentMiniCard key={student._id} student={student} />)
            )}
          </div>
        </Card>

        <Card>
          <SectionHeader
            title="Upcoming meetings"
            subtitle="Recent family-facing meeting schedule."
            actions={
              <Link to="/meetings">
                <Button variant="secondary">Open meetings</Button>
              </Link>
            }
          />
          <div className="mt-5 grid gap-4">
            {parentMeetings.length === 0 ? (
              <EmptyState
                title="No meetings yet"
                text="Meeting information will appear here when the school schedules a session for your child."
              />
            ) : (
              parentMeetings.slice(0, 4).map((meeting) => <MeetingMiniCard key={meeting._id} meeting={meeting} />)
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
