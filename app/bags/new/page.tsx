import { FormShell, PageHeader } from "@/components/ui";
import { toDateInput } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import NewBagForm from "./NewBagForm";

export const dynamic = "force-dynamic";

export default async function NewBagPage({ searchParams }: { searchParams: Promise<{ bean?: string }> }) {
  const { bean } = await searchParams;
  const beans = await prisma.bean.findMany({
    orderBy: [{ producer: { name: "asc" } }, { name: "asc" }],
    select: {
      id: true, name: true, roastLevel: true,
      producer: { select: { id: true, name: true } },
      bags: {
        orderBy: { createdAt: "desc" },
        select: { id: true, status: true, roastedOn: true, exhaustedOn: true, weightG: true },
      },
    },
  });

  return (
    <FormShell>
      <PageHeader back={bean ? `/beans/${bean}` : "/"} title="New bag" sub="Producer, then bean, then this bag" />
      <NewBagForm
        initialBeanId={beans.some((b) => b.id === bean) ? bean! : null}
        beans={beans.map((b) => ({
          id: b.id,
          name: b.name,
          roastLevel: b.roastLevel,
          producerId: b.producer.id,
          producerName: b.producer.name,
          // A new bag is usually the same size as the last one.
          lastWeightG: b.bags.find((bag) => bag.weightG != null)?.weightG ?? null,
          openBags: b.bags
            .filter((bag) => bag.status === "IN_HAND" && !bag.exhaustedOn)
            .map((bag) => ({ id: bag.id, roastedOn: toDateInput(bag.roastedOn) || null })),
        }))}
      />
    </FormShell>
  );
}
