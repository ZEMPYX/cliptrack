import type { ClipStatus, Platform } from "@/db/schema";
import { PLATFORM_LABELS } from "@/lib/platforms";

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-2">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export function StatTile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="card p-4">
      <div className="text-sm text-ink-2">{label}</div>
      <div className="mt-1 text-2xl font-semibold tracking-tight">{value}</div>
      {note && <div className="mt-1 text-xs text-ink-2">{note}</div>}
    </div>
  );
}

const STATUS_STYLE: Record<ClipStatus, { label: string; icon: string; color: string; bg: string }> = {
  approved: { label: "Approved", icon: "✓", color: "var(--good)", bg: "var(--good-bg)" },
  pending: { label: "Pending", icon: "◷", color: "var(--warn)", bg: "var(--warn-bg)" },
  rejected: { label: "Rejected", icon: "✕", color: "var(--bad)", bg: "var(--bad-bg)" },
};

/** Status always shows an icon and a word, never color alone. */
export function StatusBadge({ status }: { status: ClipStatus }) {
  const s = STATUS_STYLE[status];
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap"
      style={{ color: s.color, background: s.bg }}
    >
      <span aria-hidden="true">{s.icon}</span>
      {s.label}
    </span>
  );
}

export function PlatformTag({ platform }: { platform: Platform }) {
  return <span className="text-ink-2 whitespace-nowrap">{PLATFORM_LABELS[platform]}</span>;
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="card px-6 py-10 text-center">
      <p className="font-medium">{title}</p>
      {children && <div className="mt-2 text-sm text-ink-2">{children}</div>}
    </div>
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1 text-xs" style={{ color: "var(--bad)" }} role="alert">
      {message}
    </p>
  );
}

export function Skeleton({ className = "h-24" }: { className?: string }) {
  return <div className={`card animate-pulse ${className}`} />;
}
