function EmptyState({ title, description }) {
  return (
    <section className="theme-card border-dashed">
      <h3 className="text-lg font-semibold text-theme-text">{title}</h3>
      <p className="mt-3 max-w-2xl text-sm leading-6 theme-text-muted">{description}</p>
    </section>
  );
}

export default EmptyState;
