import { NextResponse } from "next/server";
import { exportBackup } from "@/lib/backup";
import { today } from "@/lib/dates";

export async function GET() {
  try {
    return new NextResponse(JSON.stringify(await exportBackup(), null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="aftertaste-${today()}.json"`,
      },
    });
  } catch (err) {
    console.error("GET /api/export:", err);
    return NextResponse.json({ error: "Export failed." }, { status: 500 });
  }
}
