import { cls } from "../lib/utils.js";

export function Card({ className, children }) {
  return <div className={cls("glass rounded-[28px] p-6", className)}>{children}</div>;
}

export function PageIntro({ eyebrow, title, subtitle, actions }) {
  return (
    <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
      <div className="max-w-3xl">
        {eyebrow ? (
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.28em] text-[color:var(--brand)]">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="section-title text-3xl font-bold text-slate-900 md:text-5xl">{title}</h1>
        {subtitle ? <p className="mt-3 text-sm text-slate-600 md:text-base">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
    </div>
  );
}

export function StatCard({ label, value, hint, tone = "brand" }) {
  const toneClass = {
    brand: "from-orange-100 to-amber-50 text-orange-900",
    accent: "from-emerald-100 to-teal-50 text-emerald-900",
    rose: "from-rose-100 to-orange-50 text-rose-900",
    slate: "from-slate-100 to-white text-slate-900",
  }[tone];

  return (
    <Card className={cls("bg-gradient-to-br", toneClass)}>
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">{label}</p>
      <p className="mt-4 text-4xl font-extrabold">{value}</p>
      <p className="mt-2 text-sm text-slate-600">{hint}</p>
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
    primary: "bg-[color:var(--brand)] text-white hover:bg-[color:var(--brand-deep)]",
    secondary: "bg-white/70 text-slate-900 hover:bg-white",
    ghost: "bg-transparent text-slate-700 hover:bg-white/60",
    accent: "bg-[color:var(--accent)] text-white hover:opacity-90",
    danger: "bg-[color:var(--rose)] text-white hover:opacity-90",
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={cls(
        "rounded-2xl px-4 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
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
      {hint ? <span className="mt-2 block text-xs text-slate-500">{hint}</span> : null}
    </label>
  );
}

export function Input(props) {
  return (
    <input
      {...props}
      className={cls(
        "w-full rounded-2xl border border-[color:var(--line)] bg-white/80 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-100",
        props.className
      )}
    />
  );
}

export function Select(props) {
  return (
    <select
      {...props}
      className={cls(
        "w-full rounded-2xl border border-[color:var(--line)] bg-white/80 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-100",
        props.className
      )}
    />
  );
}

export function Textarea(props) {
  return (
    <textarea
      {...props}
      className={cls(
        "w-full rounded-2xl border border-[color:var(--line)] bg-white/80 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-100",
        props.className
      )}
    />
  );
}

export function Badge({ children, tone = "slate" }) {
  const toneClass = {
    slate: "bg-slate-100 text-slate-700",
    green: "bg-emerald-100 text-emerald-700",
    orange: "bg-orange-100 text-orange-700",
    rose: "bg-rose-100 text-rose-700",
    blue: "bg-sky-100 text-sky-700",
  }[tone];

  return <span className={cls("rounded-full px-3 py-1 text-xs font-bold", toneClass)}>{children}</span>;
}

export function EmptyState({ title, text }) {
  return (
    <Card className="border-dashed text-center">
      <p className="section-title text-xl font-bold text-slate-900">{title}</p>
      <p className="mt-2 text-sm text-slate-600">{text}</p>
    </Card>
  );
}

export function Notice({ tone = "info", children }) {
  const toneClass = {
    info: "border-sky-200 bg-sky-50 text-sky-800",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    error: "border-rose-200 bg-rose-50 text-rose-800",
  }[tone];
  return <div className={cls("rounded-2xl border px-4 py-3 text-sm", toneClass)}>{children}</div>;
}

export function LoadingBlock({ text = "Loading..." }) {
  return <Card className="animate-pulse text-center text-sm text-slate-500">{text}</Card>;
}
