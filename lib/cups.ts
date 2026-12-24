import { prisma } from "@/lib/prisma";
import { getOptionValues } from "@/lib/brews";
import { rankTags, recentPlaces } from "@/lib/suggest";

export async function getCupFormOptions() {
  const [methods, beans, cups] = await Promise.all([
    getOptionValues("outsideCupMethod"),
    prisma.bean.findMany({
      orderBy: [{ producer: { name: "asc" } }, { name: "asc" }],
      select: { id: true, name: true, producer: { select: { name: true } } },
    }),
    prisma.outsideCup.findMany({ orderBy: { visitedAt: "desc" }, select: { location: true, locationNote: true, method: true } }),
  ]);
  return {
    methods: rankTags(methods, cups.map((c) => c.method), []),
    places: recentPlaces(cups),
    beans: beans.map((b) => ({ id: b.id, label: `${b.producer.name} — ${b.name}` })),
  };
}
