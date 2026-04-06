import { Link } from "react-router-dom";
import BrandLogo from "./BrandLogo.jsx";
import { SYSTEM_NAME, SYSTEM_TAGLINE } from "../lib/appMeta.js";

export default function Footer({ compact = false }) {
  if (compact) {
    return (
      <footer className="mx-auto w-full max-w-7xl rounded-[28px] border border-[color:var(--line-strong)] bg-white/75 px-5 py-4 text-sm text-[color:var(--muted)] shadow-[0_12px_30px_rgba(108,138,228,0.1)]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo compact />
            <p className="font-semibold text-[color:var(--text)]">{SYSTEM_NAME}</p>
          </div>
          <p className="max-w-2xl">{SYSTEM_TAGLINE}</p>
        </div>
      </footer>
    );
  }

  return (
    <footer className="rounded-[34px] border border-[color:var(--line-strong)] bg-white/82 px-6 py-8 shadow-[var(--shadow-soft)] md:px-8">
      <div className="grid gap-8 md:grid-cols-[1.3fr_0.8fr_0.9fr]">
        <div>
          <div className="flex items-center gap-3">
            <BrandLogo />
            <div>
              <p className="section-title text-2xl font-bold text-[color:var(--text)]">{SYSTEM_NAME}</p>
              <p className="text-xs uppercase tracking-[0.22em] text-[color:var(--brand-deep)]">
                Helping Every Child Shine
              </p>
            </div>
          </div>
          <p className="mt-4 max-w-xl text-sm leading-6 text-[color:var(--muted)]">{SYSTEM_TAGLINE}</p>
        </div>

        <div>
          <p className="text-sm font-bold text-[color:var(--text)]">Quick links</p>
          <div className="mt-4 flex flex-col gap-3 text-sm text-[color:var(--muted)]">
            <a href="#home">Home</a>
            <a href="#about">About Us</a>
            <a href="#contact">Contact Us</a>
            <Link to="/login">Login</Link>
          </div>
        </div>

        <div>
          <p className="text-sm font-bold text-[color:var(--text)]">Contact</p>
          <div className="mt-4 space-y-3 text-sm leading-6 text-[color:var(--muted)]">
            <p>BrightPath has been dedicated to special education excellence since 2020. Founded by Mr. Kumara Samaranayake, we support students and families across Sri Lanka.</p>
            <p>&copy; {new Date().getFullYear()} {SYSTEM_NAME}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
