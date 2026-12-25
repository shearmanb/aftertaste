import { z } from "zod";

const id = z.string().min(1);
const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const tags = z.array(z.string().max(100)).max(100);
const scale = z.number().min(0).max(5).nullable();
const text = z.string().max(5000).nullable();

// null clears a field; leaving it out of a PATCH keeps the current value.
export const BrewPatchSchema = z.object({
  beanId: id,
  beanBagId: id.nullable(),
  bagBrewIndex: z.number().int().min(1).nullable(),
  waterProfileId: id.nullable(),
  filterProfileId: id.nullable(),
  grindProfileId: id,
  // Sent instead of grindProfileId when no saved grind has this setting yet.
  grindSetting: z.number().min(1).max(11),
  aidenProfileId: id,
  actualCoffeeG: z.number().positive().nullable(),
  roastedOn: dateOnly.nullable(),
  openedOn: dateOnly.nullable(),
  brewedAt: z.string().datetime(),
  miscVars: tags,
}).partial();

export const BrewCreateSchema = BrewPatchSchema.required({
  beanId: true,
  aidenProfileId: true,
}).refine((b) => b.grindProfileId != null || b.grindSetting != null);

export const TastingSchema = z.object({
  overallScore: z.number().min(1).max(10),
  strength: z.number().min(-10).max(10).nullable(),
  wouldBrewAgain: z.boolean().nullable(),
  fruit: scale,
  chocolate: scale,
  sourness: scale,
  clarity: scale,
  body: scale,
  grindAroma: scale,
  confirmedTags: tags,
  missedTags: tags,
  bonusTags: tags,
  initialThoughts: text,
  bestPart: text,
  worstPart: text,
  changesToMake: text,
  // These two live on the brew, but are filled in on the rating screen.
  // Left out by the quick rating on Home, which then leaves them as they are.
  brewIssues: tags.optional(),
  miscVars: tags.optional(),
});

export const OutsideCupSchema = z.object({
  location: z.string().min(1).max(200),
  locationNote: z.string().max(500).optional().nullable(),
  visitedAt: z.string().datetime().optional(),
  method: z.string().min(1).max(100),
  beanId: z.string().optional().nullable(),
  overallScore: z.number().min(0).max(10).optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
});

export const OutsideCupPatchSchema = OutsideCupSchema.partial();

export type BrewPatch = z.infer<typeof BrewPatchSchema>;
export type BrewCreate = z.infer<typeof BrewCreateSchema>;
export type Tasting = z.infer<typeof TastingSchema>;
