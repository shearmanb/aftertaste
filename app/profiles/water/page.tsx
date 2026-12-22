import GearScreen from "@/components/gear/GearScreen";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function Page() {
  return <GearScreen kind="water" initial={await prisma.waterProfile.findMany({ orderBy: { brand: "asc" } })} />;
}
