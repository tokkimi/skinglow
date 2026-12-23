/**
 * Skin reading engine — ported from the studio's existing scanner. Turns the
 * vision model's raw 0–9 per-module scores into the analysis the UI shows,
 * and maps reliable findings to ingredient families and product categories.
 * Shared by the API route (server) and the result view (client).
 */
export const MODULES = [
  "pores",
  "blackheads",
  "texture",
  "oiliness",
  "dryness",
  "redness",
  "sensitivity",
  "spots",
  "acne",
  "acneScars",
  "wrinkles",
  "darkCircles",
  "radiance",
] as const;
export type ModuleId = (typeof MODULES)[number];
export type Severity = "low" | "medium" | "attention";
export type SkinType = "oily" | "dry" | "combination" | "normal" | "sensitive";
export const SKIN_TYPES: SkinType[] = ["oily", "dry", "combination", "normal", "sensitive"];

export const CAPTURE_ISSUES = ["lighting", "blur", "angle", "makeupOrFilter", "occlusion", "resolution"] as const;
export type CaptureIssue = (typeof CAPTURE_ISSUES)[number];

export type Ingredient = "bha" | "peptides" | "hyaluronic_acid" | "centella" | "vitamin_c" | "niacinamide" | "ceramides";
export type Category = "cleanser" | "toner" | "serum" | "spot" | "eye" | "essence" | "moisturizer" | "sunscreen";

const MODULE_INGREDIENT: Record<ModuleId, Ingredient> = {
  pores: "niacinamide",
  blackheads: "bha",
  wrinkles: "peptides",
  redness: "centella",
  spots: "vitamin_c",
  acne: "bha",
  acneScars: "vitamin_c",
  darkCircles: "peptides",
  texture: "vitamin_c",
  oiliness: "niacinamide",
  dryness: "hyaluronic_acid",
  sensitivity: "ceramides",
  radiance: "vitamin_c",
};

const MODULE_CATEGORY: Record<ModuleId, Category> = {
  pores: "toner",
  blackheads: "toner",
  wrinkles: "serum",
  redness: "serum",
  spots: "serum",
  acne: "spot",
  acneScars: "serum",
  darkCircles: "eye",
  texture: "toner",
  oiliness: "toner",
  dryness: "essence",
  sensitivity: "moisturizer",
  radiance: "serum",
};

/** Below this, a module is "not reliably assessable": no flag, no recommendation. */
export const MIN_CONFIDENCE = 0.4;

export type RawModule = { id: ModuleId; score: number; confidence: number; observable: boolean; note?: string };

export type ModuleFinding = RawModule & { severity: Severity; flagged: boolean; ingredient: Ingredient; category: Category };

export type SkinAnalysis = {
  modules: ModuleFinding[];
  overallScore: number;
  confidence: number;
  skinType?: SkinType;
  summary?: string;
  issues: CaptureIssue[];
  referral?: string;
  recommendations: { category: Category; ingredients: Ingredient[]; because: ModuleId[] }[];
};

export function severityFromScore(score: number): Severity {
  if (score >= 7) return "attention";
  if (score >= 3) return "medium";
  return "low";
}

const clamp01 = (v: number) => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0);

/** Essentials always, plus one product category per reliable finding, in routine order. */
export function routineFromModules(modules: ModuleFinding[]): SkinAnalysis["recommendations"] {
  const flagged = modules.filter((m) => m.flagged);
  const order: Category[] = ["cleanser", ...new Set(flagged.map((m) => m.category)), "moisturizer", "sunscreen"];
  return [...new Set(order)].map((category) => {
    const because = flagged.filter((m) => m.category === category);
    return { category, ingredients: [...new Set(because.map((m) => m.ingredient))], because: because.map((m) => m.id) };
  });
}

/**
 * Consensus of several independent readings of the same photo: the median
 * score per parameter, the lowest confidence, and "observable" only if most
 * readings could see the zone. Damps the run-to-run variation of a vision model.
 */
export function mergeReadings(readings: RawModule[][]): RawModule[] {
  if (readings.length <= 1) return readings[0] ?? [];
  const median = (v: number[]) => {
    const s = [...v].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  };
  return MODULES.map((id) => {
    const all = readings.map((r) => r.find((m) => m.id === id)).filter((m): m is RawModule => Boolean(m));
    const seen = all.filter((m) => m.observable);
    const observable = seen.length * 2 > all.length;
    const use = observable ? seen : all;
    return {
      id,
      score: Math.round(median(use.map((m) => m.score))),
      confidence: Math.min(...use.map((m) => m.confidence)),
      observable,
      note: use.find((m) => Math.round(m.score) === Math.round(median(use.map((x) => x.score))))?.note ?? use[0]?.note,
    };
  });
}

/** How oily each skin type reads, to break ties toward the less oily type. */
const OILINESS_RANK: Record<SkinType, number> = { dry: 0, normal: 1, sensitive: 1, combination: 2, oily: 3 };

/**
 * One skin type for several readings of the same photo: the majority vote
 * (ties go to the less oily type), then checked against the merged
 * oiliness and dryness scores, so a type never contradicts the parameters
 * shown next to it. Shine from light or skincare is the usual reason a
 * vision model calls a normal or dry skin oily; without a real sebum
 * score, "oily" and "combination" are not kept.
 */
export function consensusSkinType(votes: SkinType[], modules: RawModule[]): SkinType | undefined {
  if (!votes.length) return undefined;
  const count = new Map<SkinType, number>();
  for (const v of votes) count.set(v, (count.get(v) ?? 0) + 1);
  let type = [...count.entries()].sort((a, b) => b[1] - a[1] || OILINESS_RANK[a[0]] - OILINESS_RANK[b[0]])[0][0];

  const reliable = (id: ModuleId) => {
    const m = modules.find((x) => x.id === id);
    return m && m.observable && m.confidence >= MIN_CONFIDENCE ? m.score : 0;
  };
  const oil = reliable("oiliness");
  const dry = reliable("dryness");
  if ((type === "oily" || type === "combination") && oil < 4) type = dry >= 4 ? "dry" : "normal";
  else if (type === "oily" && dry >= 4) type = "combination";
  else if (type === "normal" && dry >= 5 && oil <= 2) type = "dry";
  return type;
}

export function buildAnalysis(
  raw: RawModule[],
  extra: { skinType?: SkinType; summary?: string; issues?: CaptureIssue[]; referral?: string },
): SkinAnalysis {
  const modules: ModuleFinding[] = MODULES.map((id) => {
    const r = raw.find((m) => m.id === id);
    const score = Math.max(0, Math.min(9, Math.round(r?.score ?? 0)));
    const confidence = clamp01(r?.confidence ?? 0);
    const observable = r?.observable ?? false;
    const reliable = observable && confidence >= MIN_CONFIDENCE;
    return {
      id,
      score,
      confidence,
      observable,
      note: r?.note,
      severity: severityFromScore(score),
      flagged: reliable && score >= 3,
      ingredient: MODULE_INGREDIENT[id],
      category: MODULE_CATEGORY[id],
    };
  });

  // Overall balance only averages zones that could actually be seen.
  const seen = modules.filter((m) => m.observable);
  const base = seen.length ? seen : modules;
  const overallScore = Math.round(100 - (base.reduce((s, m) => s + m.score, 0) / (base.length * 9)) * 100);
  const confidence = seen.length ? seen.reduce((s, m) => s + m.confidence, 0) / seen.length : 0;

  const recommendations = routineFromModules(modules);

  return {
    modules,
    overallScore,
    confidence,
    skinType: extra.skinType,
    summary: extra.summary,
    issues: extra.issues ?? [],
    referral: extra.referral,
    recommendations,
  };
}
