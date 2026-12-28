import { describe, expect, it } from "vitest";
import { getAchievementsByCategory } from "../data/achievements";
import { GENERATED_MONSTERS } from "../data/generated/monsters";
import { getMonsterStatData } from "../data/monster-stats";
import { getSkill, type SkillId } from "../data/skills";
import { createDefaultBuild, type Build } from "../types/build";
import { calculateSkillAttributeEffects } from "./calculations/attributes";
import { calculateSkillSummary } from "./calculations/skill-summary";
import { calculateStats } from "./calculations/stats";
import { formatStatNumber } from "./format-numbers";

const vamp = GENERATED_MONSTERS.find(monster => monster.id === "vampbloom")!;
const build: Build = {
    ...createDefaultBuild({ monsterId: vamp.id }),
    level: 125, rank: "SS", enhancement: 10, evolutionPercent: 220,
    damageGeneticPotential: 60, healthGeneticPotential: 60,
    mutations: ["huge-x", "shiny-x", "bloodlit-x", "fairy-x"],
    weaponId: "solar-stellar-chronometer",
    weaponAttributeIds: ["all-damage-1", "dominance"],
    armorId: "stellar-wing-amulet",
    traitId: "fragility-status",
    accountMultipliers: {
        completedAchievementIds: [
            ...getAchievementsByCategory("index-mania").slice(0, 43),
            ...getAchievementsByCategory("path-of-progress"),
            ...getAchievementsByCategory("pet-quest"),
            ...getAchievementsByCategory("strive-for-perfection"),
        ].map(achievement => achievement.id),
    },
};

function calculate(selectedSkillId: SkillId, targetStatused = false) {
    const setup = { ...build, selectedSkillId, targetStatused };
    const stats = calculateStats(getMonsterStatData(vamp.id), setup, vamp.passives)!;
    const summary = calculateSkillSummary(vamp, getSkill(selectedSkillId)!, stats, setup, vamp.passives!);
    return { stats, summary };
}

describe("Skill damage attributes", () => {
    it("adds All Damage I and Dominance only above 75% HP, independently of Dual Cast", () => {
        for (const hp of [74, 75, 76, 100]) {
            const effects = calculateSkillAttributeEffects({ ...build, currentHpPercent: hp }, "Dark");
            expect(effects.skillDamageBonus).toBeCloseTo(hp > 75 ? 40 : 10, 10);
            expect(effects.skillDamageMultiplier).toBeCloseTo(hp > 75 ? 1.4 : 1.1, 10);
            expect(effects.cooldownSkipChance).toBe(15);
        }
    });

    it("also handles the fixed All Damage II and Dominance on Radish Lance", () => {
        const gear = { ...build, weaponId: "radish-lance", weaponAttributeIds: [] };
        expect(calculateSkillAttributeEffects(gear, "Common").skillDamageMultiplier).toBeCloseTo(1.45, 10);
    });

    it("keeps elemental damage multiplicative and restricted to the matching element", () => {
        const gear = { ...build, weaponAttributeIds: ["water-damage-3", "all-damage-2"] };
        expect(calculateSkillAttributeEffects(gear, "Water").skillDamageMultiplier).toBeCloseTo(1.357, 10);
        expect(calculateSkillAttributeEffects(gear, "Dark").skillDamageMultiplier).toBeCloseTo(1.15, 10);
    });

    it("applies the gear bonus once to Soul Reap Chain without changing card damage", () => {
        const { stats, summary } = calculate("soul-reap-chain-scareharvest");
        expect(formatStatNumber(stats.damage)).toBe("29.2T");
        expect(formatStatNumber(stats.skillDamage)).toBe("102.21T");
        expect(formatStatNumber(summary.normalDamage!)).toBe("102.21T");
        // The current CSV base gives 352.62T, within 0.01T of the observed 352.63T.
        expect(formatStatNumber(summary.criticalDamage!)).toBe("352.62T");
        expect(summary.normalLifeSteal / summary.normalDamage!).toBeCloseTo(0.25, 10);
        expect(formatStatNumber(summary.dps!)).toBe("72.8T");
    });

    it("applies the same 40% gear bonus across all eleven Crimson Burst hits", () => {
        const { stats, summary } = calculate("crimson-burst");
        expect(summary.normalDamage! / stats.damage).toBeCloseTo(0.2 * 11 * 1.4, 10);
        expect(formatStatNumber(summary.normalDamage! / 11)).toBe("8.177T");
        expect(formatStatNumber(summary.criticalDamage! / 11)).toBe("28.21T");
        expect(formatStatNumber(summary.normalDamage!)).toBe("89.94T");
        expect(formatStatNumber(summary.criticalDamage!)).toBe("310.31T");
    });

    it("keeps Crimson Siphon and Fragility conditional on burn or poison", () => {
        for (const id of vamp.skillIds) {
            const plain = calculate(id).summary;
            const boosted = calculate(id, true).summary;
            expect(boosted.normalDamage! / plain.normalDamage!).toBeCloseTo(1.4 * 1.5, 10);
        }
    });
});
