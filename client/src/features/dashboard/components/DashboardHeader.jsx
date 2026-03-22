function DashboardHeader({ eyebrow, title, description }) {
  return (
    <div className="mb-6">
      <p className="text-sm uppercase tracking-[0.32em] text-primary">{eyebrow}</p>
      <h2 className="mt-3 text-2xl font-semibold text-text">{title}</h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">{description}</p>
    </div>
  );
}

export default DashboardHeader;
