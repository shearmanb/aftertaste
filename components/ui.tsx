import Link from "next/link";
import type { ReactNode } from "react";

// Building blocks every screen shares. Styling for the at-* classes is in globals.css.

export function PageHeader({ title, sub, back, action }: {
  title: ReactNode; sub?: ReactNode; back?: string; action?: ReactNode;
}) {
  return (
    <header className={`flex justify-between gap-3 pt-3 pb-1 ${back ? "items-center" : "items-end"}`}>
      {back && (
        <Link href={back} aria-label="Back" className="at-back-btn">
          <Icon d="M15 6l-6 6 6 6" size={16} />
        </Link>
      )}
      <div className="min-w-0 flex-1">
        <h1 className={back ? "text-[21px] font-extrabold leading-[1.15] tracking-[-0.03em] truncate" : "text-[30px] font-extrabold leading-none tracking-[-0.025em]"}>
          {title}
        </h1>
        {sub && <p className={`font-mono-plex text-[11.5px] text-ink-3 ${back ? "mt-1 truncate" : "mt-2"}`}>{sub}</p>}
      </div>
      {action}
    </header>
  );
}

/** Full-screen form page, without the tab bar. */
export function FormShell({ children }: { children: ReactNode }) {
  return <main className="min-h-screen max-w-lg mx-auto px-[22px] pt-1 pb-10">{children}</main>;
}

export function Icon({ d, size = 15, width = 2 }: { d: string; size?: number; width?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

export const ICONS = {
  plus: "M12 5v14M5 12h14",
  edit: "M11 4H4v16h16v-7M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z",
  trash: "M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2",
  external: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3",
};

export function AddButton({ label, href, onClick }: { label: string; href?: string; onClick?: () => void }) {
  const icon = <Icon d={ICONS.plus} size={20} width={2.2} />;
  return href
    ? <Link href={href} aria-label={label} className="at-add-btn shrink-0">{icon}</Link>
    : <button type="button" onClick={onClick} aria-label={label} className="at-add-btn shrink-0">{icon}</button>;
}

export function IconButton({ label, d, onClick }: { label: string; d: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="p-2 text-ink-3 hover:text-ink transition-colors">
      <Icon d={d} />
    </button>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="at-field-label">{label}{hint && <span className="normal-case tracking-normal"> · {hint}</span>}</span>
      {children}
    </label>
  );
}

export function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`at-chip ${on ? "active" : ""}`}>{children}</button>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-[14px] px-4 py-3 text-sm text-danger border border-danger/30 bg-danger/10">{children}</p>
  );
}

export function FormButtons({ onCancel, saving, disabled, saveLabel = "Save" }: {
  onCancel: () => void; saving: boolean; disabled?: boolean; saveLabel?: string;
}) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      <button type="button" onClick={onCancel} className="at-btn-sm">Cancel</button>
      <button type="submit" disabled={saving || disabled} className="at-btn-sm primary">{saving ? "Saving…" : saveLabel}</button>
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="text-center py-14 text-ink-3">
      <p className="font-medium text-ink-2">{title}</p>
      {children && <div className="text-sm mt-2">{children}</div>}
    </div>
  );
}

export function Row({ k, v, accent }: { k: string; v: ReactNode; accent?: boolean }) {
  return (
    <div className="at-row gap-4">
      <span className="k shrink-0">{k}</span>
      <span className={`v text-right ${accent ? "!text-accent-bright" : ""}`}>{v}</span>
    </div>
  );
}
