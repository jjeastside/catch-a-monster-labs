import type { GeneratedMonster } from "../types/monster";
import type { MonsterComparisonStats, MonsterComparisonMode } from "./monster-comparison";

export function compactNumber(value: number): string {
    return new Intl.NumberFormat("en-US", {
        notation: value >= 100_000 ? "compact" : "standard",
        maximumFractionDigits: value >= 100_000 ? 2 : 1,
    }).format(value);
}

// Rank unrounded values. Break ties by Index and place missing values last.
export function sortDatabaseMonsters(
    roster: readonly GeneratedMonster[],
    stats: ReadonlyMap<string, MonsterComparisonStats>,
    sortBy: MonsterComparisonMode | "index",
) {
    return [...roster].sort((a, b) => {
        const byIndex = a.indexPosition - b.indexPosition;
        if (sortBy === "index") return byIndex;
        const aValue = stats.get(a.id)?.[sortBy] ?? NaN;
        const bValue = stats.get(b.id)?.[sortBy] ?? NaN;
        if (!Number.isFinite(aValue)) return Number.isFinite(bValue) ? 1 : byIndex;
        if (!Number.isFinite(bValue)) return -1;
        return bValue - aValue || byIndex;
    });
}
