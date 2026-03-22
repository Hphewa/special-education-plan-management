function EmptyState({ title, description }) {
  return (
    <div className="rounded-2xl border border-dashed border-primary/20 bg-background p-6 text-center">
      <h3 className="text-lg font-semibold text-text">{title}</h3>
      <p className="mt-2 text-sm text-muted">{description}</p>
    </div>
  );
}

export default EmptyState;
