import type { MoveReview } from "./types";

export const fallbackReview: MoveReview = {
  classification: "good",
  summary: "The move is legal. Review the opponent's strongest reply before continuing.",
  whatYouDidWell: "You continued the position without an immediately verified rules error.",
  whatWentWrong: "Deep AI coaching was unavailable for this move.",
  betterPlan: "Scan checks, captures and threats, then improve your least active piece.",
  candidateMoves: [],
  principle: "Calculate the opponent's best response.",
  tags: ["calculation"],
  skillImpact: { calculation: 0 },
};

export function parseJsonText<T>(text: unknown): T | null {
  if (typeof text !== "string") return null;
  try { return JSON.parse(text) as T; }
  catch {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try { return JSON.parse(text.slice(start, end + 1)) as T; } catch { return null; }
    }
    return null;
  }
}

export function cleanReview(value: unknown): MoveReview {
  if (!value || typeof value !== "object") return fallbackReview;
  const v = value as Record<string, unknown>;
  const allowed = new Set(["brilliant","great","best","good","inaccuracy","mistake","blunder"]);
  const classification = allowed.has(String(v.classification)) ? String(v.classification) as MoveReview["classification"] : "good";
  const str = (x: unknown, fallback="") => typeof x === "string" ? x.slice(0, 800) : fallback;
  const arr = (x: unknown) => Array.isArray(x) ? x.filter(y=>typeof y === "string").slice(0, 8).map(y=>String(y).slice(0,80)) : [];
  const impact = (v.skillImpact && typeof v.skillImpact === "object") ? v.skillImpact as Record<string, unknown> : {};
  return {
    classification,
    summary: str(v.summary, fallbackReview.summary),
    whatYouDidWell: str(v.whatYouDidWell),
    whatWentWrong: str(v.whatWentWrong),
    betterPlan: str(v.betterPlan, fallbackReview.betterPlan),
    candidateMoves: arr(v.candidateMoves),
    principle: str(v.principle, fallbackReview.principle),
    tags: arr(v.tags).map(x=>x.toLowerCase().replace(/[^a-z0-9- ]/g,"")),
    skillImpact: Object.fromEntries(Object.entries(impact).filter(([k])=>["opening","tactics","strategy","endgame","calculation","kingSafety"].includes(k)).map(([k,n])=>[k,Math.max(-3,Math.min(3,Number(n)||0))])),
  };
}
