const statusClassMap = {
  ADMIN: "bg-primary/12 text-primary ring-primary/20",
  TEACHER: "bg-secondary/14 text-secondary ring-secondary/20",
  PARENT: "bg-accent/35 text-text ring-accent/40",
  ACTIVE: "bg-secondary/14 text-secondary ring-secondary/20",
  PENDING: "bg-accent/35 text-text ring-accent/40",
  NOT_PAID: "bg-background text-muted ring-primary/10",
  PENDING_APPROVAL: "bg-accent/35 text-text ring-accent/40",
  APPROVED: "bg-secondary/14 text-secondary ring-secondary/20",
  PAID_AUTO: "bg-primary/12 text-primary ring-primary/20",
  REJECTED: "bg-primary/10 text-text ring-primary/20",
  UPCOMING: "bg-primary/12 text-primary ring-primary/20",
  COMPLETED: "bg-background text-muted ring-primary/10",
  DRAFT: "bg-background text-muted ring-primary/10",
  CLOSED: "bg-primary/10 text-text ring-primary/20",
};

function StatusBadge({ value }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ring-1 ${
        statusClassMap[value] || "bg-background text-muted ring-primary/10"
      }`}
    >
      {String(value).replaceAll("_", " ")}
    </span>
  );
}

export default StatusBadge;
