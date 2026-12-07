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
    it("features the Starfall Outpost spawns and Celestian’s evolution for Update 0.60", () => {
        const result = GENERATED_MONSTERS.filter(m => isNewMonster(m.id));
        expect(result.map(m => m.id).sort()).toEqual(["bytebun", "robbit", "seraphion", "stellune", "xenox"]);
        expect(isNewMonster("celestian")).toBe(false);
        expect(isNewMonster("tidewisp")).toBe(false);
        expect(isNewMonster("rookshade")).toBe(false);

        for (const id of ["robbit", "bytebun", "xenox"]) {
            expect(result.find(m => m.id === id)?.sources).toContainEqual({
                type: "Island Spawn", name: "Natural Spawn", location: "Starfall Outpost", status: "Current",
            });
        }
        expect(result.find(m => m.id === "stellune")?.sources).toContainEqual({
            type: "Island Special Spawn", name: "Special Spawn", location: "Starfall Outpost", status: "Current",
        });
        expect(result.find(m => m.id === "seraphion")).toMatchObject({ evolutionSource: "celestian", isEvolved: true });
    });
});

it.each([["blazelord", 1.2], ["obliviondrake", 2], ["soulpaladin", 2]])(
    "shows Fire Dash with the correct damage multiplier for %s", (monsterId, multiplier) => {
        const monster = GENERATED_MONSTERS.find(m => m.id === monsterId);
        const fireDash = monster?.skillIds.map(getSkill).find(skill => skill?.name === "Fire Dash");
        expect(fireDash?.damageInstances).toEqual([{ multiplier, hits: 1 }]);
    },
);
