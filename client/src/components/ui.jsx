import { cls } from "../lib/utils.js";

export function Card({ className, children, style }) {
  return (
    <div className={cls("soft-card rounded-[30px] p-5 md:p-6", className)} style={style}>
      {children}
    </div>
  );
}

export function SectionHeader({ eyebrow, title, subtitle, actions, className }) {
  return (
    <div
      className={cls(
        "flex flex-col gap-4 md:flex-row md:items-end md:justify-between",
        className
      )}
    >
      <div className="max-w-3xl">
        {eyebrow ? (
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.28em] text-[color:var(--accent-deep)]">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="section-title text-2xl font-bold text-slate-900 md:text-3xl">{title}</h2>
        {subtitle ? <p className="mt-2 text-sm leading-6 text-slate-600">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
    </div>
  );
}

export function PageIntro({ eyebrow, title, subtitle, actions }) {
  return (
    <div className="soft-hero relative overflow-hidden rounded-[34px] px-6 py-7 shadow-[var(--shadow-soft)] md:px-8 md:py-9">
      <div className="absolute -right-8 top-0 h-36 w-36 rounded-full bg-[color:var(--accent)]/60 blur-3xl" />
      <div className="absolute bottom-0 left-10 h-24 w-24 rounded-full bg-[color:var(--highlight)]/70 blur-2xl" />
      <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="max-w-3xl">
          {eyebrow ? (
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.28em] text-[color:var(--accent-deep)]">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="section-title text-3xl font-bold leading-tight text-slate-900 md:text-5xl">
            {title}
          </h1>
          {subtitle ? <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 md:text-base">{subtitle}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
      </div>
    </div>
  );
}

export function StatCard({ label, value, hint, tone = "sage" }) {
  const toneClass = {
    sage: "from-[#DCE8FF] via-[#EEF2FF] to-white",
    blush: "from-[#E6E2FF] via-[#F4F2FF] to-white",
    sky: "from-[#D9E3FF] via-[#F4F7FF] to-white",
    cream: "from-[#FFE8C7] via-[#FFF5E8] to-white",
  }[tone];

  return (
    <Card className={cls("bg-gradient-to-br", toneClass)}>
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">{label}</p>
      <p className="mt-4 text-4xl font-extrabold text-slate-900">{value}</p>
      <p className="mt-2 text-sm leading-6 text-slate-600">{hint}</p>
    </Card>
  );
}

export function Button({
  children,
  type = "button",
  variant = "primary",
  className,
  disabled,
  ...props
}) {
  const variants = {
    primary:
      "border border-transparent bg-[color:var(--brand)] text-slate-900 hover:bg-[color:var(--brand-deep)]",
    secondary:
      "border border-[color:var(--line-strong)] bg-white/85 text-slate-900 hover:bg-white",
    ghost:
      "border border-transparent bg-transparent text-slate-700 hover:bg-white/80 hover:text-slate-900",
    accent:
      "border border-transparent bg-[color:var(--accent)] text-slate-900 hover:bg-[color:var(--accent-deep-soft)]",
    danger:
      "border border-transparent bg-[color:var(--danger-soft)] text-[color:var(--danger-text)] hover:bg-[#e8c3cc]",
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={cls(
        "inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-50",
        "shadow-[0_8px_20px_rgba(102,95,76,0.08)]",
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-800">{label}</span>
      {children}
      {hint ? <span className="mt-2 block text-xs leading-5 text-slate-500">{hint}</span> : null}
    </label>
  );
}

const sharedFieldClass =
  "w-full rounded-[22px] border border-[color:var(--line-strong)] bg-white/88 px-4 py-3 text-sm text-slate-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] outline-none transition focus:border-[color:var(--focus)] focus:ring-4 focus:ring-[color:var(--focus-ring)]";

export function Input(props) {
  return <input {...props} className={cls(sharedFieldClass, props.className)} />;
}

export function Select(props) {
  return <select {...props} className={cls(sharedFieldClass, props.className)} />;
}

export function Textarea(props) {
  return <textarea {...props} className={cls(sharedFieldClass, "resize-y", props.className)} />;
}

export function Badge({ children, tone = "slate", className }) {
  const toneClass = {
    slate: "bg-slate-100 text-slate-700",
    green: "bg-[#E6F4EC] text-[#2E6B4B]",
    orange: "bg-[#FFE9CB] text-[#8D6134]",
    rose: "bg-[#EEE7FF] text-[#6653A8]",
    blue: "bg-[#E4EAFF] text-[#435EA8]",
    custom: "",
  }[tone] || "";

  return (
    <span
      className={cls(
        "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold tracking-[0.02em]",
        toneClass,
        className
      )}
    >
      {children}
    </span>
  );
}

export function EmptyState({ title, text, actions, showIcon = true }) {
  return (
    <Card className="border-dashed border-[color:var(--line-strong)] bg-white/65 text-center">
      <div className="mx-auto max-w-xl">
        {showIcon ? (
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[color:var(--accent)]/70 text-lg font-bold text-slate-800">
            i
          </div>
        ) : null}
        <p className="section-title mt-4 text-xl font-bold text-slate-900">{title}</p>
        <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
        {actions ? <div className="mt-5 flex flex-wrap justify-center gap-3">{actions}</div> : null}
      </div>
    </Card>
  );
}

export function Notice({ tone = "info", children }) {
  const toneClass = {
    info: "border-[#D9E3FF] bg-[#F4F7FF] text-[#435EA8]",
    success: "border-[#D8EBDD] bg-[#EEF8F1] text-[#2E6B4B]",
    error: "border-[#EFCDD4] bg-[#FFF1F4] text-[#8A4258]",
  }[tone];

  return (
    <div className={cls("rounded-[22px] border px-4 py-3 text-sm leading-6 shadow-[0_8px_18px_rgba(102,95,76,0.05)]", toneClass)}>
      {children}
    </div>
  );
}

export function LoadingBlock({ text = "Loading..." }) {
  return (
    <Card className="bg-white/70">
      <div className="flex items-center gap-3 text-sm text-slate-600">
        <span className="inline-flex h-3 w-3 animate-pulse rounded-full bg-[color:var(--highlight-strong)]" />
        <span>{text}</span>
      </div>
    </Card>
  );
}
