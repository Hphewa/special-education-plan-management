export const SYSTEM_NAME = "BrightPath";
export const SYSTEM_SHORT_NAME = "BP";
export const SYSTEM_TAGLINE =
  "A clear, caring platform for special education planning, collaboration, and progress tracking.";

export const APP_NAV_BY_ROLE = {
  ADMIN: [
    { to: "/dashboard", label: "Dashboard", hint: "School overview" },
    { to: "/users", label: "Users", hint: "Accounts and roles" },
    { to: "/students", label: "Students", hint: "Learner records" },
    { to: "/iep-plans", label: "IEP Plans", hint: "Plan library" },
    { to: "/activities", label: "Activities", hint: "Shared activity library" },
    { to: "/assignments", label: "Assignments", hint: "Assignment audit" },
    { to: "/meetings", label: "Meetings", hint: "Schedules and follow-up" },
    { to: "/profile", label: "Profile", hint: "Account details" },
  ],
  TEACHER: [
    { to: "/dashboard", label: "Dashboard", hint: "Daily overview" },
    { to: "/students", label: "Students", hint: "Assigned learners" },
    { to: "/iep-plans", label: "IEP Plans", hint: "Goals and progress" },
    { to: "/activities", label: "Activities", hint: "Reusable learning tasks" },
    { to: "/assignments", label: "Assignments", hint: "Student work" },
    { to: "/meetings", label: "Meetings", hint: "Reviews and consultations" },
    { to: "/profile", label: "Profile", hint: "Account details" },
  ],
  PARENT: [
    { to: "/dashboard", label: "Dashboard", hint: "Family overview" },
    { to: "/students", label: "Children", hint: "Linked profiles" },
    { to: "/iep-plans", label: "IEP Plans", hint: "Support plans" },
    { to: "/assignments", label: "Assignments", hint: "Homework and updates" },
    { to: "/meetings", label: "Meetings", hint: "Upcoming sessions" },
    { to: "/payments", label: "Payments", hint: "Fees and receipts" },
    { to: "/profile", label: "Profile", hint: "Account details" },
  ],
};

export const HOME_FEATURES = [
  {
    title: "Clear student records",
    description:
      "Keep learner details, support categories, strengths, and parent information in one easy-to-read place.",
  },
  {
    title: "Readable IEP planning",
    description:
      "Create goals, priority areas, and review schedules in a structure that is easier for staff and families to follow.",
  },
  {
    title: "Activities and assignments",
    description:
      "Reuse learning activities, connect them to IEP goals, and track submissions without extra admin work.",
  },
  {
    title: "Meeting coordination",
    description:
      "Schedule reviews, parent consultations, and school meetings with links, reminders, and follow-up notes.",
  },
];

export const ROLE_BENEFITS = [
  {
    role: "Admin",
    title: "See the full support picture",
    description:
      "Monitor users, students, plans, and meetings with a cleaner overview and less visual clutter.",
  },
  {
    role: "Teacher",
    title: "Plan support with confidence",
    description:
      "Move from student records to IEP goals, activities, assignments, and meetings in a consistent workflow.",
  },
  {
    role: "Parent",
    title: "Stay informed without confusion",
    description:
      "View your child's plans, homework, meetings, and payment actions in a friendlier family-facing portal.",
  },
];

export const TESTIMONIAL_POINTS = [
  "A calmer layout for busy school teams and families.",
  "Role-based access that keeps the right information visible.",
  "Designed to support special education workflows without changing backend behavior.",
];

export function getPageDetails(pathname) {
  if (pathname === "/dashboard") {
    return {
      section: "Dashboard",
      title: "Overview",
      description: "See your latest updates, student progress, and next actions.",
    };
  }

  const rules = [
    {
      match: /^\/users$/,
      section: "Users",
      title: "User Management",
      description: "Create and review teacher, parent, and admin accounts.",
    },
    {
      match: /^\/users\/[^/]+$/,
      section: "Users",
      title: "User Details",
      description: "Review one account and manage its admin-supported actions.",
    },
    {
      match: /^\/students$/,
      section: "Students",
      title: "Student Records",
      description: "Manage learner profiles and linked family information.",
    },
    {
      match: /^\/students\/[^/]+$/,
      section: "Students",
      title: "Student Details",
      description: "Review student support details, enrolment, and payment status.",
    },
    {
      match: /^\/iep-plans$/,
      section: "IEP Plans",
      title: "IEP Plan Library",
      description: "Review plans, progress, and goal structure across students.",
    },
    {
      match: /^\/iep-plans\/create$/,
      section: "IEP Plans",
      title: "Create IEP Plan",
      description: "Build a new plan with priority areas, goals, and linked activities.",
    },
    {
      match: /^\/iep-plans\/[^/]+\/edit$/,
      section: "IEP Plans",
      title: "Edit IEP Plan",
      description: "Update plan details while keeping the current backend validation flow.",
    },
    {
      match: /^\/iep-plans\/[^/]+\/progress$/,
      section: "IEP Plans",
      title: "IEP Progress",
      description: "Review progress analytics, trends, and report exports for one plan.",
    },
    {
      match: /^\/iep-plans\/[^/]+$/,
      section: "IEP Plans",
      title: "IEP Plan Details",
      description: "Read the full plan, goals, and assigned activity history.",
    },
    {
      match: /^\/activities$/,
      section: "Activities",
      title: "Activity Library",
      description: "Browse reusable learning tasks and their assignment readiness.",
    },
    {
      match: /^\/activities\/new$/,
      section: "Activities",
      title: "Create Activity",
      description: "Create a reusable activity with requirements, resources, and quiz setup.",
    },
    {
      match: /^\/activities\/[^/]+\/edit$/,
      section: "Activities",
      title: "Edit Activity",
      description: "Adjust content and keep existing resources aligned.",
    },
    {
      match: /^\/activities\/[^/]+$/,
      section: "Activities",
      title: "Activity Details",
      description: "Review activity content, resources, and resource management tools.",
    },
    {
      match: /^\/assignments$/,
      section: "Assignments",
      title: "Assignments",
      description: "Track assigned work, homework completion, and review actions.",
    },
    {
      match: /^\/assignments\/[^/]+$/,
      section: "Assignments",
      title: "Assignment Details",
      description: "Follow the assignment workflow based on activity type and user role.",
    },
    {
      match: /^\/meetings$/,
      section: "Meetings",
      title: "Meeting List",
      description: "Review, filter, and manage school, teacher, and parent meetings.",
    },
    {
      match: /^\/meetings\/new$/,
      section: "Meetings",
      title: "Schedule Meeting",
      description: "Create a new meeting using the current meeting rules for your role.",
    },
    {
      match: /^\/payments$/,
      section: "Payments",
      title: "Payments",
      description: "Handle child payment actions and review current payment status.",
    },
    {
      match: /^\/profile$/,
      section: "Profile",
      title: "My Profile",
      description: "Review your account details and security settings.",
    },
    {
      match: /^\/change-password$/,
      section: "Profile",
      title: "Change Password",
      description: "Update your password using the existing secure backend flow.",
    },
  ];

  return (
    rules.find((rule) => rule.match.test(pathname)) || {
      section: "Workspace",
      title: "BrightPath",
      description: SYSTEM_TAGLINE,
    }
  );
}
