import { notFound } from "next/navigation";
import { FormShell, PageHeader } from "@/components/ui";
import { getOptionValues } from "@/lib/brews";
import { prisma } from "@/lib/prisma";
import TasteForm from "./TasteForm";

export const dynamic = "force-dynamic";

export default async function TastePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [brew, flavorTags, issues, miscVars] = await Promise.all([
    prisma.brew.findUnique({
      where: { id },
      select: {
        brewIssues: true, miscVars: true, tastingNote: true,
        bean: { select: { name: true, tastingNotes: true, producer: { select: { name: true } } } },
      },
    }),
    getOptionValues("flavorTag"),
    getOptionValues("brewIssue"),
    getOptionValues("miscVar"),
  ]);
  if (!brew) notFound();

  return (
    <FormShell>
      <PageHeader back={`/brew/${id}`} title="Rate this brew" sub={`${brew.bean.producer.name} — ${brew.bean.name}`} />
      <TasteForm
        brewId={id}
        note={brew.tastingNote}
        brewIssues={brew.brewIssues}
        miscVars={brew.miscVars}
        bagNotes={brew.bean.tastingNotes}
        options={{ flavorTags, issues, miscVars }}
      />
    </FormShell>
  );
}
