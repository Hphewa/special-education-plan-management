function SectionHeader({ title, subtitle, action }) {
  return (
    <header className="mb-5 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <div>
        <h1 className="theme-section-title">{title}</h1>
        {subtitle ? <p className="mt-2 max-w-2xl text-sm leading-6 theme-text-muted">{subtitle}</p> : null}
      </div>
      {action ? <div>{action}</div> : null}
    </header>
  );
}

export default SectionHeader;
