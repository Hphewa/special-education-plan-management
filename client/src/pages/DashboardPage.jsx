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
import BrandLogo from "../components/BrandLogo.jsx";
import { SYSTEM_NAME } from "../lib/appMeta.js";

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
    <div className="rounded-[24px] bg-white/80 p-4 shadow-[0_10px_24px_rgba(108,138,228,0.06)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-base font-bold text-slate-900">{meeting.title}</p>
          <p className="mt-1 text-sm text-slate-600">{meeting.meetingType}</p>
        </div>
        <Badge tone={meeting.listStatus === "UPCOMING" ? "green" : "slate"}>{meeting.listStatus || "Scheduled"}</Badge>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-sm text-slate-600">{formatDateTime(meeting.startAt)}</p>
        {meeting.listStatus === "UPCOMING" ? <span className="text-xs font-semibold text-[color:var(--muted)]">Next session</span> : null}
      </div>
    </div>
  );
}

function TeacherDashboardNavbar({ user, query, onQueryChange, onClearQuery, logout }) {
  const initials = (user?.fullName || "Teacher")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="sticky top-0 z-20">
      <div className="rounded-[24px] border border-[color:var(--line)] bg-white/88 px-4 py-3 shadow-[0_10px_24px_rgba(108,138,228,0.08)] backdrop-blur-xl md:px-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo compact />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[color:var(--accent-deep)]">
                {SYSTEM_NAME}
              </p>
              <div className="flex flex-wrap items-center gap-2 text-sm text-[color:var(--muted)]">
                <span className="font-semibold text-[color:var(--text)]">Dashboard</span>
                <span className="hidden sm:inline">/</span>
                <span className="truncate">Teacher workspace</span>
              </div>
            </div>
          </div>

          <div className="order-3 lg:order-2 lg:flex-1 lg:px-6">
            <div className="mx-auto flex w-full max-w-lg items-center gap-3 rounded-full border border-[color:var(--line)] bg-[color:var(--surface-strong)] px-4 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
              <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">Search</span>
              <input
                type="search"
                value={query}
                onChange={(event) => onQueryChange(event.target.value)}
                placeholder="Find a student or meeting"
                className="w-full bg-transparent text-sm text-[color:var(--text)] outline-none placeholder:text-[color:var(--muted)]"
              />
              {query ? (
                <button
                  type="button"
                  onClick={onClearQuery}
                  className="text-xs font-semibold text-[color:var(--brand)] transition hover:text-[color:var(--brand-deep)]"
                >
                  Clear
                </button>
              ) : null}
            </div>
          </div>

          <div className="order-2 flex items-center justify-between gap-3 lg:order-3 lg:justify-end">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[color:var(--highlight)] text-sm font-bold text-[color:var(--brand-deep)]">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[color:var(--text)]">{user?.fullName}</p>
                <p className="truncate text-xs text-[color:var(--muted)]">{user?.email}</p>
              </div>
            </div>

            <details className="relative">
              <summary className="list-none cursor-pointer rounded-full border border-[color:var(--line-strong)] bg-white px-4 py-2 text-sm font-semibold text-[color:var(--text)] shadow-[0_8px_20px_rgba(108,138,228,0.08)] transition hover:border-[color:var(--brand)]">
                Profile
              </summary>
              <div className="absolute right-0 top-[calc(100%+0.75rem)] z-30 w-64 rounded-[24px] border border-[color:var(--line-strong)] bg-white p-4 shadow-[0_20px_40px_rgba(108,138,228,0.14)]">
                <p className="text-sm font-semibold text-[color:var(--text)]">{user?.fullName}</p>
                <p className="mt-1 text-xs text-[color:var(--muted)]">{user?.email}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge tone="blue">Teacher</Badge>
                </div>
                <div className="mt-4 grid gap-2">
                  <Link to="/students">
                    <Button variant="secondary" className="w-full justify-center">
                      View students
                    </Button>
                  </Link>
                  <Link to="/meetings">
                    <Button variant="secondary" className="w-full justify-center">
                      View meetings
                    </Button>
                  </Link>
                  <Button className="w-full justify-center" onClick={logout}>
                    Logout
                  </Button>
                </div>
              </div>
            </details>
          </div>
        </div>
      </div>
    </div>
  );
}

function TeacherDashboardHero() {
  return (
    <div className="px-1 py-1">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <h1 className="section-title mt-3 text-3xl font-bold text-[color:var(--text)] md:text-4xl">
            Teacher Dashboard
          </h1>
          <p className="mt-2 text-sm leading-7 text-[color:var(--muted)] md:text-base">
            Track students, IEP plans, activities, and meetings.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link to="/iep-plans/create">
            <Button>Create IEP Plan</Button>
          </Link>
          <Link to="/activities/new">
            <Button variant="secondary">Create Activity</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

function TeacherStatCard({ label, value, description, featured = false }) {
  return (
    <div
      className={[
        "flex h-full flex-col justify-between rounded-[24px] px-4 py-4 shadow-[0_10px_22px_rgba(108,138,228,0.06)]",
        featured
          ? "bg-[linear-gradient(135deg,rgba(108,138,228,0.14),rgba(255,255,255,0.98))]"
          : "bg-white/78",
      ].join(" ")}
    >
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[color:var(--muted)]">{label}</p>
        <p className={featured ? "mt-3 text-4xl font-extrabold text-[color:var(--text)]" : "mt-3 text-3xl font-extrabold text-[color:var(--text)]"}>
          {value}
        </p>
      </div>
      <p className="mt-2 text-sm leading-5 text-[color:var(--muted)]">{description}</p>
    </div>
  );
}

function TeacherActionCard({ to, label, description, variant = "neutral" }) {
  const iconMap = {
    "View Students": "ST",
    "Open IEP Plans": "IE",
    "Open Meetings": "ME",
    "Review Assignments": "AS",
  };
  const toneMap = {
    "View Students": {
      card: "bg-[linear-gradient(160deg,rgba(255,255,255,0.98),rgba(232,238,255,0.92))]",
      glow: "bg-[rgba(184,192,255,0.35)]",
      icon: "bg-[linear-gradient(135deg,#E9EEFF,#DCE5FF)] text-[#5B74D8]",
      badge: "bg-white/88 text-[#6C7590]",
      cta: "text-[#5B74D8]",
    },
    "Open IEP Plans": {
      card: "bg-[linear-gradient(160deg,rgba(255,255,255,0.98),rgba(239,244,255,0.94))]",
      glow: "bg-[rgba(108,138,228,0.18)]",
      icon: "bg-[linear-gradient(135deg,#EEF2FF,#DDE6FF)] text-[#5670D3]",
      badge: "bg-white/88 text-[#6C7590]",
      cta: "text-[#5670D3]",
    },
    "Open Meetings": {
      card: "bg-[linear-gradient(160deg,rgba(255,255,255,0.98),rgba(232,236,255,0.94))]",
      glow: "bg-[rgba(184,192,255,0.26)]",
      icon: "bg-[linear-gradient(135deg,#EEF1FF,#E0E6FF)] text-[#5C73D1]",
      badge: "bg-white/88 text-[#6C7590]",
      cta: "text-[#5C73D1]",
    },
    "Review Assignments": {
      card: "bg-[linear-gradient(155deg,rgba(236,230,255,0.96),rgba(248,246,255,0.98))]",
      glow: "bg-[rgba(184,192,255,0.32)]",
      icon: "bg-[linear-gradient(135deg,#F0ECFF,#E1DAFF)] text-[#7560C8]",
      badge: "bg-white/88 text-[#7D73A6]",
      cta: "text-[#7560C8]",
    },
  };
  const tone = toneMap[label] || toneMap["View Students"];

  return (
    <Link
      to={to}
      className={[
        "group relative flex h-full min-h-[260px] flex-col justify-between overflow-hidden rounded-[30px] border border-white/70 px-6 py-6 shadow-[0_16px_36px_rgba(108,138,228,0.1)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_44px_rgba(108,138,228,0.14)]",
        variant === "accent"
          ? "border-[#FFD9A8]"
          : "border-[color:var(--line)]",
        tone.card,
      ].join(" ")}
    >
      <div className={`absolute -right-10 -top-10 h-28 w-28 rounded-full blur-3xl ${tone.glow}`} />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.16),transparent_42%)]" />

      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <div className={`flex h-14 w-14 items-center justify-center rounded-[20px] text-base font-extrabold tracking-[0.14em] shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] ${tone.icon}`}>
            {iconMap[label] || "GO"}
          </div>
          <span className={`rounded-full px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] shadow-[0_8px_18px_rgba(255,255,255,0.18)] ${tone.badge}`}>
            Quick action
          </span>
        </div>

        <p className="mt-8 text-[1.95rem] font-extrabold leading-[1.08] text-[color:var(--text)]">{label}</p>
        <p className="mt-3 max-w-[26ch] text-[15px] leading-7 text-[color:var(--muted)]">{description}</p>
      </div>

      <div className="relative mt-8 flex items-center justify-between">
        <span className={`text-base font-bold ${tone.cta}`}>Open</span>
        <span className={`flex h-11 w-11 items-center justify-center rounded-full bg-white/88 text-xl font-semibold shadow-[0_10px_24px_rgba(108,138,228,0.1)] transition group-hover:translate-x-1 ${tone.cta}`}>
          →
        </span>
      </div>
    </Link>
  );
}

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [state, setState] = useState({ loading: true, error: "", data: null });
  const [teacherQuery, setTeacherQuery] = useState("");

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
    const upcomingMeetings = meetings.filter((item) => item.listStatus === "UPCOMING");

    return (
      <div className="mx-auto w-full max-w-7xl space-y-7 px-4 py-6 sm:px-6 lg:px-8 xl:px-10">
        <TeacherDashboardNavbar
          user={user}
          query={teacherQuery}
          onQueryChange={setTeacherQuery}
          onClearQuery={() => setTeacherQuery("")}
          logout={logout}
        />

        <TeacherDashboardHero />

        <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
          <TeacherStatCard label="Students" value={students.length} description="Assigned learners" featured />
          <TeacherStatCard label="Active IEPs" value={activePlans} description="Currently active" />
          <TeacherStatCard label="Activities" value={activities.length} description="Ready to assign" />
          <TeacherStatCard label="Upcoming Meetings" value={upcomingMeetings.length} description="Scheduled sessions" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <TeacherActionCard
            to="/students"
            label="View Students"
            description="Browse assigned learner records."
          />
          <TeacherActionCard
            to="/iep-plans"
            label="Open IEP Plans"
            description="Review goals and active support plans."
          />
          <TeacherActionCard
            to="/meetings"
            label="Open Meetings"
            description="Check scheduled reviews and consultations."
          />
          <TeacherActionCard
            to="/assignments"
            label="Review Assignments"
            description="Open student work and follow-up tasks."
            variant="accent"
          />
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
