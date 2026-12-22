import { NextResponse } from "next/server";
import { saveTasting } from "@/lib/brews";
import { TastingSchema } from "@/lib/schemas";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const parsed = TastingSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Some rating details are missing or invalid." }, { status: 422 });
    await saveTasting(id, parsed.data);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error("POST /api/brews/[id]/taste:", err);
    return NextResponse.json({ error: "Couldn't save the rating." }, { status: 500 });
  }
}
