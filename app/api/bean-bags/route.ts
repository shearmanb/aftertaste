import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const STATUSES = ["PLANNED", "ORDERED", "IN_HAND"] as const;

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const beanId = searchParams.get("beanId") ?? undefined;
    const bags = await prisma.beanBag.findMany({
      // Buy-list bags aren't in hand yet, so keep them out of the brew bag picker.
      where: { ...(beanId ? { beanId } : {}), status: { not: "PLANNED" } },
      orderBy: { createdAt: "desc" },
      include: {
        bean: { include: { producer: true } },
        brews: { select: { id: true, actualCoffeeG: true, aidenProfile: { select: { coffeeG: true } } } },
      },
    });
    return NextResponse.json(bags);
  } catch (err) {
    console.error("GET /api/bean-bags:", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { beanId, roastedOn, purchasedOn, openedOn, exhaustedOn, weightG, notes, status, orderedOn, expectedArrival, priority } = await req.json();
    if (status !== undefined && !STATUSES.includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    const bag = await prisma.beanBag.create({
      data: {
        beanId,
        roastedOn: roastedOn ? new Date(roastedOn) : undefined,
        purchasedOn: purchasedOn ? new Date(purchasedOn) : undefined,
        openedOn: openedOn ? new Date(openedOn) : undefined,
        exhaustedOn: exhaustedOn ? new Date(exhaustedOn) : undefined,
        weightG: typeof weightG === "number" ? weightG : undefined,
        notes: notes || undefined,
        status: status ?? undefined,
        orderedOn: orderedOn ? new Date(orderedOn) : undefined,
        expectedArrival: expectedArrival ? new Date(expectedArrival) : undefined,
        priority: typeof priority === "number" ? priority : undefined,
      },
      include: {
        bean: { include: { producer: true } },
        brews: { select: { id: true, actualCoffeeG: true, aidenProfile: { select: { coffeeG: true } } } },
      },
    });
    return NextResponse.json(bag, { status: 201 });
  } catch (err) {
    console.error("POST /api/bean-bags:", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
