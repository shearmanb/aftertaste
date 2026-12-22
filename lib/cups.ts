import { prisma } from "@/lib/prisma";
import { getOptionValues } from "@/lib/brews";

export async function getCupFormOptions() {
  const [methods, beans] = await Promise.all([
    getOptionValues("outsideCupMethod"),
    prisma.bean.findMany({
      orderBy: [{ producer: { name: "asc" } }, { name: "asc" }],
      select: { id: true, name: true, producer: { select: { name: true } } },
    }),
  ]);
  return { methods, beans: beans.map((b) => ({ id: b.id, label: `${b.producer.name} — ${b.name}` })) };
}
