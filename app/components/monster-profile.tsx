"use client";
import { useCombatMode } from "../lib/combat-mode";
import { EvolutionPvpNotice } from "./evolution-pvp-notice";
import { NewMonsterBadge } from "./new-monster-badge";

import Link from "next/link";
import { EvolutionTree } from "./evolution-tree";
import { useMemo, useState } from "react";

import { GENERATED_MONSTERS } from "../data/generated/monsters";
import { getPassiveImagePath } from "../data/passives";
import { getMonsterExclusiveTraits } from "../data/traits";
import { TraitIcon } from "./trait-icon";
import {
    getPassiveConditionDescription,
    getPassiveDescription,
    getPassiveUiName,
} from "../lib/passive-display";
import { getSkill, getSkillDisplayName, getSkillTotalHits, getSkillTotalMultiplier } from "../data/skills";
import { assetPath } from "../lib/asset-path";
import {
    EVOLUTION_STEP,
    MAX_EVOLUTION_PERCENT,
    MIN_EVOLUTION_PERCENT,
    clampEvolutionPercent,
    getEvolutionBarFill,
} from "../lib/calculations/evolution";
import {
    getMonsterComparisonStats,
    type PassiveCompareMode,
} from "../lib/monster-comparison";
import type { GeneratedMonster } from "../types/monster";
import type { MonsterPassive } from "../types/build";
import {
    databaseSkillEffectDetails,
    getDatabaseSkillDescription,
    getDatabaseSkillEffects,
} from "../lib/skill-display";

function compactNumber(value: number): string {
    return new Intl.NumberFormat("en-US", {
        notation: value >= 100_000 ? "compact" : "standard",
        maximumFractionDigits: value >= 100_000 ? 2 : 1,
    }).format(value);
}

function isObtainable(monster: GeneratedMonster): boolean {
    return monster.sources.some((source) => source.status === "Current");
}

function monsterHash(monster: GeneratedMonster): string {
    return monster.name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "");
}

function getDatabaseSkillIconPath(skillId: string): string {
    const iconAliases: Record<string, string> = {
        "soul-reap-chain-vulnerability": "soul-reap-chain",
        "ghost-impact-vulnerability": "ghost-impact",
        "soul-reap-chain-scareharvest": "soul-reap-chain-poison",
    };

    return `/skill-icons/${iconAliases[skillId] ?? skillId}.png`;
}

type EvolutionFamilyMember = {
    monster: GeneratedMonster;
    depth: number;
};

function getEvolutionChildren(monsterId: string): GeneratedMonster[] {
    return GENERATED_MONSTERS
        .filter((monster) => monster.evolutionSource === monsterId)
        .sort((a, b) => a.indexPosition - b.indexPosition);
}

function getEvolutionRoot(monster: GeneratedMonster): GeneratedMonster {
    let current = monster;
    const visited = new Set<string>();

    while (current.evolutionSource && !visited.has(current.id)) {
        visited.add(current.id);
        const parent = GENERATED_MONSTERS.find(
            (candidate) => candidate.id === current.evolutionSource,
        );

        if (!parent) break;
        current = parent;
    }

    return current;
}

function getEvolutionFamily(monster: GeneratedMonster): EvolutionFamilyMember[] {
    const root = getEvolutionRoot(monster);
    const family: EvolutionFamilyMember[] = [];
    const queue: EvolutionFamilyMember[] = [{ monster: root, depth: 0 }];
    const visited = new Set<string>();

    while (queue.length > 0) {
        const current = queue.shift();
        if (!current || visited.has(current.monster.id)) continue;

        visited.add(current.monster.id);
        family.push(current);

        for (const child of getEvolutionChildren(current.monster.id)) {
            queue.push({ monster: child, depth: current.depth + 1 });
        }
    }

    return family;
}

function PassiveCard({ passive }: { passive: MonsterPassive }) {
    const image = getPassiveImagePath(passive);

    return (
        <div className="rounded-xl border border-[#344050] bg-[#101722] p-4">
            <div className="flex items-center gap-3">
                {image ? (
                    <img
                        src={assetPath(image)}
                        alt=""
                        className="size-12 shrink-0 object-contain"
                    />
                ) : (
                    <div className="grid size-12 shrink-0 place-items-center rounded-lg border border-[#344050] bg-[#0d141e] text-lg">
                        ◆
                    </div>
                )}

                <div className="min-w-0">
                    <h3 className="text-sm font-black text-[#edf1f7]">
                        {getPassiveUiName(passive)}
                    </h3>
                    {getPassiveConditionDescription(passive) ? (
                        <p className="mt-0.5 text-[10px] font-semibold text-[#f0b36d]">
                            {getPassiveConditionDescription(passive)}
                        </p>
                    ) : (
                        <p className="mt-0.5 text-[10px] font-semibold text-[#6bdca2]">
                            Always active
                        </p>
                    )}
                </div>
            </div>

            <p className="mt-3 text-[11px] leading-5 text-[#98a5b7]">
                {getPassiveDescription(passive)}
            </p>
        </div>
    );
}

export function MonsterProfile({ monsterId }: { monsterId: string }) {
    const monster = useMemo(
        () => GENERATED_MONSTERS.find((candidate) => candidate.id === monsterId),
        [monsterId],
    );

    const [combatMode] = useCombatMode();
    const [evolutionPercent, setEvolutionPercent] = useState(MIN_EVOLUTION_PERCENT);
    const [passiveCompareMode, setPassiveCompareMode] =
        useState<PassiveCompareMode>("always");

    if (!monster) {
        return (
            <main className="min-h-[70vh] bg-[#0d131d] px-4 py-12 text-white">
                <div className="mx-auto max-w-3xl rounded-2xl border border-[#344050] bg-[#111925] p-8 text-center">
                    <h1 className="text-2xl font-black">Monster not found</h1>
                    <Link
                        href="/monster-database"
                        className="mt-5 inline-flex rounded-lg bg-[#586af0] px-4 py-2.5 text-xs font-black text-white"
                    >
                        Back to Monster Database
                    </Link>
                </div>
            </main>
        );
    }

    const comparisonStats = getMonsterComparisonStats(
        monster,
        evolutionPercent,
        passiveCompareMode,
        combatMode,
    );
    const evolutionBarFill = getEvolutionBarFill(evolutionPercent);
    const evolutionFamily = getEvolutionFamily(monster);
    const skills = monster.skillIds.map((id) => getSkill(id)).filter(Boolean);
    const exclusiveTraits = getMonsterExclusiveTraits(monster.id);

    async function copyProfileLink() {
        await navigator.clipboard.writeText(window.location.href);
    }

    return (
        <main className="min-h-screen bg-[#0d131d] text-white">
            <div className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <Link
                        href="/monster-database"
                        className="text-xs font-bold text-[#8e9bad] transition hover:text-white"
                    >
                        ← Monster Database
                    </Link>

                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => void copyProfileLink()}
                            className="rounded-lg border border-[#344050] bg-[#141d29] px-3 py-2 text-xs font-bold text-[#c4cedd] transition hover:border-[#7182ff]/70 hover:text-white"
                        >
                            Copy Profile Link
                        </button>
                        <Link
                            href={`/calculator/#${monsterHash(monster)}`}
                            className="rounded-lg bg-[#586af0] px-4 py-2 text-xs font-black text-white transition hover:bg-[#7182ff]"
                        >
                            Open in Calculator
                        </Link>
                    </div>
                </div>

                <section className="overflow-hidden rounded-2xl border border-[#2b3d55] bg-gradient-to-br from-[#152133] to-[#101824] shadow-lg shadow-black/20">
                    <div className="grid lg:grid-cols-[minmax(300px,34%)_minmax(0,1fr)]">
                        <div className="relative min-h-[260px] border-b border-[#2b3d55] bg-[radial-gradient(ellipse_at_center,#253451_0%,#101827_72%)] sm:min-h-[320px] lg:border-b-0 lg:border-r">
                            {monster.image ? (
                                <img
                                    src={assetPath(monster.image)}
                                    alt={monster.name}
                                    className="absolute inset-0 h-full w-full object-contain p-8 drop-shadow-[0_16px_24px_rgba(0,0,0,.5)]"
                                />
                            ) : null}
                        </div>

                        <div className="p-5 sm:p-7">
                            <div className="flex flex-wrap items-start justify-between gap-4">
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                                        <h1 className="break-words text-3xl font-black tracking-tight sm:text-4xl">{monster.name}</h1>
                                        <NewMonsterBadge monsterId={monster.id} />
                                    </div>
                                    <p className="mt-2 text-sm font-medium text-[#aab9ce]">
                                        <span className="font-bold text-[#91d6ff]">{monster.rarity} · {monster.element}</span>
                                        <span aria-hidden="true" className="mx-2 text-[#58708c]">·</span>
                                        Index #{monster.indexPosition}
                                    </p>
                                </div>

                                <span
                                    className={`rounded-full border px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.08em] ${
                                        isObtainable(monster)
                                            ? "border-[#2f7656] bg-[#10251c] text-[#6bdca2]"
                                            : "border-[#7a4550] bg-[#2d1419] text-[#ff8f9c]"
                                    }`}
                                >
                                    {isObtainable(monster) ? "Obtainable" : "Unavailable"}
                                </span>
                            </div>

                            {monster.description ? (
                                <p className="mt-4 max-w-3xl text-sm leading-6 text-[#929fb2]">
                                    {monster.description}
                                </p>
                            ) : null}

                            <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
                                {[
                                    ["Damage", compactNumber(comparisonStats.damage)],
                                    ["Health", compactNumber(comparisonStats.health)],
                                    ["DPS", compactNumber(comparisonStats.dps)],
                                    ["Crit", `${monster.baseCritChance}%`],
                                ].map(([label, value]) => (
                                    <div
                                        key={label}
                                        className="rounded-xl border border-[#2b3d55] bg-[#0d1522]/80 p-3"
                                    >
                                        <p className="text-[9px] font-black uppercase tracking-[0.09em] text-[#91a2b9]">
                                            {label}
                                        </p>
                                        <p className="mt-1 text-lg font-black text-[#edf1f7]">
                                            {value}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-5 grid gap-5 border-t border-[#2b3d55] pt-5">
                                <div>
                                    <p className="text-[10px] font-black uppercase tracking-[0.12em] text-[#9bacbf]">
                                        Passive Comparison
                                    </p>
                                    <div className="mt-2 grid grid-cols-3 gap-1.5">
                                        {([
                                            ["none", "None"],
                                            ["always", "Non-Conditional"],
                                            ["conditional", "Conditional"],
                                        ] as const).map(([value, label]) => (
                                            <button
                                                key={value}
                                                type="button"
                                                aria-pressed={passiveCompareMode === value}
                                                onClick={() => setPassiveCompareMode(value)}
                                                className={`min-h-9 rounded-md border px-2 py-1 text-[9px] font-bold uppercase tracking-[0.03em] transition ${
                                                    passiveCompareMode === value
                                                        ? "border-[#7182ff] bg-[#202846] text-[#c7ccff]"
                                                        : "border-[#344050] bg-[#141c28] text-[#9aa5b8] hover:border-[#5c6a80] hover:text-white"
                                                }`}
                                            >
                                                {label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {monster.isEvolved ? (
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-[0.12em] text-[#9bacbf]">
                                            Evolution Multiplier
                                        </p>
                                        <div className="mt-2 flex items-start gap-3">
                                            <div className="min-w-0 flex-1">
                                                <div className="relative h-9 rounded-lg focus-within:ring-2 focus-within:ring-[#ffc180]">
                                                    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 rounded-full bg-[#303b4d]" />
                                                    <div aria-hidden="true" className="pointer-events-none absolute left-0 top-1/2 h-2 w-1/2 -translate-y-1/2 rounded-full bg-[#b67c50]" />
                                                    <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 h-2 -translate-y-1/2 rounded-r-full bg-[#ffae63]" style={{ width: `${evolutionBarFill - 50}%` }} />
                                                    <div aria-hidden="true" className="pointer-events-none absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#ffe5c9] bg-[#f4a059]" style={{ left: `${evolutionBarFill}%` }} />
                                                    <input
                                                        type="range"
                                                        min={MIN_EVOLUTION_PERCENT}
                                                        max={MAX_EVOLUTION_PERCENT}
                                                        step={EVOLUTION_STEP}
                                                        value={evolutionPercent}
                                                        onChange={(event) => setEvolutionPercent(clampEvolutionPercent(event.currentTarget.valueAsNumber))}
                                                        className="absolute inset-y-0 left-1/2 m-0 h-full w-1/2 cursor-pointer appearance-none opacity-0 [&::-moz-range-thumb]:w-0 [&::-moz-range-thumb]:border-0 [&::-webkit-slider-thumb]:w-0 [&::-webkit-slider-thumb]:appearance-none"
                                                        aria-label="Evolution Multiplier"
                                                        aria-valuetext={`${evolutionPercent.toFixed(2)}%`}
                                                    />
                                                </div>
                                                <div aria-hidden="true" className="relative flex justify-end text-[10px] font-semibold text-[#9bacbf]">
                                                    <span className="absolute left-1/2 -translate-x-1/2">{MIN_EVOLUTION_PERCENT}%</span>
                                                    <span>{MAX_EVOLUTION_PERCENT}%</span>
                                                </div>
                                            </div>

                                            <input
                                                type="number"
                                                min={MIN_EVOLUTION_PERCENT}
                                                max={MAX_EVOLUTION_PERCENT}
                                                step={EVOLUTION_STEP}
                                                value={evolutionPercent}
                                                onChange={(event) =>
                                                    setEvolutionPercent(
                                                        clampEvolutionPercent(Number(event.target.value)),
                                                    )
                                                }
                                                className="h-9 w-24 rounded-md border border-[#344050] bg-[#0d141e] px-2 text-right text-xs font-bold tabular-nums text-[#e7edf7] outline-none focus:border-[#f1a45c]"
                                                aria-label="Evolution Multiplier percent"
                                            />
                                        </div>
                                        <EvolutionPvpNotice value={evolutionPercent} />
                                    </div>
                                ) : (
                                    <div className="flex items-end">
                                        <p className="text-[10px] leading-4 text-[#59677c]">
                                            EM does not apply to standard monsters.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </section>

                <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(340px,0.65fr)]">
                    <div className="grid gap-5">
                        <section className="rounded-2xl border border-[#344050] bg-[#111925] p-5">
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[#7182ff]">
                                        Abilities
                                    </p>
                                    <h2 className="mt-1 text-xl font-black">Skills</h2>
                                </div>
                                <span className="text-[10px] font-semibold text-[#667489]">
                                    {skills.length} skills
                                </span>
                            </div>

                            <div className="mt-4 grid gap-3 lg:grid-cols-2">
                                {skills.map((skill, skillIndex) =>
                                    skill ? (
                                        <article
                                            key={`${monster.id}-${skill.id}-${skillIndex}`}
                                            className="rounded-xl border border-[#293443] bg-[#0d141e] p-4"
                                        >
                                            <div className="flex gap-3">
                                                <img
                                                    src={assetPath(getDatabaseSkillIconPath(skill.id))}
                                                    alt=""
                                                    className="size-14 shrink-0 rounded-lg border border-[#344050] object-cover"
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <h3 className="text-sm font-black text-[#edf1f7]">
                                                            {getSkillDisplayName(skill.name)}
                                                        </h3>
                                                        <span className="rounded border border-[#344050] bg-[#121b27] px-1.5 py-0.5 text-[9px] font-bold text-[#9eabbe]">
                                                            {skill.element}
                                                        </span>
                                                    </div>

                                                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-[#758399]">
                                                        {skill.cooldown !== null ? (
                                                            <span>
                                                                Cooldown{" "}
                                                                <strong className="text-[#cbd4e1]">
                                                                    {skill.cooldown}s
                                                                </strong>
                                                            </span>
                                                        ) : null}
                                                        {skill.damageInstances.length > 0 ? (
                                                            <>
                                                                <span>
                                                                    Damage{" "}
                                                                    <strong className="text-[#cbd4e1]">
                                                                        {(getSkillTotalMultiplier(skill) * 100).toFixed(0)}%
                                                                    </strong>
                                                                </span>
                                                                <span>
                                                                    Hits{" "}
                                                                    <strong className="text-[#cbd4e1]">
                                                                        {getSkillTotalHits(skill)}
                                                                    </strong>
                                                                </span>
                                                            </>
                                                        ) : (
                                                            <span className="font-semibold text-[#6f7c90]">
                                                                Utility skill
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            <p className="mt-3 text-[11px] leading-5 text-[#8c99ac]">
                                                {getDatabaseSkillDescription(skill)}
                                            </p>

                                            {getDatabaseSkillEffects(skill).length > 0 ? (
                                                <div className="mt-3 flex flex-wrap gap-1.5">
                                                    {getDatabaseSkillEffects(skill).map((effect) => (
                                                        <span
                                                            key={effect}
                                                            title={databaseSkillEffectDetails[effect].label}
                                                            className="inline-flex items-center gap-1.5 rounded-md border border-[#344050] bg-[#121b27] px-2 py-1 text-[9px] font-bold text-[#aeb9cb]"
                                                        >
                                                            <img src={assetPath(databaseSkillEffectDetails[effect].icon)} alt="" className="size-4 object-contain" />
                                                            {databaseSkillEffectDetails[effect].label}
                                                        </span>
                                                    ))}
                                                </div>
                                            ) : null}
                                        </article>
                                    ) : null,
                                )}
                            </div>
                        </section>

                        <section className="rounded-2xl border border-[#344050] bg-[#111925] p-5">
                            <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[#7182ff]">
                                Evolution
                            </p>
                            <div className="mt-1 flex items-end justify-between gap-3">
                                <h2 className="text-xl font-black">Evolution Tree</h2>
                                {evolutionFamily.length > 1 ? (
                                    <span className="text-[10px] font-semibold text-[#667489]">
                                        {evolutionFamily.length} forms
                                    </span>
                                ) : null}
                            </div>

                            {evolutionFamily.length > 1 ? (
                                <div className="mt-4 rounded-xl border border-[#293443] bg-[#0d141e] p-4">
                                    <EvolutionTree
                                        rootMonster={getEvolutionRoot(monster)}
                                        selectedMonsterId={monster.id}
                                        linkProfiles
                                    />
                                </div>
                            ) : (
                                <div className="mt-4 rounded-xl border border-dashed border-[#344050] bg-[#0d141e] p-5 text-center text-xs text-[#6f7c90]">
                                    No known evolution family.
                                </div>
                            )}
                        </section>
                    </div>

                    <aside className="grid content-start gap-5">
                        <section className="rounded-2xl border border-[#344050] bg-[#111925] p-5">
                            <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[#7182ff]">
                                Passive
                            </p>
                            <h2 className="mt-1 text-xl font-black">Passive Effects</h2>

                            <div className="mt-4 grid gap-3">
                                {(monster.passives ?? []).length > 0 ? (
                                    (monster.passives ?? []).map((passive) => (
                                        <PassiveCard key={passive.id} passive={passive} />
                                    ))
                                ) : (
                                    <div className="rounded-xl border border-dashed border-[#344050] bg-[#0d141e] p-4 text-center text-xs text-[#6f7c90]">
                                        This monster has no passive.
                                    </div>
                                )}
                            </div>
                        </section>

                        {exclusiveTraits.length > 0 && (
                            <section className="rounded-2xl border border-[#344050] bg-[#111925] p-5">
                                <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[#92bad5]">Exclusive Traits</p>
                                <h2 className="mt-1 text-xl font-black">Natural Traits</h2>
                                <p className="mt-1 text-xs text-[#829bb0]">Traits naturally sourced from this monster, not transferred traits.</p>
                                <div className="mt-4 grid gap-3">
                                    {exclusiveTraits.map((trait) => (
                                        <div key={trait.id} className="flex items-center gap-3 rounded-xl border border-[#304b60] bg-[#0d1c2a] p-3">
                                            <TraitIcon trait={trait} size="selected" />
                                            <div>
                                                <p className="text-sm font-bold text-[#f0f7fc]">{trait.name}</p>
                                                <p className="mt-1 text-xs text-[#a6bbcc]">{trait.effects.map(effect => effect.description).join(" · ")}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        )}

                        <section className="rounded-2xl border border-[#344050] bg-[#111925] p-5">
                            <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[#7182ff]">
                                Obtainment
                            </p>
                            <h2 className="mt-1 text-xl font-black">Sources</h2>

                            <div className="mt-4 grid gap-2">
                                {monster.sources.length > 0 ? (
                                    monster.sources.map((source, index) => (
                                        <div
                                            key={`${monster.id}-${source.type}-${source.name}-${index}`}
                                            className="rounded-xl border border-[#293443] bg-[#0d141e] p-3"
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div>
                                                    <p className="text-xs font-black text-[#e4eaf3]">
                                                        {source.name}
                                                    </p>
                                                    <p className="mt-1 text-[10px] font-semibold text-[#7f8b9e]">
                                                        {source.type}
                                                        {source.location ? ` · ${source.location}` : ""}
                                                    </p>
                                                </div>
                                                <span
                                                    className={`rounded-full border px-2 py-0.5 text-[8px] font-black uppercase tracking-[0.06em] ${
                                                        source.status === "Current"
                                                            ? "border-[#2f7656] bg-[#10251c] text-[#6bdca2]"
                                                            : "border-[#63434a] bg-[#24171b] text-[#c7838e]"
                                                    }`}
                                                >
                                                    {source.status}
                                                </span>
                                            </div>

                                            {source.condition ? (
                                                <p className="mt-2 text-[10px] leading-4 text-[#9ba6b8]">
                                                    {source.condition}
                                                </p>
                                            ) : null}
                                            {source.notes ? (
                                                <p className="mt-2 text-[10px] leading-4 text-[#7d899b]">
                                                    {source.notes}
                                                </p>
                                            ) : null}
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-xs text-[#6f7c90]">
                                        No obtainment data available.
                                    </p>
                                )}
                            </div>
                        </section>

                        <section className="rounded-2xl border border-[#344050] bg-[#111925] p-5">
                            <p className="text-[10px] font-black uppercase tracking-[0.14em] text-[#7182ff]">
                                Reference Preset
                            </p>
                            <p className="mt-3 text-[10px] leading-5 text-[#7f8b9e]">
                                {combatMode === "pvp" ? "PvP" : "PvE"} · E Rank · Level 1 · {monster.isEvolved ? `${evolutionPercent.toFixed(2)}% EM · ` : ""}
                                {passiveCompareMode === "none"
                                    ? "No passives"
                                    : passiveCompareMode === "conditional"
                                      ? "Conditional self passives"
                                      : "Non-conditional self passives"}
                                {" · "}Expected Crit · No gear · No traits · No mutations · No account bonuses.
                            </p>
                        </section>
                    </aside>
                </div>
            </div>
        </main>
    );
}
