import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createBrew, SLIM_BEAN } from "@/lib/brews";
import { BrewCreateSchema } from "@/lib/schemas";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const brews = await prisma.brew.findMany({
      take: parseInt(searchParams.get("limit") ?? "20"),
      skip: parseInt(searchParams.get("skip") ?? "0"),
      orderBy: { brewedAt: "desc" },
      include: { bean: SLIM_BEAN, grindProfile: true, aidenProfile: true, tastingNote: true },
    });
    return NextResponse.json(brews);
  } catch (err) {
    console.error("GET /api/brews:", err);
    return NextResponse.json({ error: "Couldn't load brews." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const parsed = BrewCreateSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: "Some brew details are missing or invalid." }, { status: 422 });
    return NextResponse.json(await createBrew(parsed.data), { status: 201 });
  } catch (err) {
    console.error("POST /api/brews:", err);
    return NextResponse.json({ error: "Couldn't save the brew." }, { status: 500 });
  }
}
