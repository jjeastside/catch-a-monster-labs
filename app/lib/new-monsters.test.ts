import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { gamePatches } from "../data/game-patches";
import { releases } from "../data/changelog-releases";
import { getMonsterExclusiveTraits } from "../data/traits";
import { getBreedingTraits } from "./breed-transfer";
import { getSkill } from "../data/skills";
import { GENERATED_MONSTERS } from "../data/generated/monsters";
import { NEW_MONSTERS_DATABASE_HREF, getDatabaseSourceFilter, isNewMonster } from "../data/new-monsters";

describe("Explore New Monsters URL", () => {
    it.each(["", "/catch-a-monster-labs"])("selects New after direct navigation with base path '%s'", base => {
        const url = new URL(base + NEW_MONSTERS_DATABASE_HREF, "https://example.test");
        expect(getDatabaseSourceFilter(url.search)).toBe("New");
        expect(url.pathname).toBe(base + "/monster-database/");
    });
    it("defaults to All for ordinary database visits and unknown filters", () => {
        expect(getDatabaseSourceFilter("")).toBe("All");
        expect(getDatabaseSourceFilter("?source=Egg")).toBe("All");
        expect(getDatabaseSourceFilter("?source=New")).toBe("New");
    });
    it("features all four Update 0.63 monsters with artwork and valid skills", () => {
        const latest = GENERATED_MONSTERS.filter(monster => isNewMonster(monster.id));
        expect(latest.map(monster => monster.id).sort()).toEqual(["santayeti", "snowboxer", "starbelle", "vampbloom"]);
        for (const monster of latest) {
            expect(monster.rarity).toBe("Secret");
            expect(existsSync("public" + monster.image)).toBe(true);
            expect(monster.skillIds).toHaveLength(2);
            for (const id of monster.skillIds) expect(getSkill(id)).toBeTruthy();
            if (monster.element === "Ice") {
                expect(getBreedingTraits(monster.id).map(trait => trait.id)).toContain("fortify-4");
            }
        }
    });
    it("preserves the three Mythical Ice monsters for Update 0.62", () => {
        const result = GENERATED_MONSTERS.filter(monster => ["clockward", "frostag", "gingolem"].includes(monster.id));
        expect(result.some(monster => isNewMonster(monster.id))).toBe(false);
        expect(result.map(monster => monster.id).sort()).toEqual(["clockward", "frostag", "gingolem"]);
        for (const id of ["solarius", "arborwarden", "emberwarden", "rimewarden", "seraphion"]) {
            expect(isNewMonster(id)).toBe(false);
        }
        for (const monster of result) {
            expect(monster).toMatchObject({ rarity: "Mythical", element: "Ice", image: "/monster-artwork/" + monster.id + ".png" });
            expect(existsSync("public" + monster.image)).toBe(true);
            expect(monster.skillIds.every(id => getSkill(id) !== null)).toBe(true);
            expect(monster.baseDamageELevel1).toBeGreaterThan(0);
            expect(monster.baseHealthELevel1).toBeGreaterThan(0);
            expect(monster.pvpBaseDamageELevel1).toBeGreaterThan(0);
            expect(monster.pvpBaseHealthELevel1).toBeGreaterThan(0);
        }
        for (const id of ["clockward", "frostag"]) {
            expect(result.find(monster => monster.id === id)?.sources).toContainEqual({
                type: "Rift", name: "Starfall Outpost Rift 3", location: "Starfall Outpost", status: "Current",
            });
        }
        expect(result.find(monster => monster.id === "gingolem")?.sources).toContainEqual({
            type: "Event", name: "Special Spawn", location: "Skyheart Isle", status: "Current",
        });
    });
    it("keeps the previous update's evolutions and sources in the database", () => {
        expect(GENERATED_MONSTERS.find(monster => monster.id === "solarius")?.sources).toContainEqual({
            type: "Egg", name: "Solarius's Egg", location: "Starfall Outpost", status: "Current",
        });
        for (const id of ["arborwarden", "emberwarden", "rimewarden"]) {
            expect(GENERATED_MONSTERS.find(monster => monster.id === id)).toMatchObject({
                evolutionSource: "thornewarden", isEvolved: true,
            });
        }
    });
    it("publishes Christmas Event Part 2 and retains the Part 1 codes", () => {
        const latest = gamePatches[0];
        expect(latest).toMatchObject({ version: "Update 0.63", label: "Latest" });
        expect(latest.sections.find(section => section.title === "Redeem Codes")?.changes).toEqual(["xmas1", "xmas2"]);
        const previous = gamePatches.find(patch => patch.version === "Update 0.62");
        expect(previous?.sections.find(section => section.title === "Redeem Codes")?.changes)
            .toEqual(["clockward", "frostag", "gingolem", "xmasgift"]);
        expect(gamePatches.filter(patch => patch.label === "Latest")).toHaveLength(1);
        expect(releases[0]).toMatchObject({ version: "v1.0.51", label: "Latest" });
        expect(releases.some(release => release.version === "v1.0.48")).toBe(true);
        expect(releases.filter(release => release.label === "Latest")).toHaveLength(1);
    });
    it("recognizes Twirly Bird as currently obtainable through Memory Chest 1", () => {
        const bird = GENERATED_MONSTERS.find(monster => monster.id === "twirly-bird");
        expect(bird?.sources).toContainEqual({
            type: "Chest", name: "Memory Chest 1", location: "Abyss Shop", status: "Current",
        });
        expect(bird?.sources).toContainEqual({
            type: "Island Special Spawn", name: "Special Spawn", location: "Coilwork City", status: "Unavailable",
        });
    });
    it.each([["rookshade", "fortify-4"], ["seraphion", "fragility-status"], ["tempestrum", "scorch"]])(
        "allows %s to originate and breed with %s", (id, traitId) => {
            expect(getMonsterExclusiveTraits(id).map(trait => trait.id)).toContain(traitId);
            expect(getBreedingTraits(id).map(trait => trait.id)).toContain(traitId);
            expect(getBreedingTraits("dummee").map(trait => trait.id)).not.toContain(traitId);
        },
    );
});

it.each([["blazelord", 1.2], ["obliviondrake", 2], ["soulpaladin", 2]])(
    "shows Fire Dash with the correct damage multiplier for %s", (monsterId, multiplier) => {
        const monster = GENERATED_MONSTERS.find(m => m.id === monsterId);
        const fireDash = monster?.skillIds.map(getSkill).find(skill => skill?.name === "Fire Dash");
        expect(fireDash?.damageInstances).toEqual([{ multiplier, hits: 1 }]);
    },
);
