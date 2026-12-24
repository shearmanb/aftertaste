// Slim shapes shared by the brew form and gear screens.

export type WaterProfile = { id: string; brand: string; additives?: string | null; notes?: string | null };
export type FilterProfile = { id: string; name: string; notes?: string | null };
export type GrindProfile = { id: string; name: string; grinder?: string; setting: number; notes?: string | null };
export type Pour = { sequence: number; tempF: number; pauseS?: number };
export type AidenProfile = {
  id: string;
  name: string;
  coffeeG: number;
  waterG: number;
  tempF: number;
  bloomTimeS: number;
  bloomWaterG: number;
  pours: Pour[];
  notes?: string | null;
};
export type Producer = { id: string; name: string };
export type Bean = {
  id: string;
  producer: Producer;
  name: string;
  roastLevel: string;
  region?: string | null;
  process?: string | null;
};
export type BagStatus = "PLANNED" | "ORDERED" | "IN_HAND";
export type Bag = {
  id: string;
  beanId: string;
  status: BagStatus;
  roastedOn: string | null;
  openedOn: string | null;
  exhaustedOn: string | null;
  weightG: number | null;
  nextIndex: number;
};

/** How a bean was brewed before. */
export type Setup = {
  grindProfileId: string;
  aidenProfileId: string;
  waterProfileId: string | null;
  filterProfileId: string | null;
  coffeeG: number;
  score: number | null;
  label: string;
};
export type BeanHistory = {
  last: Setup;
  best: Setup | null;
  /** "Change next time" from the latest rating, and the grind it was written about. */
  change: { text: string; grind: number } | null;
};
/** A bag on Home. No `body` means it has never been brewed, so there's nothing to repeat. */
export type QuickBrew = {
  beanId: string;
  title: string;
  setup: string;
  change: string | null;
  body: Record<string, string | number | null> | null;
};

export type BrewFormOptions = {
  waters: WaterProfile[];
  filters: FilterProfile[];
  beans: Bean[];
  bags: Bag[];
  grinds: GrindProfile[];
  aidens: AidenProfile[];
  producers: Producer[];
  roastLevels: string[];
  processes: string[];
  miscVars: string[];
  histories: Record<string, BeanHistory>;
};

/** What the brew form edits. Text inputs stay strings until saved. */
export type BrewFormValues = {
  beanId: string | null;
  beanBagId: string | null;
  bagBrewIndex: string;
  waterProfileId: string | null;
  filterProfileId: string | null;
  grindProfileId: string | null;
  aidenProfileId: string | null;
  actualCoffeeG: string;
  roastedOn: string;
  openedOn: string;
  brewedAt: string;
  miscVars: string[];
};
