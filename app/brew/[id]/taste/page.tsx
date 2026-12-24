import { notFound } from "next/navigation";
import { FormShell, PageHeader } from "@/components/ui";
import { getOptionValues } from "@/lib/brews";
import { prisma } from "@/lib/prisma";
import { rankTags } from "@/lib/suggest";
import QuickNote from "./QuickNote";
import TasteForm from "./TasteForm";

export const dynamic = "force-dynamic";

export default async function TastePage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ quick?: string }>;
}) {
  const [{ id }, { quick }] = await Promise.all([params, searchParams]);
  const [brew, flavorTags, issues, miscVars, pastTags] = await Promise.all([
    prisma.brew.findUnique({
      where: { id },
      select: {
        beanId: true, brewIssues: true, miscVars: true, tastingNote: true,
        grindProfile: { select: { setting: true } }, aidenProfile: { select: { name: true } },
        bean: { select: { name: true, tastingNotes: true, producer: { select: { name: true } } } },
      },
    }),
    getOptionValues("flavorTag"),
    getOptionValues("brewIssue"),
    getOptionValues("miscVar"),
    prisma.tastingNote.findMany({ select: { flavorTags: true, brew: { select: { beanId: true } } } }),
  ]);
  if (!brew) notFound();

  const ranked = rankTags(
    flavorTags,
    pastTags.filter((t) => t.brew.beanId === brew.beanId).flatMap((t) => t.flavorTags),
    pastTags.flatMap((t) => t.flavorTags),
  );

  return (
    <FormShell>
      <PageHeader back={`/brew/${id}`} title="Rate this brew" sub={`${brew.bean.producer.name} — ${brew.bean.name}`} />
      {quick && !brew.tastingNote && <QuickNote brewId={id} setup={`grind ${brew.grindProfile.setting} · ${brew.aidenProfile.name}`} />}
      <TasteForm
        brewId={id}
        note={brew.tastingNote}
        brewIssues={brew.brewIssues}
        miscVars={brew.miscVars}
        bagNotes={brew.bean.tastingNotes}
        options={{ flavorTags: ranked, issues, miscVars }}
      />
    </FormShell>
  );
}
