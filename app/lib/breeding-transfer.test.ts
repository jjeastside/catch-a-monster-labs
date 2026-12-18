import { describe, expect, it } from "vitest";
import { GENERATED_MONSTERS } from "../data/generated/monsters";
import {
    BREEDING_MODEL, calculateSkillTransfer, displayedTransferRates, effectiveBreedingFactor,
} from "./breeding-transfer";
import { displayedTraitRates, traitTransfer } from "./breed-transfer";

const monster = (id: string) => {
    const entry = GENERATED_MONSTERS.find(candidate => candidate.id === id);
    if (!entry) throw new Error(`Unknown monster: ${id}`);
    return entry;
};

const measured = [
    ["runegolem", "plasmapanther", 3.01, 6.03],
    ["runegolem", "marimp", 2.12, 4.25],
    ["runegolem", "umbra-sentinel", 1.49, 2.99],
    ["runegolem", "lumen-sentinel", 1.49, 2.99],
    ["runegolem", "gravitas", 1.21, 2.43],
    ["corsairopus", "veloros", 25, 50],
    ["corsairopus", "tidewisp", 7.71, 15.42],
    ["runegolem", "dumplorer", 18.63, 37.26],
    ["corsairopus", "seraphion", 4.99, 9.99],
    ["sylvaris", "tidewisp", 2.01, 4.02],
] as const;

describe("December 2026 breeding normalization", () => {
    it.each(measured)("matches observed %s → %s normal and super rates", (sourceId, targetId, normal, superChance) => {
        const source = monster(sourceId);
        const target = monster(targetId);
        const skillResult = calculateSkillTransfer(source, target);
        const traitResult = traitTransfer(source, target, true);
        expect(skillResult).not.toBeNull();
        expect(traitResult).not.toBeNull();
        expect(displayedTransferRates(skillResult!.genesisChance)).toEqual({ normal, super: superChance });
        expect(displayedTraitRates(traitResult!.normal)).toEqual({ normal, super: superChance });
    });

    it.each(["runegolem", "corsairopus", "gravitas", "dumplorer"])("applies the correct factor to %s without changing combat stats", id => {
        const entry = monster(id);
        const raw = Math.sqrt((entry.baseDamageELevel1 / entry.pvpBaseDamageELevel1!) * (entry.baseHealthELevel1 / entry.pvpBaseHealthELevel1!));
        const expectedModifier = id === "runegolem" ? 1 : 4.3968;
        expect(effectiveBreedingFactor(entry)).toBeCloseTo(raw * expectedModifier, 10);
    });

    it("uses one normalized evolution modifier with no species-specific adjustments", () => {
        expect(BREEDING_MODEL.evolutionMultiplier).toBe(2.1984 * 2);
        expect(BREEDING_MODEL).not.toHaveProperty("dumplorerExtraMultiplier");
        expect(BREEDING_MODEL).not.toHaveProperty("gravitasEvolutionMultiplier");
    });

    it("records the measured Corsairopus → Gravitas display-boundary discrepancy without overfitting", () => {
        const result = traitTransfer(monster("corsairopus"), monster("gravitas"), true)!;
        const displayed = displayedTraitRates(result.normal);
        // Observed 14.27% and 28.56% cannot both be produced by truncating one
        // exact probability and twice that probability. Keep the universal fit.
        expect(displayed).toEqual({ normal: 14.27, super: 28.55 });
        expect(Math.abs(result.super - 28.56)).toBeLessThan(0.0002);
    });
});
