// The three simple gear types share one form and one screen, described here.
// Aiden recipes have their own form (components/gear/AidenForm.tsx).

export type GearKind = "water" | "filter" | "grind";

export type GearField = {
  key: string;
  label: string;
  placeholder?: string;
  required?: boolean;
  type?: "text" | "number" | "multiline";
};

const notes: GearField = { key: "notes", label: "Notes", type: "multiline" };

export const GEAR: Record<GearKind, { title: string; noun: string; nameKey: string; fields: GearField[] }> = {
  water: {
    title: "Water", noun: "water", nameKey: "brand",
    fields: [
      { key: "brand", label: "Brand or source", placeholder: "e.g. Third Wave Water", required: true },
      { key: "additives", label: "Additives", placeholder: "e.g. Light roast packet" },
      notes,
    ],
  },
  filter: {
    title: "Filters", noun: "filter", nameKey: "name",
    fields: [{ key: "name", label: "Name", placeholder: "e.g. Sibarist Flat", required: true }, notes],
  },
  grind: {
    title: "Grind", noun: "grind", nameKey: "name",
    fields: [
      { key: "name", label: "Name", placeholder: "e.g. Light roast medium", required: true },
      { key: "setting", label: "Ode Gen 2 setting (1–11)", placeholder: "e.g. 4.5", required: true, type: "number" },
      notes,
    ],
  },
};

export const GEAR_TABS = [
  { href: "/profiles/grind", label: "Grind" },
  { href: "/profiles/aiden", label: "Aiden" },
  { href: "/profiles/water", label: "Water" },
  { href: "/profiles/filter", label: "Filters" },
];
