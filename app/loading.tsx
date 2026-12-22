import AppShell from "@/components/AppShell";

export default function Loading() {
  return (
    <AppShell>
      <div className="at-skeleton h-8 w-32 mt-3" />
      <div className="at-skeleton h-3 w-24 mt-3 mb-7" />
      {[0, 1, 2, 3].map((i) => <div key={i} className="at-card h-[92px] mb-[11px] at-skeleton" />)}
    </AppShell>
  );
}
