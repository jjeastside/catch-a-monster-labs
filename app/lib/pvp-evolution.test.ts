import { describe, expect, it } from "vitest";
import { achievements } from "../data/achievements";
import { GENERATED_MONSTERS } from "../data/generated/monsters";
import { getMonsterStatData } from "../data/monster-stats";
import { createDefaultBuild, type Build } from "../types/build";
import { getEvolutionMultiplier } from "./calculations/evolution";
import { calculateStats } from "./calculations/stats";
import { buildForCombatMode } from "./combat-mode-build";
import { getDatabaseStats } from "./database-stats";
import { getMonsterComparisonStats } from "./monster-comparison";

const accountMultipliers = {
    completedAchievementIds: achievements.filter(a =>
        a.category === "path-of-progress" || a.category === "pet-quest" ||
        a.category === "strive-for-perfection" || (a.category === "index-mania" && a.order <= 44),
    ).map(a => a.id),
};

// Pet PvP status cards truncate both stats to tenths of a million.
const observed: { id: string; build: Partial<Build>; damage: number; hp: number }[] = [
    { id: "kitsuwraith", damage: 4.2, hp: 28.7, build: {
        rank: "S", evolutionPercent: 142.79, damageGeneticPotential: 60, healthGeneticPotential: 54,
        mutations: ["shiny", "fairy-x", "bloodlit-x"],
    } },
    { id: "vampbloom", damage: 9.3, hp: 86.9, build: {
        rank: "S", evolutionPercent: 162.98, damageGeneticPotential: 54, healthGeneticPotential: 60,
        mutations: ["huge", "bloodlit", "fairy", "shiny-x"],
    } },
    { id: "ignisrex", damage: 1.6, hp: 25.6, build: {
        rank: "C", damageGeneticPotential: 6, healthGeneticPotential: 6,
    } },
];

describe("Owned pet PvP estimates", () => {
    it.each(observed)("matches the $id status card without changing the saved build", ({ id, build, damage, hp }) => {
        const saved = { ...createDefaultBuild({ monsterId: id }), ...build, accountMultipliers };
        const selected = saved.evolutionPercent;
        const data = getMonsterStatData(id);
        const before = calculateStats(data, buildForCombatMode(saved, "pve"));
        const stats = calculateStats(data, buildForCombatMode(saved, "pvp"))!;
        expect(Math.floor(stats.damage / 100_000) / 10).toBe(damage);
        expect(Math.floor(stats.health / 100_000) / 10).toBe(hp);
        expect(saved.evolutionPercent).toBe(selected);
        expect(calculateStats(data, buildForCombatMode(saved, "pve"))).toEqual(before);
    });

    it.each([100, 142.79, 162.98, 220])("uses the full precision of %s%% EM", selected => {
        expect(getEvolutionMultiplier(selected, "pvp")).toBeCloseTo(selected / 400, 12);
        expect(getEvolutionMultiplier(selected, "pve")).toBeCloseTo(selected / 100, 12);
    });

    it("keeps base and max builds consistent with comparisons across the roster", () => {
        for (const monster of GENERATED_MONSTERS) {
            const data = getMonsterStatData(monster.id)!;
            const selected = monster.isEvolved ? 160 : 100;
            const factor = monster.isEvolved ? 0.4 : 1;
            const build = { ...createDefaultBuild({ monsterId: monster.id, evolutionPercent: selected }),
                damageGeneticPotential: 0, healthGeneticPotential: 0 };
            const pvp = calculateStats(data, buildForCombatMode(build, "pvp"))!;
            const pve = calculateStats(data, buildForCombatMode(build, "pve"))!;
            expect(pvp.evolutionMultiplier, monster.id).toBe(factor);
            expect(pve.evolutionMultiplier, monster.id).toBe(monster.isEvolved ? 1.6 : 1);
            const comparison = getMonsterComparisonStats(monster, selected, "none", "pvp");
            expect(comparison.damage, monster.id).toBeCloseTo(data.pvpBaseDamageELevel1! * factor, 6);
            expect(comparison.health, monster.id).toBeCloseTo(data.pvpBaseHealthELevel1! * factor, 6);
            if (!monster.isEvolved) continue;
            for (const maxStats of [false, true]) {
                const options = { maxStats, mutationMode: "normal" as const };
                const low = getDatabaseStats(monster, 100, "always", "pvp", options);
                const high = getDatabaseStats(monster, 220, "always", "pvp", options);
                expect(high.damage / low.damage, monster.id).toBeCloseTo(2.2, 8);
                expect(high.health / low.health, monster.id).toBeCloseTo(2.2, 8);
            }
        }
    });
});
