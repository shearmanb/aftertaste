import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const STATUSES = ["PLANNED", "ORDERED", "IN_HAND"] as const;

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { roastedOn, purchasedOn, openedOn, exhaustedOn, weightG, notes, status, orderedOn, expectedArrival, priority } = body;
    if ("status" in body && !STATUSES.includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    const data: Record<string, unknown> = {};
    if ("roastedOn" in body) data.roastedOn = roastedOn ? new Date(roastedOn) : null;
    if ("purchasedOn" in body) data.purchasedOn = purchasedOn ? new Date(purchasedOn) : null;
    if ("openedOn" in body) data.openedOn = openedOn ? new Date(openedOn) : null;
    if ("exhaustedOn" in body) data.exhaustedOn = exhaustedOn ? new Date(exhaustedOn) : null;
    if ("weightG" in body) data.weightG = typeof weightG === "number" ? weightG : null;
    if ("notes" in body) data.notes = notes || null;
    if ("status" in body) data.status = status;
    if ("orderedOn" in body) data.orderedOn = orderedOn ? new Date(orderedOn) : null;
    if ("expectedArrival" in body) data.expectedArrival = expectedArrival ? new Date(expectedArrival) : null;
    if ("priority" in body) data.priority = typeof priority === "number" ? priority : null;
    const bag = await prisma.beanBag.update({
      where: { id },
      data,
      include: {
        bean: { include: { producer: true } },
        brews: { select: { id: true, actualCoffeeG: true, aidenProfile: { select: { coffeeG: true } } } },
      },
    });
    return NextResponse.json(bag);
  } catch (err) {
    console.error("PATCH /api/bean-bags/[id]:", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await prisma.beanBag.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    console.error("DELETE /api/bean-bags/[id]:", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
