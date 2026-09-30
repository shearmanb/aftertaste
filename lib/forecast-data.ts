import { prisma } from "@/lib/prisma";
import { buildForecast, DAY_MS, type Forecast } from "@/lib/forecast";

export async function getForecast(now: Date = new Date()): Promise<Forecast> {
  const [bags, recentBrews] = await Promise.all([
    prisma.beanBag.findMany({
      where: { exhaustedOn: null },
      include: {
        bean: { include: { producer: true } },
        brews: { select: { actualCoffeeG: true, aidenProfile: { select: { coffeeG: true } } } },
      },
    }),
    prisma.brew.findMany({
      where: { brewedAt: { gte: new Date(now.getTime() - 28 * DAY_MS) } },
      select: { brewedAt: true, actualCoffeeG: true, aidenProfile: { select: { coffeeG: true } } },
    }),
  ]);

  return buildForecast(
    bags.map((b) => ({
      id: b.id,
      beanId: b.beanId,
      beanName: b.bean.name,
      producerName: b.bean.producer.name,
      roastLevel: b.bean.roastLevel,
      process: b.bean.process,
      producerQuality: b.bean.producer.quality,
      shipDays: b.bean.producer.shipDays,
      status: b.status,
      roastedOn: b.roastedOn,
      purchasedOn: b.purchasedOn,
      openedOn: b.openedOn,
      orderedOn: b.orderedOn,
      expectedArrival: b.expectedArrival,
      exhaustedOn: b.exhaustedOn,
      createdAt: b.createdAt,
      weightG: b.weightG,
      gramsUsed: b.brews.reduce((s, br) => s + (br.actualCoffeeG ?? br.aidenProfile.coffeeG), 0),
      priority: b.priority,
    })),
    recentBrews.map((b) => ({ brewedAt: b.brewedAt, grams: b.actualCoffeeG ?? b.aidenProfile.coffeeG })),
    now,
  );
}
