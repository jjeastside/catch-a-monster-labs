"use client";

import { getEvolutionMultiplier } from "../lib/calculations/evolution";
import { useCombatMode } from "../lib/combat-mode";

/** Keep the PvP EM rule visible next to every Evolution Multiplier control. */
export function EvolutionPvpNotice({ value }: { value: number }) {
    const [combatMode] = useCombatMode();
    if (combatMode !== "pvp") return null;

    const appliedPercent = (getEvolutionMultiplier(value, "pvp") * 100)
        .toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 });

    return (
        <p role="note" className="mt-2 text-[11px] leading-4 text-[#ff91ad]">
            <span aria-hidden="true">⚠ </span>
            <strong className="font-semibold">Evolved PvP estimate</strong>{" "}
            <span className="tabular-nums">{value.toFixed(2)}% EM → {appliedPercent}% of PvP base damage and HP.</span>{" "}
            Owned pets use half the Index estimate.
        </p>
    );
}
