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

/** What a bag or bean was last brewed with. */
export type Setup = {
  grindProfileId: string;
  grindSetting: number;
  aidenProfileId: string;
  waterProfileId: string | null;
  filterProfileId: string | null;
  actualCoffeeG: number | null;
};
export type LastResult = {
  brewId: string;
  score: number;
  strength: number | null;
  note: string | null;
  grindSetting: number;
  recipe: string;
};
export type BrewHistory = {
  latest: Setup | null;
  byBag: Record<string, Setup>;
  byBean: Record<string, Setup>;
  /** Latest rated brew per bean. */
  rated: Record<string, LastResult>;
  /** Bag ids, most recently brewed first. */
  bagOrder: string[];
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
  history: BrewHistory;
};

/** What the brew form edits. Text inputs stay strings until saved. */
export type BrewFormValues = {
  beanId: string | null;
  beanBagId: string | null;
  bagBrewIndex: string;
  waterProfileId: string | null;
  filterProfileId: string | null;
  /** The saved grind this started from, if any. The setting is what counts. */
  grindProfileId: string | null;
  grindSetting: string;
  aidenProfileId: string | null;
  actualCoffeeG: string;
  roastedOn: string;
  openedOn: string;
  brewedAt: string;
  miscVars: string[];
};
