import { Link } from "react-router-dom";
import Footer from "../components/Footer.jsx";
import BrandLogo from "../components/BrandLogo.jsx";
import { useAuth } from "../context/useAuth.jsx";
import { SYSTEM_NAME, SYSTEM_TAGLINE } from "../lib/appMeta.js";

const aboutPoints = [
  "BrightPath helps schools organize special education planning in one clear place.",
  "Teachers, administrators, and parents can stay aligned with better visibility into plans, meetings, and student support.",
  "The platform is designed to make everyday coordination easier, more professional, and less stressful.",
];

const audienceCards = [
  {
    title: "For schools",
    text: "Keep records, planning, and communication organised across your support team.",
  },
  {
    title: "For teachers",
    text: "Manage IEP plans, activities, and meetings with a workflow that is easier to follow.",
  },
  {
    title: "For families",
    text: "Stay informed about your child's support journey with a clearer and more welcoming experience.",
  },
];

function HomeHeader({ isAuthenticated }) {
  return (
    <header className="sticky top-0 z-20 border-b border-[color:var(--line-strong)] bg-[rgba(249,250,251,0.95)] backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-4 md:px-6">
        <Link to="/" className="flex items-center gap-3">
          <BrandLogo />
          <div>
            <p className="section-title text-xl font-bold text-[color:var(--text)]">{SYSTEM_NAME}</p>
            <p className="text-xs uppercase tracking-[0.22em] text-[color:var(--muted)]">
              Special education planning
            </p>
          </div>
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium text-[color:var(--muted)] md:flex">
          <a href="#home">Home</a>
          <a href="#about">About Us</a>
          <a href="#contact">Contact</a>
          <Link to="/login">Login</Link>
        </nav>

        <Link
          to={isAuthenticated ? "/dashboard" : "/login"}
          className="inline-flex rounded-full border border-[color:var(--line-strong)] bg-white px-5 py-3 text-sm font-semibold text-[color:var(--text)] transition hover:border-[color:var(--brand)] hover:text-[color:var(--brand-deep)]"
        >
          {isAuthenticated ? "Open Portal" : "Login"}
        </Link>
      </div>
    </header>
  );
}

export default function HomePage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="min-h-screen bg-[color:var(--page)]">
      <HomeHeader isAuthenticated={isAuthenticated} />

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-6 md:px-6 md:py-8">
        <section
          id="home"
          className="overflow-hidden rounded-[40px] border border-[color:var(--line-strong)] bg-[linear-gradient(135deg,#FFFFFF_0%,#F4F7FF_55%,#EEF2FF_100%)] px-6 py-8 shadow-[0_24px_64px_rgba(108,138,228,0.14)] md:px-10 md:py-12"
        >
          <div className="grid items-center gap-10 lg:grid-cols-[0.92fr_1.08fr]">
            <div>
              <span className="inline-flex rounded-full bg-[color:var(--accent-deep-soft)] px-4 py-2 text-xs font-bold uppercase tracking-[0.28em] text-[color:var(--brand-deep)]">
                Welcome to BrightPath
              </span>
              <h1 className="section-title mt-6 max-w-2xl text-4xl font-bold leading-tight text-[color:var(--text)] md:text-6xl">
                A better way to manage special education plans and school communication.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-8 text-[color:var(--muted)] md:text-lg">
                {SYSTEM_TAGLINE} BrightPath gives schools and families a more professional way to manage planning,
                meetings, and support information in one connected platform.
              </p>

              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  to={isAuthenticated ? "/dashboard" : "/login"}
                  className="inline-flex rounded-full bg-[color:var(--brand)] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(108,138,228,0.28)] transition hover:bg-[color:var(--brand-deep)]"
                >
                  {isAuthenticated ? "Go to Dashboard" : "Sign In"}
                </Link>
                <a
                  href="#about"
                  className="inline-flex rounded-full bg-[color:var(--accent-deep-soft)] px-6 py-3.5 text-sm font-semibold text-[color:var(--brand-deep)] transition hover:bg-[color:var(--accent)]"
                >
                  Learn More
                </a>
              </div>

              <div className="mt-10 grid gap-4 sm:grid-cols-3">
                {audienceCards.map((item) => (
                  <div key={item.title} className="rounded-[24px] border border-[color:var(--line-strong)] bg-white/92 p-4">
                    <p className="section-title text-lg font-bold text-[color:var(--text)]">{item.title}</p>
                    <p className="mt-1 text-sm leading-6 text-[color:var(--muted)]">{item.text}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="overflow-hidden rounded-[36px] border border-white bg-white shadow-[0_26px_60px_rgba(108,138,228,0.16)]">
                <img
                  src="/brightpath-hero-scene.svg"
                  alt="Teacher supporting a child during a classroom activity"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        <section
          id="about"
          className="grid gap-5 lg:grid-cols-[0.92fr_1.08fr]"
        >
          <div className="rounded-[34px] border border-[color:var(--line-strong)] bg-[color:var(--card)] p-6 shadow-[0_18px_42px_rgba(108,138,228,0.1)] md:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-[color:var(--brand-deep)]">About us</p>
            <h2 className="section-title mt-4 text-3xl font-bold text-[color:var(--text)]">
              BrightPath supports schools with clearer, more human-centered planning.
            </h2>
            <p className="mt-4 text-sm leading-7 text-[color:var(--muted)]">
              We know that special education planning involves many people, many updates, and a lot of care. BrightPath
              is built to help schools manage that work with more clarity, structure, and confidence.
            </p>
          </div>

          <div className="grid gap-5">
            {aboutPoints.map((point, index) => (
              <div
                key={point}
                className="rounded-[30px] border border-[color:var(--line-strong)] bg-[color:var(--card)] p-6 shadow-[0_18px_42px_rgba(108,138,228,0.1)]"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[color:var(--accent-deep-soft)] text-base font-bold text-[color:var(--brand-deep)]">
                    0{index + 1}
                  </div>
                  <p className="pt-2 text-sm leading-7 text-[color:var(--muted)]">{point}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section
          id="contact"
          className="rounded-[34px] border border-[color:var(--line-strong)] bg-[color:var(--card)] px-6 py-7 shadow-[0_18px_42px_rgba(108,138,228,0.1)] md:px-8"
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.28em] text-[color:var(--brand-deep)]">Contact us</p>
              <h2 className="section-title mt-4 text-3xl font-bold text-[color:var(--text)]">
                Ready to bring more clarity to your support process?
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-[color:var(--muted)]">
                BrightPath is designed for real schools, real teachers, and real families who need a cleaner way to
                manage special education planning and communication.
              </p>
            </div>

            <Link
              to={isAuthenticated ? "/dashboard" : "/login"}
              className="inline-flex rounded-full bg-[color:var(--brand)] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_14px_30px_rgba(108,138,228,0.28)] transition hover:bg-[color:var(--brand-deep)]"
            >
              {isAuthenticated ? "Open Portal" : "Sign In"}
            </Link>
          </div>
        </section>

        <Footer />
      </main>
    </div>
  );
}
