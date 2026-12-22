import { prisma } from "@/lib/prisma";
import type { AidenProfile } from "@/lib/types";
import AidenScreen from "./AidenScreen";

export const dynamic = "force-dynamic";

export default async function Page() {
  const rows = await prisma.aidenProfile.findMany({ orderBy: { name: "asc" } });
  const items = rows.map((r) => ({ ...r, pours: Array.isArray(r.pours) ? r.pours : [] })) as unknown as AidenProfile[];
  return <AidenScreen initial={items} />;
}
