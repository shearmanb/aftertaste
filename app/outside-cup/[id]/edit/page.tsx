import { notFound } from "next/navigation";
import CupForm from "@/components/CupForm";
import { FormShell, PageHeader } from "@/components/ui";
import { getCupFormOptions } from "@/lib/cups";
import { toDateTimeInput } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function EditCupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [options, cup] = await Promise.all([getCupFormOptions(), prisma.outsideCup.findUnique({ where: { id } })]);
  if (!cup) notFound();
  return (
    <FormShell>
      <PageHeader back={`/outside-cup/${id}`} title="Edit cup" />
      <CupForm {...options} cupId={id} initial={{
        location: cup.location, locationNote: cup.locationNote ?? "", method: cup.method, beanId: cup.beanId ?? "",
        overallScore: cup.overallScore, notes: cup.notes ?? "", visitedAt: toDateTimeInput(cup.visitedAt),
      }} />
    </FormShell>
  );
}
