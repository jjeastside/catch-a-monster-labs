import { describe, expect, it } from "vitest";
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
    it("features the Starfall Outpost boss and Thornewarden’s evolutions for Update 0.61", () => {
        const result = GENERATED_MONSTERS.filter(monster => isNewMonster(monster.id));
        expect(result.map(monster => monster.id).sort()).toEqual(["arborwarden", "emberwarden", "rimewarden", "solarius"]);
        expect(isNewMonster("thornewarden")).toBe(false);
        expect(isNewMonster("seraphion")).toBe(false);

        expect(result.find(monster => monster.id === "solarius")?.sources).toContainEqual({
            type: "Egg", name: "Solarius's Egg", location: "Starfall Outpost", status: "Current",
        });
        for (const id of ["arborwarden", "emberwarden", "rimewarden"]) {
            expect(result.find(monster => monster.id === id)).toMatchObject({
                evolutionSource: "thornewarden", isEvolved: true,
            });
        }
    });
});

it.each([["blazelord", 1.2], ["obliviondrake", 2], ["soulpaladin", 2]])(
    "shows Fire Dash with the correct damage multiplier for %s", (monsterId, multiplier) => {
        const monster = GENERATED_MONSTERS.find(m => m.id === monsterId);
        const fireDash = monster?.skillIds.map(getSkill).find(skill => skill?.name === "Fire Dash");
        expect(fireDash?.damageInstances).toEqual([{ multiplier, hits: 1 }]);
    },
);
