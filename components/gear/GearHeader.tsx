"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AddButton, PageHeader } from "@/components/ui";
import { GEAR_TABS } from "@/lib/gear";

export default function GearHeader({ noun, count, onAdd }: { noun: string; count: number; onAdd: () => void }) {
  const path = usePathname();
  return (
    <>
      <PageHeader title="Gear" sub={`${count} saved`} action={<AddButton label={`Add ${noun}`} onClick={onAdd} />} />
      <nav className="flex gap-2 mt-5 mb-5 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
        {GEAR_TABS.map((t) => (
          <Link key={t.href} href={t.href} className={`at-chip ${path === t.href ? "active" : ""}`}>{t.label}</Link>
        ))}
      </nav>
    </>
  );
}
