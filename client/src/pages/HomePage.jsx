import { Link } from "react-router-dom";
import Footer from "../components/Footer.jsx";
import BrandLogo from "../components/BrandLogo.jsx";
import { useAuth } from "../context/useAuth.jsx";
import { SYSTEM_NAME, SYSTEM_TAGLINE } from "../lib/appMeta.js";
import homePageImage from "../images/homePage.jpg";

const aboutPoints = [
  "Founded in 2020 by Mr. Kumara Samaranayake, BrightPath was built to give children with special educational needs the structured, compassionate support they truly deserve.",
  "Our teachers, administrators, and parents work as one team - collaborating through shared IEP plans, progress updates, and meeting records so every child's journey is fully visible.",
  "BrightPath serves students across a range of needs including Autism Spectrum Disorder, ADHD, Speech and Language Disorders, and Specific Learning Disabilities, with a tailored plan for every individual.",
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
              Helping Every Child Shine
            </p>
          </div>
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-medium text-[color:var(--muted)] md:flex">
          <a href="#home">Home</a>
          <a href="#about">About Us</a>
          <a href="#contact">Contact us</a>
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
          className="relative overflow-hidden rounded-[40px] border border-[color:var(--line-strong)] px-6 py-8 shadow-[0_24px_64px_rgba(108,138,228,0.14)] md:px-10 md:py-12"
        >
          <div
            className="absolute inset-0 bg-cover bg-center opacity-38"
            style={{ backgroundImage: `url(${homePageImage})` }}
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.74),rgba(244,247,255,0.72),rgba(238,242,255,0.8))]"
            aria-hidden="true"
          />

          <div className="relative flex justify-center">
            <div className="max-w-2xl">
              <span className="inline-flex rounded-full bg-[color:var(--accent-deep-soft)] px-4 py-2 text-xs font-bold uppercase tracking-[0.28em] text-[color:var(--brand-deep)]">
                Welcome to BrightPath
              </span>
              <h1 className="section-title mt-6 max-w-2xl text-4xl font-bold leading-tight text-[color:var(--text)] md:text-6xl">
                Supporting every child's journey with structured, compassionate education planning.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-8 text-[color:var(--muted)] md:text-lg">
                Founded in 2020 by Mr. Kumara Samaranayake, BrightPath is a dedicated special education school in Sri
                Lanka. Our platform connects teachers, administrators, and families to manage IEP plans, track student
                progress, and coordinate support — all in one place.
              </p>
            </div>
          </div>
        </section>

        <section
          id="about"
          className="grid gap-5 lg:grid-cols-[0.92fr_1.08fr]"
        >
          <div className="rounded-[34px] border border-[color:var(--line-strong)] bg-white/80 p-6 shadow-[0_18px_42px_rgba(108,138,228,0.1)] backdrop-blur-sm md:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.28em] text-[color:var(--brand-deep)]">About us</p>
            <h2 className="section-title mt-4 text-3xl font-bold text-[color:var(--text)]">
              Founded on the belief that every child deserves a clear path forward.
            </h2>
            <p className="mt-4 text-sm leading-7 text-[color:var(--muted)]">
              Mr. Kumara Samaranayake established BrightPath in 2020 with a simple but powerful mission — to provide
              children with special educational needs a nurturing environment where their individual strengths are
              recognised, their challenges are supported, and their progress is celebrated every step of the way.
            </p>
          </div>

          <div className="grid gap-5">
            {aboutPoints.map((point, index) => (
              <div
                key={point}
                className="rounded-[30px] border border-[color:var(--line-strong)] bg-white/80 p-6 shadow-[0_18px_42px_rgba(108,138,228,0.1)] backdrop-blur-sm"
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
          className="rounded-[34px] border border-[color:var(--line-strong)] bg-white/80 px-6 py-7 shadow-[0_18px_42px_rgba(108,138,228,0.1)] backdrop-blur-sm md:px-8"
        >
          <div className="grid gap-8 lg:grid-cols-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.28em] text-[color:var(--brand-deep)]">Contact us</p>
              <h2 className="section-title mt-4 text-3xl font-bold text-[color:var(--text)]">
                Join the BrightPath community and support your child's growth.
              </h2>
              <p className="mt-3 text-sm leading-7 text-[color:var(--muted)]">
                Whether you are a parent seeking the right support for your child, a teacher dedicated to making a
                difference, or an administrator overseeing a special education programme - BrightPath brings everyone
                together. Contact us today to learn how we can build the right plan for your child.
              </p>
            </div>

            <div className="flex flex-col justify-center gap-4">
              <div className="flex items-start gap-4 rounded-2xl border border-[color:var(--line-strong)] bg-[color:var(--page)] px-5 py-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[color:var(--accent-deep-soft)] text-lg">📍</div>
                <div>
                  <p className="text-sm font-semibold text-[color:var(--text)]">School Address</p>
                  <p className="mt-1 text-sm leading-6 text-[color:var(--muted)]">No. 45, Flower Road, Colombo 07, Sri Lanka</p>
                </div>
              </div>
              <div className="flex items-start gap-4 rounded-2xl border border-[color:var(--line-strong)] bg-[color:var(--page)] px-5 py-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[color:var(--accent-deep-soft)] text-lg">📞</div>
                <div>
                  <p className="text-sm font-semibold text-[color:var(--text)]">Phone</p>
                  <p className="mt-1 text-sm leading-6 text-[color:var(--muted)]">+94 11 234 5678</p>
                </div>
              </div>
              <div className="flex items-start gap-4 rounded-2xl border border-[color:var(--line-strong)] bg-[color:var(--page)] px-5 py-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[color:var(--accent-deep-soft)] text-lg">✉️</div>
                <div>
                  <p className="text-sm font-semibold text-[color:var(--text)]">Email</p>
                  <p className="mt-1 text-sm leading-6 text-[color:var(--muted)]">info@brightpath.lk</p>
                </div>
              </div>
              <div className="flex items-start gap-4 rounded-2xl border border-[color:var(--line-strong)] bg-[color:var(--page)] px-5 py-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[color:var(--accent-deep-soft)] text-lg">🕘</div>
                <div>
                  <p className="text-sm font-semibold text-[color:var(--text)]">School Hours</p>
                  <p className="mt-1 text-sm leading-6 text-[color:var(--muted)]">Monday – Friday &nbsp;|&nbsp; 8.00 AM – 3.30 PM</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <Footer />
      </main>
    </div>
  );
}
