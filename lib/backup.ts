import { prisma } from "@/lib/prisma";

export const BACKUP_VERSION = 2;

// Parents before children, so a restore can insert straight down the list.
// Sign-in attempts are the only table left out.
const TABLES = [
  "producer", "waterProfile", "filterProfile", "grindProfile", "aidenProfile", "dropdownOption",
  "bean", "beanBag", "brew", "tastingNote", "outsideCup",
] as const;

type Table = (typeof TABLES)[number];
type Rows = Record<string, unknown>[];
type Delegate = {
  findMany: () => Promise<Rows>;
  createMany: (args: { data: Rows; skipDuplicates: true }) => Promise<{ count: number }>;
};

export type Backup = { version: number; exportedAt: string; tables: Record<Table, Rows> };

export async function exportBackup(): Promise<Backup> {
  const rows = await Promise.all(TABLES.map((t) => (prisma[t] as unknown as Delegate).findMany()));
  return {
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    tables: Object.fromEntries(TABLES.map((t, i) => [t, rows[i]])) as Backup["tables"],
  };
}

export function isBackup(value: unknown): value is Backup {
  const v = value as Partial<Backup> | null;
  return v?.version === BACKUP_VERSION && !!v.tables && TABLES.every((t) => Array.isArray(v.tables![t]));
}

/** Adds whatever is missing. Never changes or deletes anything already in the app. */
export async function restoreBackup(backup: Backup): Promise<Record<Table, number>> {
  return prisma.$transaction(async (tx) => {
    const added = {} as Record<Table, number>;
    for (const t of TABLES) {
      const { count } = await (tx[t] as unknown as Delegate).createMany({ data: backup.tables[t], skipDuplicates: true });
      added[t] = count;
    }
    return added;
  }, { timeout: 60_000 });
}
