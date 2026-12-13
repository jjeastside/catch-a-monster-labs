import { existsSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GearEffectCards } from "../components/calculator-results";
import { getAttributesForGear } from "../data/attributes";
import { getEquipment } from "../data/equipments";
import { createDefaultBuild } from "../types/build";
import { calculateSkillAttributeEffects, getActiveAttributeIds, getAttributeSlotCount } from "./calculations/attributes";

const jammerBuild = () => ({ ...createDefaultBuild(), weaponId: "yuletide-jammer" });

describe("Yuletide Jammer and Interference Pulse", () => {
    it("loads the Secret weapon, its two rollable slots, and both images", () => {
        expect(getEquipment("yuletide-jammer")).toMatchObject({
            type: "weapon", rarity: "Secret", percentage: 30,
            attributes: ["interference-pulse", "random", "random"],
        });
        expect(getAttributeSlotCount("Secret", "yuletide-jammer")).toBe(2);
        expect(getAttributesForGear("weapon").map(attribute => attribute.id)).not.toContain("interference-pulse");
        expect(existsSync("public/gear/yuletide-jammer.png")).toBe(true);
        expect(existsSync("public/attributes/interference-pulse.png")).toBe(true);
    });

    it("applies the proc once and preserves the caster's skill damage and cooldown effects", () => {
        const build = { ...jammerBuild(), weaponAttributeIds: ["interference-pulse"] };
        expect(getActiveAttributeIds(build)).toEqual(["interference-pulse"]);
        expect(calculateSkillAttributeEffects(build, "Fire")).toMatchObject({
            enemyCooldownProc: { value: 25, enemyCooldownIncrease: { percent: 20, durationSeconds: 4 } },
            skillDamageMultiplier: 1,
            expectedDamageMultiplier: 1,
            cooldownSkipChance: 0,
        });
        expect(calculateSkillAttributeEffects({ ...build, weaponId: "dragon-remains-staff" }, "Fire").enemyCooldownProc).toBeNull();
    });

    it("renders the trigger, target, chance, duration, and icon in the shared gear effects", () => {
        const html = renderToStaticMarkup(createElement(GearEffectCards, { build: jammerBuild(), maxHealth: 10000 }));
        expect(html).toContain("Interference Pulse");
        expect(html).toContain("On cast, 25% chance to increase engaged monsters’ skill cooldowns by 20% for 4s.");
        expect(html).toContain("/attributes/interference-pulse.png");
    });
});
