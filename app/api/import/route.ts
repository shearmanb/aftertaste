import { NextResponse } from "next/server";
import { isBackup, restoreBackup } from "@/lib/backup";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    if (!isBackup(body)) {
      return NextResponse.json({ error: "That isn't a full Aftertaste backup. Files exported before December 22, 2026 can't be restored." }, { status: 400 });
    }
    return NextResponse.json({ added: await restoreBackup(body) });
  } catch (err) {
    console.error("POST /api/import:", err);
    return NextResponse.json({ error: "Restore failed, so nothing was changed." }, { status: 500 });
  }
}
