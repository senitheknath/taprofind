export function FallbackBadge({
  show,
  label,
}: {
  show: boolean;
  label: string;
}) {
  if (!show) return null;
  return (
    <span className="ml-1.5 inline-flex items-center rounded-full bg-[var(--cz-warning-bg)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--cz-warning)]">
      {label}
    </span>
  );
}
