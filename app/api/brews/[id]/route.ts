import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { updateBrew } from "@/lib/brews";
import { BrewPatchSchema } from "@/lib/schemas";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    const parsed = BrewPatchSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Some brew details are missing or invalid." }, { status: 422 });
    return NextResponse.json(await updateBrew(id, parsed.data));
  } catch (err) {
    console.error("PATCH /api/brews/[id]:", err);
    return NextResponse.json({ error: "Couldn't save the changes." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const { id } = await params;
    await prisma.brew.delete({ where: { id } });
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    console.error("DELETE /api/brews/[id]:", err);
    return NextResponse.json({ error: "Couldn't delete the brew." }, { status: 500 });
  }
}
