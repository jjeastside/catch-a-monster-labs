import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SavedBuildsPanel, type SavedBuildSlot } from "../components/saved-builds-panel";
import { getAchievementsByCategory } from "../data/achievements";
import { monsters } from "../data/monsters";
import { createDefaultBuild, type Build } from "../types/build";

const vamp = monsters.find(monster => monster.id === "vampbloom")!;
const saved: SavedBuildSlot = {
    version: 2, name: "Vampbloom Build", favorite: true, savedAt: 1,
    build: {
        ...createDefaultBuild({ monsterId: vamp.id }),
        level: 125, rank: "SS", enhancement: 10, evolutionPercent: 220,
        damageGeneticPotential: 60, healthGeneticPotential: 60,
        mutations: ["huge-x", "shiny-x", "bloodlit-x", "fairy-x"],
        weaponId: "solar-stellar-chronometer", armorId: "stellar-wing-amulet",
        weaponAttributeIds: ["all-damage-1", "dominance"], traitId: "fragility-status",
    },
};
const accountMultipliers = {
    completedAchievementIds: [
        ...getAchievementsByCategory("index-mania").slice(0, 43),
        ...getAchievementsByCategory("path-of-progress"),
        ...getAchievementsByCategory("pet-quest"),
        ...getAchievementsByCategory("strive-for-perfection"),
    ].map(item => item.id),
};

function render(mode: "save" | "load", currentBuild: Build) {
    const noop = () => false;
    return renderToStaticMarkup(createElement(SavedBuildsPanel, {
        mode, currentBuild, currentMonster: monsters.find(m => m.id === currentBuild.monsterId) ?? null,
        monsters, slots: [saved, null], onCloseAction: noop, onSaveSlotAction: noop,
        onLoadSlotAction: noop, onClearSlotAction: noop, onRenameSlotAction: noop,
        onToggleFavoriteAction: noop, onCompareBuildsAction: noop,
    }));
}

describe("Build Library previews", () => {
    it("shows the active account bonuses on both cards without modifying the saved slot", () => {
        const html = render("save", { ...saved.build, accountMultipliers });
        for (const value of ["29.2T", "135.2T", "90%", "3.45×"]) {
            expect(html.split(">" + value + "<")).toHaveLength(3);
        }
        expect(saved.build.accountMultipliers.completedAchievementIds).toEqual([]);
    });

    it("uses the saved monster settings when another monster or account is active", () => {
        const current = createDefaultBuild({ monsterId: "dummee" });
        expect(render("load", { ...current, accountMultipliers })).toContain(">29.2T<");
        expect(render("load", current)).toContain(">12.66T<");
    });
});
