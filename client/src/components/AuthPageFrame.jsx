import { Link } from "react-router-dom";
import BrandLogo from "./BrandLogo.jsx";
import Footer from "./Footer.jsx";
import { Button } from "./ui.jsx";
import { SYSTEM_NAME } from "../lib/appMeta.js";

export default function AuthPageFrame({ eyebrow, title, subtitle, children, aside, heroBackgroundImage = null }) {
  return (
    <div className="app-grid min-h-screen px-4 py-5 md:px-6 md:py-6">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] border border-white/60 bg-white/65 px-5 py-4 shadow-[0_12px_30px_rgba(111,110,92,0.08)]">
          <div className="flex items-center gap-3">
            <BrandLogo compact />
            <div>
              <p className="section-title text-xl font-bold text-slate-900">{SYSTEM_NAME}</p>
              <p className="text-sm text-slate-600">Account access and password support.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/">
              <Button variant="secondary">Back to home</Button>
            </Link>
            <Link to="/login">
              <Button variant="ghost">Login</Button>
            </Link>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <section className="relative overflow-hidden rounded-[38px] border border-white/70 bg-white/72 px-7 py-8 shadow-[var(--shadow-soft)] md:px-10 md:py-12">
            {heroBackgroundImage ? (
              <>
                <div
                  className="absolute inset-0 bg-cover bg-center opacity-34"
                  style={{ backgroundImage: `url(${heroBackgroundImage})` }}
                  aria-hidden="true"
                />
                <div
                  className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.84),rgba(244,247,255,0.76),rgba(255,255,255,0.8))]"
                  aria-hidden="true"
                />
              </>
            ) : null}
            <div className="absolute -left-8 top-10 h-40 w-40 rounded-full bg-[color:var(--accent)]/60 blur-3xl" />
            <div className="absolute bottom-0 right-10 h-36 w-36 rounded-full bg-[color:var(--highlight)]/55 blur-3xl" />

            <div className="relative">
              <p className="text-xs font-bold uppercase tracking-[0.3em] text-[color:var(--accent-deep)]">
                {eyebrow}
              </p>
              <h1 className="section-title mt-6 max-w-3xl text-4xl font-bold leading-tight text-slate-900 md:text-5xl">
                {title}
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-8 text-slate-600">{subtitle}</p>

              {aside ? <div className="mt-8 grid gap-4 md:grid-cols-3">{aside}</div> : null}
            </div>
          </section>

          {children}
        </div>

        <Footer />
      </div>
    </div>
  );
}
