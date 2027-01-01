export const MIN_EVOLUTION_PERCENT = 100;
export const MAX_EVOLUTION_PERCENT = 220;
export const EVOLUTION_STEP = 0.01;

export function clampEvolutionPercent(
  value: number,
): number {
  if (!Number.isFinite(value)) {
    return MIN_EVOLUTION_PERCENT;
  }

  const clamped = Math.min(
    MAX_EVOLUTION_PERCENT,
    Math.max(MIN_EVOLUTION_PERCENT, value),
  );

  return Math.round(clamped * 100) / 100;
}

// The stored evolved PvP bases are normalized from Index readings at half EM.
// Owned Kitsuwraith and Vampbloom showed half of those predictions again.
// Apply this estimate only to combat stats, never to the CSV or transfer power.
const PVP_INDEX_EM_FACTOR = 0.5;
const PVP_OWNED_EVOLUTION_FACTOR = 0.5;

export function getEvolutionMultiplier(
  evolutionPercent: number,
  combatMode: "pve" | "pvp" = "pve",
): number {
  const validPercent = clampEvolutionPercent(evolutionPercent);
  const selected = validPercent / 100;
  return combatMode === "pvp"
    ? selected * PVP_INDEX_EM_FACTOR * PVP_OWNED_EVOLUTION_FACTOR
    : selected;
}

export function getEvolutionBarFill(
  evolutionPercent: number,
): number {
  const validPercent =
    clampEvolutionPercent(evolutionPercent);

  const progress =
    (validPercent - MIN_EVOLUTION_PERCENT) /
    (MAX_EVOLUTION_PERCENT - MIN_EVOLUTION_PERCENT);

  // The in-game bar starts half full at EM 100%.
  return 50 + progress * 50;
}
