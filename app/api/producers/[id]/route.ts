import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { name, quality, beanNotes, variance, website, shipDays } = await req.json();
    const producer = await prisma.producer.update({
      where: { id },
      data: {
        name,
        quality: quality || null,
        shipDays: typeof shipDays === "number" ? shipDays : null,
        beanNotes: beanNotes || null,
        variance: variance || null,
        website: website || null,
      },
    });
    return NextResponse.json(producer);
  } catch (err) {
    console.error("PATCH /api/producers/[id]:", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await prisma.producer.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === "P2003" || code === "P2014") {
      return NextResponse.json({ error: "Cannot delete: producer has beans or brews attached." }, { status: 409 });
    }
    console.error("DELETE /api/producers/[id]:", err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
