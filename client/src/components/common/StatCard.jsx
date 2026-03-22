function StatCard({ label, value, hint, accent = "cyan" }) {
  const accentStyles = {
    cyan: "from-primary/20 to-primary/5 text-primary",
    emerald: "from-secondary/20 to-secondary/5 text-secondary",
    amber: "from-accent/35 to-accent/10 text-text",
    rose: "from-primary/12 to-accent/12 text-text",
  };

  return (
    <div className="rounded-3xl border border-primary/10 bg-surface p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-soft">
      <div
        className={`inline-flex rounded-full bg-gradient-to-r px-3 py-1 text-xs font-semibold uppercase tracking-[0.25em] ${
          accentStyles[accent] || accentStyles.cyan
        }`}
      >
        {label}
      </div>
      <p className="mt-4 text-3xl font-semibold text-text">{value}</p>
      {hint ? <p className="mt-2 text-sm text-muted">{hint}</p> : null}
    </div>
  );
}

export default StatCard;
