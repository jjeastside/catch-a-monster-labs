import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { achievements, getAchievementsByCategory } from "../data/achievements";
import { GENERATED_MONSTERS } from "../data/generated/monsters";
import { getMonsterStatData } from "../data/monster-stats";
import { getPassiveImagePath, mergeUniquePassives } from "../data/passives";
import { getSkill } from "../data/skills";
import { createDefaultBuild, type Build } from "../types/build";
import { createBuildShareCode, decodeSharedBuildCode } from "./build-sharing";
import { getAccountBonuses, getCategoryProgress } from "./calculations/account-multipliers";
import { calculateSkillSummary } from "./calculations/skill-summary";
import { calculateStats } from "./calculations/stats";
import { getDatabaseStats } from "./database-stats";
import { getTeamCombatOptions } from "./team-combat-conditions";

const vamp = GENERATED_MONSTERS.find(monster => monster.id === "vampbloom")!;
const base = createDefaultBuild({ monsterId: vamp.id });
const statData = getMonsterStatData(vamp.id);
const passives = vamp.passives!;

describe("Starfall Outpost", () => {
    const path = getAchievementsByCategory("path-of-progress");
    it("adds the two missing rewards without changing existing selections", () => {
        expect(path.slice(15).map(item => item.id)).toEqual(["pumpkin-mirage", "starfall-outpost"]);
        const completedAchievementIds = path.map(item => item.id);
        for (const count of [0, 15, 16, 17]) {
            const account = { completedAchievementIds: completedAchievementIds.slice(0, count) };
            expect(getCategoryProgress(account, "path-of-progress")).toMatchObject({
                total: 17, completed: count, healthPercent: count * 2, damagePercent: 0,
            });
        }
        const pets = getAchievementsByCategory("pet-quest").map(item => item.id);
        expect(getAccountBonuses({ completedAchievementIds: [...completedAchievementIds, ...pets] })
            .healthMultiplier).toBeCloseTo(1.34 * 1.24);
    });

    it.each(["pve", "pvp"] as const)("applies Starfall once to HP only in %s", combatMode => {
        const build = { ...base, combatMode };
        const before = calculateStats(statData, build)!;
        const accountMultipliers = { completedAchievementIds: ["starfall-outpost", "starfall-outpost"] };
        const after = calculateStats(statData, { ...build, accountMultipliers })!;
        expect(after.health / before.health).toBeCloseTo(1.02);
        expect(after.damage).toBe(before.damage);
    });

    it("keeps old links readable and round-trips every reward and target status", () => {
        expect(decodeSharedBuildCode("C1m0~i00000000000g")?.accountMultipliers?.completedAchievementIds)
            .toEqual(["coilwork-city"]);
        const ids = achievements.map(item => item.id);
        const code = createBuildShareCode({ ...base, targetStatused: true, accountMultipliers: { completedAchievementIds: ids } });
        const decoded = decodeSharedBuildCode(code);
        expect(decoded).toMatchObject({ monsterId: "vampbloom", targetStatused: true });
        expect(decoded?.accountMultipliers?.completedAchievementIds.sort()).toEqual(ids.sort());
    });
});

describe("Crimson Siphon", () => {
    function summary(id: string, changes: Partial<Build>) {
        const build = { ...base, ...changes };
        return calculateSkillSummary(vamp, getSkill(id)!, calculateStats(statData, build, passives)!, build, passives);
    }

    it("keeps the owner's separate crit passive transferable", () => {
        expect(vamp).toMatchObject({ isEvolved: true, evolutionSource: "veloros" });
        expect(GENERATED_MONSTERS.find(m => m.id === "veloros")?.hasEvolution).toBe(true);
        expect(getTeamCombatOptions([base]).hasStatusCondition).toBe(true);
        expect(existsSync("public" + getPassiveImagePath(passives[0]))).toBe(true);
        expect(mergeUniquePassives([], passives).map(p => p.id)).toEqual(["criticalChance"]);
        expect(calculateStats(statData, base, passives)?.critChance).toBe(35);
    });

    it.each(vamp.skillIds)("heals on normal and critical hits and boosts only statused targets for %s", id => {
        const normal = summary(id, {});
        const boosted = summary(id, { targetStatused: true });
        expect(boosted.normalDamage! / normal.normalDamage!).toBeCloseTo(1.4);
        expect(boosted.dps! / normal.dps!).toBeCloseTo(1.4);
        for (const result of [normal, boosted]) {
            expect(result.normalLifeSteal / result.normalDamage!).toBeCloseTo(0.25);
            expect(result.criticalLifeSteal / result.criticalDamage!).toBeCloseTo(0.25);
        }
        expect(summary(id, { weaponId: "dragon-remains-staff" }).lifeStealPercent).toBe(35);
        expect(summary(id, { traitId: "grace" }).lifeStealPercent).toBeCloseTo(32.5);
    });

    it.each([false, true])("honors conditional comparisons with max stats set to %s", maxStats => {
        const options = { maxStats, mutationMode: "normal" as const };
        const always = getDatabaseStats(vamp, 100, "always", "pve", options);
        const conditional = getDatabaseStats(vamp, 100, "conditional", "pve", options);
        expect(conditional.damage / always.damage).toBeCloseTo(1.4);
        expect(conditional.dps / always.dps).toBeCloseTo(1.4);
    });
});
