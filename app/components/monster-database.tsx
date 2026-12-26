"use client";
import { matchesMonsterSkillEffect as monsterHasSkillEffect } from "../lib/skill-effect-filter";

import { useCombatMode } from "../lib/combat-mode";
import { EvolutionPvpNotice } from "./evolution-pvp-notice";
import { NewMonsterBadge } from "./new-monster-badge";
import { PageHeading } from "./page-heading";
import { TOOL_PAGE_CONTAINER } from "./tool-page-layout";
import styles from "./monster-database-theme.module.css";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { NEW_MONSTER_IDS, isNewMonster, getDatabaseSourceFilter } from "../data/new-monsters";
import { EvolutionTree } from "./evolution-tree";

import { GENERATED_MONSTERS } from "../data/generated/monsters";
import { getPassiveImagePath } from "../data/passives";
import { getMonsterExclusiveTraits, TRAITS } from "../data/traits";
import { TraitIcon } from "./trait-icon";
import {
    getPassiveConditionDescription,
    getPassiveDescription,
    getPassiveUiName,
} from "../lib/passive-display";
import { getSkill, getSkillDisplayName, getSkillTotalHits, getSkillTotalMultiplier } from "../data/skills";
import { formatNumber } from "../lib/format-numbers";
import { assetPath } from "../lib/asset-path";
import { type MonsterComparisonStats, type PassiveCompareMode } from "../lib/monster-comparison";
import {
    databaseSkillEffectDetails,
    databaseSkillEffectOptions,
    getDatabaseSkillDescription,
    getDatabaseSkillEffects,
    type DatabaseSkillEffect,
} from "../lib/skill-display";
import {
    EVOLUTION_STEP,
    MAX_EVOLUTION_PERCENT,
    MIN_EVOLUTION_PERCENT,
    clampEvolutionPercent,
    getEvolutionBarFill,
} from "../lib/calculations/evolution";
import { createDefaultBuild, type Passive } from "../types/build";
import { DATABASE_MAX_PRESET, DATABASE_TEAM_PASSIVES, type DatabaseTeamPassive, getDatabaseStats } from "../lib/database-stats";
import { useCompareAccount } from "../lib/use-compare-account";
import { AccountMultipliers } from "./account-multipliers";
import type { GeneratedMonster, Rarity } from "../types/monster";

const rarityClasses: Record<Rarity, string> = {
    Common: "border-[#515b69] bg-[#121a25]",
    Uncommon: "border-[#2f8f4e] bg-[#121a25]",
    Rare: "border-[#3788b9] bg-[#121a25]",
    Epic: "border-[#9f4db0] bg-[#121a25]",
    Legendary: "border-[#c9853c] bg-[#121a25]",
    Mythical: "border-transparent [background:linear-gradient(#121a25,#121a25)_padding-box,linear-gradient(135deg,#db4653,#d98a38,#c9b73e,#4ca868,#3f86ad,#8d4ca5)_border-box] shadow-[0_0_16px_rgba(124,107,255,0.14)]",
    Secret: "border-[#c83d49] bg-[#121a25]",
    Void: "border-[#3f9d93] bg-[#121a25]",
};

// Keep every card anchored to the same dark Cam Lab surface, then add only a
// restrained rarity tint behind the artwork. This avoids the image area feeling
// like a separate brightly-coloured panel from the rest of the card.
const rarityImageStyles: Record<Rarity, CSSProperties> = {
    Common: {
        background: "radial-gradient(circle at 50% 100%, rgba(145,155,170,0.14) 0%, rgba(18,26,37,0) 58%), linear-gradient(180deg,#151e2a 0%,#121a25 100%)",
    },
    Uncommon: {
        background: "radial-gradient(circle at 50% 100%, rgba(40,167,69,0.22) 0%, rgba(40,167,69,0.07) 36%, rgba(18,26,37,0) 68%), linear-gradient(180deg,#151e2a 0%,#121a25 100%)",
    },
    Rare: {
        background: "radial-gradient(circle at 50% 100%, rgba(41,157,221,0.22) 0%, rgba(41,157,221,0.07) 36%, rgba(18,26,37,0) 68%), linear-gradient(180deg,#151e2a 0%,#121a25 100%)",
    },
    Epic: {
        background: "radial-gradient(circle at 50% 100%, rgba(189,69,216,0.23) 0%, rgba(189,69,216,0.07) 38%, rgba(18,26,37,0) 70%), linear-gradient(180deg,#151e2a 0%,#121a25 100%)",
    },
    Legendary: {
        background: "radial-gradient(circle at 50% 100%, rgba(255,159,67,0.26) 0%, rgba(255,159,67,0.08) 40%, rgba(18,26,37,0) 72%), linear-gradient(180deg,#171d24 0%,#121a25 100%)",
    },
    Mythical: {
        background: "radial-gradient(circle at 14% 100%, rgba(229,59,59,0.17) 0%, rgba(18,26,37,0) 42%), radial-gradient(circle at 50% 105%, rgba(53,201,92,0.14) 0%, rgba(18,26,37,0) 42%), radial-gradient(circle at 86% 100%, rgba(164,63,196,0.18) 0%, rgba(18,26,37,0) 44%), linear-gradient(180deg,#151e2a 0%,#121a25 100%)",
    },
    Secret: {
        background: "radial-gradient(circle at 50% 100%, rgba(217,31,44,0.28) 0%, rgba(187,23,36,0.10) 40%, rgba(18,26,37,0) 72%), linear-gradient(180deg,#171b24 0%,#121a25 100%)",
    },
    Void: {
        background: "radial-gradient(circle at 50% 100%, rgba(53,233,208,0.20) 0%, rgba(53,233,208,0.06) 38%, rgba(18,26,37,0) 70%), linear-gradient(180deg,#151e2a 0%,#121a25 100%)",
    },
};

const elements = ["All", "Common", "Water", "Fire", "Grass", "Ice", "Ground", "Mechanical", "Dragon", "Light", "Dark", "Electric"] as const;
const rarities = ["All", "Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythical", "Secret", "Void"] as const;
type SortKey = "index" | "dps" | "damage" | "health";
type ObtainabilityFilter = "all" | "obtainable" | "unobtainable";
type PassiveFilter = "all" | "none" | Passive;
type SourceFilter = "All" | string;
type LocationFilter = "All" | string;
type SkillEffectFilter = "all" | DatabaseSkillEffect;
type EvolutionFilter = "all" | "can-evolve" | "evolved" | "no-evolution";
type ExclusiveTraitFilter = "all" | "has" | "none" | string;


function compactNumber(value: number): string {
    return new Intl.NumberFormat("en-US", {
        notation: value >= 100_000 ? "compact" : "standard",
        maximumFractionDigits: value >= 100_000 ? 2 : 1,
    }).format(value);
}

function isObtainable(monster: GeneratedMonster): boolean {
    return monster.sources.some((source) => source.status === "Current");
}

function sourceLabel(monster: GeneratedMonster): string {
    const currentSource = monster.sources.find((source) => source.status === "Current");
    const source = currentSource ?? monster.sources[0];

    if (!source) return "Unknown source";

    // Island spawns are best identified by their island/location. Named
    // sources such as Strange Rift, Rift Chest, shops, events, etc. should
    // keep their actual source name instead of being replaced by the
    // location where that source is found.
    if (source.type === "Island Spawn" || source.type === "Island Special Spawn") {
        return source.location || source.name;
    }

    return source.name;
}

function sourceDescription(monster: GeneratedMonster): string {
    if (monster.sources.length === 0) return "No source data yet.";

    return monster.sources
        .map((source) => {
            const where = source.location ? ` · ${source.location}` : "";
            const condition = source.condition ? ` · ${source.condition}` : "";
            return `${source.name}${where}${condition} (${source.status})`;
        })
        .join("\n");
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


function getMonsterPassiveIds(monster: GeneratedMonster): Passive[] {
    return (monster.passives ?? []).map((passive) => passive.id);
}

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
        const parent = GENERATED_MONSTERS.find((candidate) => candidate.id === current.evolutionSource);
        if (!parent) break;
        current = parent;
    }

    return current;
}

type EvolutionFamilyMember = {
    monster: GeneratedMonster;
    depth: number;
};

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

function matchesEvolutionFilter(monster: GeneratedMonster, filter: EvolutionFilter): boolean {
    switch (filter) {
        case "can-evolve":
            return monster.hasEvolution || getEvolutionChildren(monster.id).length > 0;
        case "evolved":
            return Boolean(monster.isEvolved || monster.evolutionSource);
        case "no-evolution":
            return (
                !monster.hasEvolution &&
                !monster.isEvolved &&
                !monster.evolutionSource &&
                getEvolutionChildren(monster.id).length === 0
            );
        case "all":
        default:
            return true;
    }
}


type DatabaseIconName =
    | "medal" | "dna" | "bars" | "search" | "star" | "leaf" | "layers"
    | "pin" | "flag" | "feather" | "sparkles" | "branch" | "sort"
    | "swords" | "users" | "info" | "chevron";

function DatabaseUiIcon({ name, className = "" }: { name: DatabaseIconName; className?: string }) {
    const content: Record<DatabaseIconName, ReactNode> = {
        medal: <><circle cx="12" cy="9" r="5" /><path d="m8.7 13-1.6 8 4.9-2.6 4.9 2.6-1.6-8" /><path d="m12 6.4.8 1.7 1.9.3-1.4 1.4.3 1.9-1.6-.9-1.6.9.3-1.9-1.4-1.4 1.9-.3z" /></>,
        dna: <><path d="M3 3c0 10 18 8 18 18M21 3C21 13 3 11 3 21M5 7h14M4.5 12h15M5 17h14" /></>,
        bars: <><rect x="3" y="12" width="4" height="9" rx="1" /><rect x="10" y="7" width="4" height="14" rx="1" /><rect x="17" y="3" width="4" height="18" rx="1" /></>,
        search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></>,
        star: <path d="m12 2 3 6.2 6.8 1-4.9 4.8 1.2 6.8-6.1-3.2-6.1 3.2 1.2-6.8-4.9-4.8 6.8-1z" />,
        leaf: <><path d="M20 4c-9 0-15 3-15 11 0 3 2 5 5 5 8 0 11-6 10-16Z" /><path d="M4 21c2-7 6-10 12-13" /></>,
        layers: <><path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5" /></>,
        pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
        flag: <><path d="M5 22V3M5 4c3-3 6 3 9 0s5 0 5 0v10c-3-3-6 3-9 0s-5 0-5 0" /></>,
        feather: <><path d="M20 3C11 2 4 7 4 15c0 2 2 4 4 4 8 0 13-7 12-16Z" /><path d="M3 21 17 7M8 16l-2-5M12 12l-1-5" /></>,
        sparkles: <><path d="m12 2 1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9L12 2ZM20 17l.8 2.2L23 20l-2.2.8L20 23l-.8-2.2L17 20l2.2-.8L20 17Z" /></>,
        branch: <><circle cx="7" cy="5" r="2" /><circle cx="17" cy="5" r="2" /><circle cx="12" cy="19" r="2" /><path d="M7 7v4c0 4 5 4 5 6M17 7v4c0 4-5 4-5 6" /></>,
        sort: <><path d="M9 6h12M9 12h9M9 18h6M3 6h2M3 12h2M3 18h2" /></>,
        swords: <><path d="m3 3 7 7M7 3 3 7l10 10M21 3l-7 7M17 3l4 4L11 17M4 20l4-4M20 20l-4-4" /></>,
        users: <><circle cx="9" cy="8" r="3" /><path d="M2.5 20v-2a6.5 6.5 0 0 1 13 0v2H2.5ZM16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3.5 5v1H18" /></>,
        info: <><circle cx="12" cy="12" r="10" /><path d="M12 11v6M12 7h.01" /></>,
        chevron: <path d="m6 9 6 6 6-6" />,
    };
    return <svg aria-hidden="true" className={className} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{content[name]}</svg>;
}

const filterIcons: Record<string, DatabaseIconName> = {
    Rarity: "star", Element: "leaf", "Source Type": "layers", Island: "pin",
    Obtainability: "flag", Passive: "feather", "Skill Effect": "sparkles",
    Evolution: "branch", "Exclusive Trait": "sparkles", Sort: "sort",
};

function FilterSelect({
    label,
    value,
    onChange,
    children,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    children: ReactNode;
}) {
    return (
        <label className={styles.filterField}>
            <span className={styles.filterLabel}>
                <DatabaseUiIcon name={filterIcons[label] ?? "layers"} />
                {label}
            </span>
            <select
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className={styles.filterSelect}
            >
                {children}
            </select>
        </label>
    );
}

function MonsterCard({
                         monster,
                         selected,
                         rank,
                         onSelect,
                         comparisonStats,
                         sortBy,
                         eagerImage = false,
                     }: {
    monster: GeneratedMonster;
    selected: boolean;
    rank: number;
    onSelect: () => void;
    comparisonStats: MonsterComparisonStats;
    presetDescription: string;
    sortBy: SortKey;
    eagerImage?: boolean;
}) {
    const skills = monster.skillIds.map((id) => getSkill(id)).filter(Boolean).slice(0, 3);
    const passive = monster.passives?.[0] ?? null;
    const passiveImage = passive ? getPassiveImagePath(passive) : null;
    const exclusiveTraits = getMonsterExclusiveTraits(monster.id);

    return (
        <button
            id={`monster-${monster.id}`}
            type="button"
            onClick={onSelect}
            aria-pressed={selected}
            className={`group cam-defer-card ${styles.monsterCard} min-w-0 overflow-hidden rounded-xl border text-left transition duration-200 ${rarityClasses[monster.rarity]} ${
                selected ? styles.monsterSelected : ""
            }`}
        >
            <div className={`${styles.artArea} relative aspect-square overflow-hidden sm:aspect-[4/3]`} style={rarityImageStyles[monster.rarity]}>
                <div className={styles.artHalo} aria-hidden="true" />
                {monster.image ? (
                    <img
                        src={assetPath(monster.image)}
                        alt={monster.name}
                        loading={eagerImage ? "eager" : "lazy"}
                        decoding="async"
                        fetchPriority={eagerImage ? "high" : "auto"}
                        className={styles.monsterArtwork}
                    />
                ) : null}
                <span
                    title={sortBy === "index"
                        ? `Index #${monster.indexPosition}`
                        : Number.isFinite(comparisonStats[sortBy])
                            ? `Rank ${rank} by ${sortBy === "dps" ? "DPS" : sortBy} among ${sortBy === "dps" ? "all monsters" : "filtered monsters"} using current settings`
                            : "Ranking unavailable: missing stats"}
                    className={`${styles.rankBadge} ${sortBy === "index" ? styles.indexBadge : styles.statRankBadge}`}
                >
                    <img
                        src={assetPath(sortBy === "index" ? "/icons/index.png" : sortBy === "dps" ? "/icons/dps.png" : `/account-icons/${sortBy}.png`)}
                        alt=""
                        aria-hidden="true"
                        className={styles.rankIcon}
                    />
                    <span>{sortBy === "index" ? `#${monster.indexPosition}` : Number.isFinite(comparisonStats[sortBy]) ? `#${rank}` : "—"}</span>
                    <span className={styles.rankCaption}>{sortBy === "index" ? "Index" : sortBy === "dps" ? "DPS" : sortBy === "damage" ? "Damage" : "Health"}</span>
                </span>
                <div className="absolute right-2 top-2 z-10">
                    <NewMonsterBadge monsterId={monster.id} />
                </div>
                {!isObtainable(monster) ? (
                    <span className={`${styles.unobtainable} absolute bottom-2 left-2 z-10 rounded-full border border-[#7a4550] bg-[#2d1419]/90 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.08em] text-[#ff8f9c]`}>
                        Unobtainable
                    </span>
                ) : null}
                <div className={styles.artFade} aria-hidden="true" />
            </div>

            <div className={styles.cardDetails}>
                <div className={styles.cardIdentity}>
                    <h3 className={styles.monsterName} title={monster.name}>{monster.name}</h3>
                    <p className={styles.monsterType}>{monster.rarity} <span aria-hidden="true">·</span> {monster.element}</p>
                </div>

                <div className={styles.statsGrid}>
                    {([
                        { key: "damage", label: "DMG", value: comparisonStats.damage },
                        { key: "health", label: "HP", value: comparisonStats.health },
                        { key: "dps", label: "DPS", value: comparisonStats.dps },
                    ] as const).map((stat) => (
                        <div key={stat.key} className={`${styles.statCell} ${sortBy === stat.key ? styles.statCellActive : ""}`}>
                            <span className={styles.statLabel}>{stat.label}</span>
                            <span className={styles.statNumber} title={`${stat.label}: ${stat.value.toLocaleString("en-US")}`}>{compactNumber(stat.value)}</span>
                        </div>
                    ))}
                </div>

                <div className={styles.abilityRow}>
                    {exclusiveTraits.map((trait) => (
                        <span key={trait.id} className={styles.exclusiveTraitIcon} title={`Exclusive trait: ${trait.name} — ${trait.effects.map(e => e.description).join(" · ")}`} aria-label={`Exclusive trait: ${trait.name}`}>
                            <TraitIcon trait={trait} size="combat" />
                        </span>
                    ))}
                    {passive && passiveImage ? (
                        <img
                            src={assetPath(passiveImage)}
                            alt={getPassiveUiName(passive)}
                            title={getPassiveUiName(passive)}
                            loading="lazy"
                            decoding="async"
                            className={styles.abilityIcon}
                        />
                    ) : null}
                    {skills.map((skill, skillIndex) =>
                        skill ? (
                            <img
                                key={`${monster.id}-${skill.id}-${skillIndex}`}
                                src={assetPath(getDatabaseSkillIconPath(skill.id))}
                                alt={getSkillDisplayName(skill.name)}
                                title={getSkillDisplayName(skill.name)}
                                loading="lazy"
                                decoding="async"
                                className={styles.abilityIcon}
                                onError={(event) => {
                                    event.currentTarget.onerror = null;
                                    event.currentTarget.src = assetPath(`/element-icons/${skill.element.toLowerCase()}.png`);
                                    event.currentTarget.classList.add(styles.abilityFallback);
                                }}
                            />
                        ) : null,
                    )}
                </div>

                <div className={styles.sourceFooter} title={sourceDescription(monster)}>
                    <DatabaseUiIcon name="pin" className={styles.sourceIcon} />
                    <span className={styles.sourceText}>{sourceLabel(monster)}</span>
                </div>
            </div>
        </button>
    );
}

function DetailPanel({
                         monster,
                         comparisonStats,
                         presetDescription,
                         onMonsterSelect,
                         sortBy,
                         desktopInspector = false,
                     }: {
    monster: GeneratedMonster;
    comparisonStats: MonsterComparisonStats;
    presetDescription: string;
    onMonsterSelect: (monsterId: string) => void;
    sortBy: SortKey;
    desktopInspector?: boolean;
}) {
    const skills = monster.skillIds.map((id) => getSkill(id)).filter(Boolean);
    const exclusiveTraits = getMonsterExclusiveTraits(monster.id);

    async function copyMonsterLink() {
        const url = `${window.location.origin}${assetPath(`/monster-database/${monster.id}/`)}`;
        await navigator.clipboard.writeText(url);
    }

    return (
        <div className="min-w-0">
            <aside className="overflow-hidden rounded-2xl border border-[#344050] bg-[#111925]">
                <div className={desktopInspector ? "grid grid-cols-[160px_minmax(0,1fr)] border-b border-[#344050]" : ""}>
                    <div className={`relative overflow-hidden bg-[radial-gradient(circle_at_50%_45%,rgba(113,130,255,0.17),transparent_62%)] ${desktopInspector ? "min-h-40 border-r border-[#344050]" : "aspect-[16/9] border-b border-[#344050]"}`}>
                        {monster.image ? (
                            <img src={assetPath(monster.image)} alt={monster.name} className={`h-full w-full object-contain ${desktopInspector ? "p-4" : "p-6"}`} />
                        ) : null}
                    </div>

                    <div className={desktopInspector ? "flex items-center p-4" : "p-5 pb-0"}>
                        <div className="flex w-full items-start justify-between gap-3">
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="text-2xl font-black tracking-tight text-white">{monster.name}</h2>
                                    <NewMonsterBadge monsterId={monster.id} />
                                </div>
                                <p className="mt-1 text-sm font-semibold text-[#aab5c6]">
                                    {monster.rarity} · {monster.element} · Index {monster.indexPosition}
                                </p>
                            </div>
                            <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] ${
                                isObtainable(monster)
                                    ? "border-[#2f7656] bg-[#10251c] text-[#6bdca2]"
                                    : "border-[#7a4550] bg-[#2d1419] text-[#ff8f9c]"
                            }`}>
                                {isObtainable(monster) ? "Obtainable" : "Unavailable"}
                            </span>
                        </div>
                    </div>
                </div>

                <div className={desktopInspector ? "p-4" : "px-5 pb-5"}>

                    <section className={`${desktopInspector ? "" : "mt-5"} border-t border-[#293443] pt-4`}>
                        <div className="flex items-center gap-2">
                            <h3 className="text-xs font-black uppercase tracking-[0.14em] text-[#8290ff]">Reference Stats</h3>
                            <span className="group relative inline-flex">
                                <button type="button" aria-label="Explain reference stats" className="grid size-5 place-items-center rounded-full border border-[#4b5b70] bg-[#121b27] text-[10px] font-black text-[#aeb9ca] transition hover:border-[#7182ff] hover:text-white focus:border-[#7182ff] focus:text-white focus:outline-none">?</button>
                                <span role="tooltip" className="pointer-events-none absolute left-0 top-7 z-30 hidden w-72 max-w-[calc(100vw-3rem)] rounded-lg border border-[#43516a] bg-[#080e16] p-3 text-left text-[11px] font-medium normal-case leading-5 tracking-normal text-[#c5cedb] shadow-[0_12px_32px_rgba(0,0,0,0.65)] group-hover:block group-focus-within:block">
                                    {presetDescription}
                                </span>
                            </span>
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
                            {[
                                ["Damage", compactNumber(comparisonStats.damage)],
                                ["Health", compactNumber(comparisonStats.health)],
                                ["DPS", compactNumber(comparisonStats.dps)],
                                ["Index", monster.indexPosition],
                            ].map(([label, value]) => {
                                const statKey = label.toString().toLowerCase() as SortKey;
                                const active = sortBy === statKey;

                                return (
                                <div key={label} className={`rounded-lg border p-2.5 ${active ? "border-[#34d5ff]/70 bg-[#102631] shadow-[0_0_18px_rgba(52,213,255,0.1)]" : "border-[#293443] bg-[#0d141e]"}`}>
                                    <p className={`text-[10px] font-bold uppercase tracking-[0.08em] ${active ? "text-[#57dcff]" : "text-[#7f8da2]"}`}>{label}</p>
                                    <p className={`mt-1 text-lg font-black ${active ? "text-[#b8f3ff]" : "text-[#f2f5fa]"}`}>{value}</p>
                                </div>
                                );
                            })}
                        </div>
                    </section>

                    <section className="mt-4 border-t border-[#293443] pt-4">
                        <h3 className="text-xs font-black uppercase tracking-[0.14em] text-[#8290ff]">Skills</h3>
                        <div className="mt-3 grid gap-2">
                            {skills.map((skill, skillIndex) =>
                                skill ? (
                                    <div
                                        key={`${monster.id}-${skill.id}-${skillIndex}`}
                                        className="flex gap-3 rounded-lg border border-[#293443] bg-[#0d141e] p-2.5"
                                    >
                                        <img
                                            src={assetPath(getDatabaseSkillIconPath(skill.id))}
                                            alt=""
                                            className="size-10 shrink-0 rounded-md border border-[#344050] object-cover"
                                            onError={(event) => {
                                                event.currentTarget.onerror = null;
                                                event.currentTarget.src = assetPath(`/element-icons/${skill.element.toLowerCase()}.png`);
                                                event.currentTarget.className = "size-10 shrink-0 rounded-md border border-[#344050] bg-[#0d131d] object-contain p-1.5";
                                            }}
                                        />
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <p className="truncate text-sm font-bold text-[#f4f6fa]">{getSkillDisplayName(skill.name)}</p>
                                                {skill.cooldown !== null ? (
                                                    <span className="text-xs font-semibold text-[#93a0b3]">{skill.cooldown}s</span>
                                                ) : null}
                                            </div>
                                            {skill.damageInstances.length > 0 && (
                                                <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] text-[#93a0b3]" aria-label={`${getSkillDisplayName(skill.name)} damage scaling`} title={skill.damageInstances.map(instance => `${instance.hits} ${instance.hits === 1 ? "hit" : "hits"} × ${formatNumber(instance.multiplier)}× Damage`).join(" + ")}>
                                                    <span><strong className="text-[#e3e8f1]">{formatNumber(getSkillTotalMultiplier(skill))}×</strong> multiplier</span>
                                                    <span aria-hidden="true" className="text-[#5c6a80]">•</span>
                                                    <span><strong className="text-[#e3e8f1]">{getSkillTotalHits(skill)}</strong> {getSkillTotalHits(skill) === 1 ? "hit" : "hits"}</span>
                                                </div>
                                            )}
                                            <p className="mt-1 text-xs leading-5 text-[#9ba7b9]">
                                                {getDatabaseSkillDescription(skill)}
                                            </p>
                                            {getDatabaseSkillEffects(skill).length > 0 ? (
                                                <div className="mt-2 flex flex-wrap gap-1">
                                                    {getDatabaseSkillEffects(skill).map((effect) => (
                                                        <span
                                                            key={effect}
                                                            title={databaseSkillEffectDetails[effect].label}
                                                            className="inline-flex items-center gap-1 rounded border border-[#344050] bg-[#121b27] px-1.5 py-0.5 text-[10px] font-bold text-[#aeb9ca]"
                                                        >
                                                            <img src={assetPath(databaseSkillEffectDetails[effect].icon)} alt="" className="size-4 object-contain" />
                                                            {databaseSkillEffectDetails[effect].label}
                                                        </span>
                                                    ))}
                                                </div>
                                            ) : null}
                                        </div>
                                    </div>
                                ) : null,
                            )}
                        </div>
                    </section>

                    <section className="mt-4 border-t border-[#293443] pt-4">
                        <h3 className="text-xs font-black uppercase tracking-[0.14em] text-[#8290ff]">Passives</h3>
                        {monster.passives?.length ? monster.passives.map((passive) => {
                            const passiveImage = getPassiveImagePath(passive);
                            return (
                                <div key={passive.id} className="mt-3 flex items-center gap-3 rounded-lg border border-[#293443] bg-[#0d141e] p-3">
                                    {passiveImage ? (
                                        <img
                                            src={assetPath(passiveImage)}
                                            alt=""
                                            className="size-10 shrink-0 object-contain"
                                        />
                                    ) : null}
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <p className="text-sm font-bold text-[#f4f6fa]">{getPassiveUiName(passive)}</p>
                                            {getPassiveConditionDescription(passive) ? (
                                                <span className="rounded border border-[#8b6b38] bg-[#2b2112] px-1.5 py-0.5 text-[9px] font-bold text-[#e9b968]">
                                                    {getPassiveConditionDescription(passive)}
                                                </span>
                                            ) : (
                                                <span className="rounded border border-[#315f4c] bg-[#10241c] px-1.5 py-0.5 text-[9px] font-bold text-[#69d99f]">
                                                    Always active
                                                </span>
                                            )}
                                        </div>
                                        <p className="mt-1.5 text-xs leading-5 text-[#aab5c6]">
                                            {getPassiveDescription(passive)}
                                        </p>
                                    </div>
                                </div>
                            );
                        }) : (
                            <p className="mt-3 text-xs text-[#6f7c90]">No passive.</p>
                        )}
                    </section>

                    {exclusiveTraits.length > 0 && (
                        <section className="mt-4 border-t border-[#293443] pt-4">
                            <h3 className="text-xs font-black uppercase tracking-[0.14em] text-[#9ac3df]">Exclusive Traits</h3>
                            <p className="mt-1 text-[11px] text-[#829bb0]">Naturally sourced from this monster · can be inherited through breeding.</p>
                            <div className="mt-3 grid gap-2">
                                {exclusiveTraits.map((trait) => (
                                    <div key={trait.id} className="flex items-center gap-3 rounded-lg border border-[#304b60] bg-[#0d1c2a] p-3">
                                        <TraitIcon trait={trait} size="selected" />
                                        <div className="min-w-0">
                                            <p className="text-sm font-bold text-[#e8f3fb]">{trait.name}</p>
                                            <p className="mt-1 text-xs leading-5 text-[#a5bed1]">{trait.effects.map(effect => effect.description).join(" · ")}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>
                    )}

                    <section className="mt-4 border-t border-[#293443] pt-4">
                        <h3 className="text-xs font-black uppercase tracking-[0.14em] text-[#8290ff]">Obtained From</h3>
                        <p className="mt-3 whitespace-pre-line rounded-lg border border-[#293443] bg-[#0d141e] p-3 text-xs leading-5 text-[#a1adbe]">
                            {sourceDescription(monster)}
                        </p>
                    </section>

                    <section className="mt-4 border-t border-[#293443] pt-4">
                        <div className="flex items-center justify-between gap-3">
                            <h3 className="text-xs font-black uppercase tracking-[0.14em] text-[#8290ff]">Evolution</h3>
                            {getEvolutionFamily(monster).length > 1 ? (
                                <span className="text-xs font-semibold text-[#8592a6]">
                                    {getEvolutionFamily(monster).length} forms
                                </span>
                            ) : null}
                        </div>

                        {getEvolutionFamily(monster).length > 1 ? (
                            <div className="mt-3 rounded-lg border border-[#293443] bg-[#0d141e] p-3">
                                <EvolutionTree
                                    rootMonster={getEvolutionRoot(monster)}
                                    selectedMonsterId={monster.id}
                                    compact
                                    onMonsterSelectAction={onMonsterSelect}
                                />
                            </div>
                        ) : (
                            <div className="mt-3 rounded-lg border border-dashed border-[#344050] bg-[#0d141e] p-4 text-center text-xs text-[#8794a8]">
                                No known evolution family.
                            </div>
                        )}
                    </section>

                    <div className="mt-4 grid gap-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                        <Link
                            href={`/calculator/#${monsterHash(monster)}`}
                            className="rounded-lg bg-[#586af0] px-3 py-2.5 text-center text-sm font-black text-white transition hover:bg-[#7182ff]"
                        >
                            Open in Calculator
                        </Link>
                        <Link
                            href={`/monster-database/${monster.id}`}
                            className="rounded-lg border border-[#586af0]/70 bg-[#18213a] px-3 py-2.5 text-center text-sm font-black text-[#cbd1ff] transition hover:border-[#7182ff] hover:text-white"
                        >
                            View Profile
                        </Link>
                        <button
                            type="button"
                            onClick={() => void copyMonsterLink()}
                            className="rounded-lg border border-[#344050] bg-[#141d29] px-3 py-2.5 text-sm font-bold text-[#c4cedd] transition hover:border-[#7182ff]/70 hover:text-white"
                        >
                            Copy Link
                        </button>
                    </div>
                </div>
            </aside>
        </div>
    );
}

type DatabaseEvolutionMultiplierEditorProps = {
    value: number;
    onChange: (value: number) => void;
    sortBy: SortKey;
};

function DatabaseEvolutionMultiplierEditor({
    value,
    onChange,
    sortBy,
}: DatabaseEvolutionMultiplierEditorProps) {
    const [inputDraft, setInputDraft] = useState<string | null>(null);
    const [dragPreview, setDragPreview] = useState<number | null>(null);
    const [precisionRange, setPrecisionRange] = useState<{ min: number; max: number } | null>(null);
    const [precisionOverlay, setPrecisionOverlay] = useState<{ left: number; top: number; width: number } | null>(null);
    const dragState = useRef<{
        pointerId: number;
        left: number;
        top: number;
        width: number;
        overlayLeft: number;
        overlayWidth: number;
        startY: number;
        preview: number;
        precisionRange: { min: number; max: number } | null;
        precisionStartX: number | null;
        precisionStartValue: number | null;
    } | null>(null);

    const displayedValue = dragPreview ?? value;
    const inputValue = inputDraft ?? displayedValue.toFixed(2);
    const parsedValue = Number(inputValue);
    const isNumeric = inputValue.trim() !== "" && Number.isFinite(parsedValue);
    const isOutOfRange = isNumeric && (
        parsedValue < MIN_EVOLUTION_PERCENT || parsedValue > MAX_EVOLUTION_PERCENT
    );
    const evolutionBarFill = getEvolutionBarFill(displayedValue);
    const precisionFill = precisionRange
        ? ((displayedValue - precisionRange.min) / (precisionRange.max - precisionRange.min)) * 100
        : 0;

    const commitInputValue = () => {
        onChange(isNumeric ? clampEvolutionPercent(parsedValue) : value);
        setInputDraft(null);
    };

    return (
        <div>
            <div className={`${styles.evolutionHeader} mb-2 flex items-center justify-between gap-3`}>
                <div>
                    <p className={styles.sectionTitle}><DatabaseUiIcon name="bars" className={styles.headingIcon} />Evolution Multiplier</p>
                    <p className={styles.sectionDescription}>
                        Applies only to evolved monsters when comparing {sortBy.toUpperCase()}. Drag upward for 0.01% precision.
                    </p>
                </div>
                <span className={styles.evolutionRange}>
                    {MIN_EVOLUTION_PERCENT}%–{MAX_EVOLUTION_PERCENT}%
                </span>
            </div>

            <div className="flex items-end gap-2">
                <div className="relative min-w-0 flex-1">
                    {precisionRange && typeof document !== "undefined" && createPortal(
                        <div
                            className="fixed z-[9999] max-w-[calc(100vw-1rem)] -translate-x-1/2 -translate-y-full rounded-lg border border-[#f1a45c]/70 bg-[#0d131d]/95 px-3 py-2 shadow-[0_10px_28px_rgba(0,0,0,0.48),0_0_18px_rgba(255,157,66,0.10)] backdrop-blur-sm"
                            style={{
                                left: precisionOverlay?.left ?? 0,
                                top: precisionOverlay?.top ?? 0,
                                width: precisionOverlay?.width,
                            }}
                        >
                            <div className="mb-1.5 text-center text-[9px] font-semibold uppercase tracking-[0.12em] text-[#f3b170]">
                                Precision · 0.01%
                            </div>
                            <div className="mb-1.5 flex items-center justify-between gap-2 text-[9px] font-semibold tabular-nums text-[#8e99ad]">
                                <span>{precisionRange.min.toFixed(2)}%</span>
                                <strong className="rounded border border-[#f1a45c]/50 bg-[#342313] px-2 py-0.5 text-xs font-black text-white">
                                    {displayedValue.toFixed(2)}%
                                </strong>
                                <span>{precisionRange.max.toFixed(2)}%</span>
                            </div>
                            <div className="relative h-1.5 rounded-full bg-[#283140]">
                                <div
                                    className="absolute inset-y-0 left-0 rounded-full bg-[#ff9d42]"
                                    style={{ width: `${precisionFill}%` }}
                                />
                                <span
                                    className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#ff9d42] shadow-[0_0_0_3px_rgba(255,157,66,0.16)]"
                                    style={{ left: `${precisionFill}%` }}
                                />
                            </div>
                        </div>,
                        document.body,
                    )}

                    <div className="relative rounded-md border border-[#f4d4b3]/70 bg-[#343434] p-[2px] shadow-inner">
                        <div className="relative h-7 overflow-hidden rounded-[4px] bg-[#3a3a3a]">
                            <div
                                className="pointer-events-none absolute inset-y-0 left-0 bg-gradient-to-r from-[#ffd2a3] via-[#ffb160] to-[#ff8a24]"
                                style={{ width: `${evolutionBarFill}%` }}
                            />
                            <span className="pointer-events-none absolute inset-0 z-10 grid place-items-center text-[9px] font-bold tabular-nums text-white [text-shadow:0_1px_0_#111,1px_0_0_#111,-1px_0_0_#111,0_-1px_0_#111]">
                                EM: {displayedValue.toFixed(2)}%
                            </span>
                            <input
                                type="range"
                                min={MIN_EVOLUTION_PERCENT}
                                max={MAX_EVOLUTION_PERCENT}
                                step={EVOLUTION_STEP}
                                value={value}
                                onPointerDown={(event) => {
                                    event.preventDefault();
                                    const track = event.currentTarget.parentElement?.getBoundingClientRect();
                                    if (!track) return;

                                    const mainProgress = Math.min(
                                        1,
                                        Math.max(0, (event.clientX - (track.left + track.width / 2)) / (track.width / 2)),
                                    );
                                    const preview = clampEvolutionPercent(
                                        MIN_EVOLUTION_PERCENT + mainProgress * (MAX_EVOLUTION_PERCENT - MIN_EVOLUTION_PERCENT),
                                    );
                                    const overlayWidth = Math.min(
                                        Math.max(track.width + 96, track.width * 1.3),
                                        window.innerWidth - 16,
                                    );

                                    dragState.current = {
                                        pointerId: event.pointerId,
                                        left: track.left,
                                        top: track.top,
                                        width: track.width,
                                        overlayLeft: track.left + track.width / 2,
                                        overlayWidth,
                                        startY: event.clientY,
                                        preview,
                                        precisionRange: null,
                                        precisionStartX: null,
                                        precisionStartValue: null,
                                    };
                                    event.currentTarget.setPointerCapture(event.pointerId);
                                    setPrecisionRange(null);
                                    setPrecisionOverlay(null);
                                    setDragPreview(preview);
                                }}
                                onPointerMove={(event) => {
                                    const drag = dragState.current;
                                    if (!drag || drag.pointerId !== event.pointerId) return;

                                    if (!drag.precisionRange && drag.startY - event.clientY >= 24) {
                                        const desiredWidth = Math.max(drag.width + 96, drag.width * 1.3);
                                        const availableHalfWidth = Math.max(
                                            0,
                                            Math.min(event.clientX - 8, window.innerWidth - event.clientX - 8),
                                        );
                                        drag.overlayLeft = event.clientX;
                                        drag.overlayWidth = Math.min(desiredWidth, availableHalfWidth * 2);
                                        drag.precisionRange = {
                                            min: Math.max(MIN_EVOLUTION_PERCENT, drag.preview - 1),
                                            max: Math.min(MAX_EVOLUTION_PERCENT, drag.preview + 1),
                                        };
                                        drag.precisionStartX = event.clientX;
                                        drag.precisionStartValue = drag.preview;
                                        setPrecisionRange(drag.precisionRange);
                                        setPrecisionOverlay({
                                            left: drag.overlayLeft,
                                            top: drag.top - 8,
                                            width: drag.overlayWidth,
                                        });
                                        setDragPreview(drag.preview);
                                        return;
                                    }

                                    if (
                                        drag.precisionRange &&
                                        drag.precisionStartX !== null &&
                                        drag.precisionStartValue !== null
                                    ) {
                                        const precisionSpan = drag.precisionRange.max - drag.precisionRange.min;
                                        drag.preview = clampEvolutionPercent(
                                            Math.min(
                                                drag.precisionRange.max,
                                                Math.max(
                                                    drag.precisionRange.min,
                                                    drag.precisionStartValue +
                                                    ((event.clientX - drag.precisionStartX) / drag.overlayWidth) * precisionSpan,
                                                ),
                                            ),
                                        );
                                    } else {
                                        const progress = Math.min(
                                            1,
                                            Math.max(0, (event.clientX - (drag.left + drag.width / 2)) / (drag.width / 2)),
                                        );
                                        drag.preview = clampEvolutionPercent(
                                            MIN_EVOLUTION_PERCENT + progress * (MAX_EVOLUTION_PERCENT - MIN_EVOLUTION_PERCENT),
                                        );
                                    }

                                    setDragPreview(drag.preview);
                                }}
                                onPointerUp={(event) => {
                                    const drag = dragState.current;
                                    if (!drag || drag.pointerId !== event.pointerId) return;
                                    onChange(drag.preview);
                                    setInputDraft(null);
                                    setDragPreview(null);
                                    setPrecisionRange(null);
                                    setPrecisionOverlay(null);
                                    dragState.current = null;
                                    event.currentTarget.releasePointerCapture(event.pointerId);
                                }}
                                onPointerCancel={() => {
                                    dragState.current = null;
                                    setDragPreview(null);
                                    setPrecisionRange(null);
                                    setPrecisionOverlay(null);
                                }}
                                onChange={(event) => {
                                    if (dragState.current) return;
                                    onChange(clampEvolutionPercent(Number(event.target.value)));
                                    setInputDraft(null);
                                }}
                                aria-label="Database EM percentage"
                                aria-valuemin={MIN_EVOLUTION_PERCENT}
                                aria-valuemax={MAX_EVOLUTION_PERCENT}
                                aria-valuenow={displayedValue}
                                title="Drag upward while adjusting to open the precision slider."
                                className="absolute inset-0 z-20 h-full w-full cursor-ew-resize touch-none appearance-none bg-transparent opacity-0"
                            />
                        </div>
                    </div>
                </div>

                <label className="grid w-[104px] shrink-0 gap-1">
                    <span className={styles.emLabel}>EM %</span>
                    <div className="relative">
                        <input
                            type="number"
                            min={MIN_EVOLUTION_PERCENT}
                            max={MAX_EVOLUTION_PERCENT}
                            step={EVOLUTION_STEP}
                            value={inputValue}
                            onChange={(event) => {
                                const nextInput = event.target.value;
                                const nextValue = Number(nextInput);
                                setInputDraft(nextInput);
                                if (
                                    nextInput.trim() !== "" &&
                                    Number.isFinite(nextValue) &&
                                    nextValue >= MIN_EVOLUTION_PERCENT &&
                                    nextValue <= MAX_EVOLUTION_PERCENT
                                ) {
                                    onChange(nextValue);
                                }
                            }}
                            onBlur={commitInputValue}
                            onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                    commitInputValue();
                                    event.currentTarget.blur();
                                }
                            }}
                            aria-label="Exact database evolution multiplier percentage"
                            aria-invalid={!isNumeric || isOutOfRange}
                            className={`h-9 w-full rounded-md border bg-[#0d141e] px-2 pr-6 text-right text-xs font-bold tabular-nums text-[#e7edf7] outline-none transition ${
                                !isNumeric || isOutOfRange
                                    ? "border-[#ff7657] focus:border-[#ff7657]"
                                    : "border-[#344050] focus:border-[#f1a45c]"
                            }`}
                        />
                        <span className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-[9px] text-[#69768a]">%</span>
                    </div>
                </label>
            </div>
            <EvolutionPvpNotice value={displayedValue} />
        </div>
    );
}

export function MonsterDatabase() {
    const [combatMode] = useCombatMode();
    const [search, setSearch] = useState("");
    const [rarity, setRarity] = useState<(typeof rarities)[number]>("All");
    const [element, setElement] = useState<(typeof elements)[number]>("All");
    const [sourceType, setSourceType] = useState<SourceFilter>("All");
    const [location, setLocation] = useState<LocationFilter>("All");
    const [obtainability, setObtainability] = useState<ObtainabilityFilter>("all");
    const [passiveFilter, setPassiveFilter] = useState<PassiveFilter>("all");
    const [exclusiveTraitFilter, setExclusiveTraitFilter] = useState<ExclusiveTraitFilter>("all");
    const [skillEffectFilter, setSkillEffectFilter] = useState<SkillEffectFilter>("all");
    const [evolutionFilter, setEvolutionFilter] = useState<EvolutionFilter>("all");
    const [evolutionPercent, setEvolutionPercent] = useState(MIN_EVOLUTION_PERCENT);
    const [passiveCompareMode, setPassiveCompareMode] = useState<PassiveCompareMode>("always");
    const [teamPassives, setTeamPassives] = useState<DatabaseTeamPassive[]>([]);
    const [maxStats, setMaxStats] = useState(false);
    const [mutationMode, setMutationMode] = useState<"normal" | "x">("normal");
    const [includeAccount, setIncludeAccount] = useState(false);
    const [accountBuild, setAccountBuild] = useState(() => createDefaultBuild());
    useCompareAccount(accountBuild.accountMultipliers, setAccountBuild);
    const statsById = useMemo(() => new Map(GENERATED_MONSTERS.map(monster => [monster.id,
        getDatabaseStats(monster, evolutionPercent, passiveCompareMode, combatMode, {
            maxStats, mutationMode, teamPassives,
            accountMultipliers: includeAccount ? accountBuild.accountMultipliers : undefined,
        }),
    ])), [evolutionPercent, passiveCompareMode, combatMode, maxStats, mutationMode, teamPassives, includeAccount, accountBuild.accountMultipliers]);
    const presetDescription = `${maxStats ? DATABASE_MAX_PRESET + ` · all ${mutationMode === "x" ? "X" : "normal"} mutations` : "Base E-rank / Level 1"} · selected EM for evolved forms · ${passiveCompareMode === "none" ? "no self passives" : passiveCompareMode === "conditional" ? "always-active + conditional self passives" : "non-conditional self passives"} · team passives: ${DATABASE_TEAM_PASSIVES.filter(passive => teamPassives.includes(passive.id)).map(passive => `${passive.name} ${passive.bonus}`).join(", ") || "none"} · expected crit · account multipliers ${includeAccount ? "on" : "off"}`;

    const [sortBy, setSortBy] = useState<SortKey>("index");
    const [selectedId, setSelectedId] = useState("");
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [visibleMonsterCount, setVisibleMonsterCount] = useState(30);
    const loadMoreRef = useRef<HTMLDivElement>(null);
    const drawerRef = useRef<HTMLDivElement>(null);
    const inspectorRef = useRef<HTMLDivElement>(null);
    const inspectorShellRef = useRef<HTMLElement>(null);
    const [inspectorMaxHeight, setInspectorMaxHeight] = useState<number | null>(null);

    useEffect(() => {
        if (!selectedId && !filtersOpen) return;

        if (selectedId) {
            drawerRef.current?.scrollTo({ top: 0 });
            inspectorRef.current?.scrollTo({ top: 0 });
        }

        const previousOverflow = document.body.style.overflow;
        const previousPaddingRight = document.body.style.paddingRight;
        const selectedIsModal = Boolean(selectedId) && !window.matchMedia("(min-width: 1280px)").matches;
        const shouldLockPage = filtersOpen || selectedIsModal;

        if (shouldLockPage) {
            const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
            document.body.style.overflow = "hidden";
            if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`;
        }

        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key !== "Escape") return;
            if (selectedId) setSelectedId("");
            else setFiltersOpen(false);
        };
        window.addEventListener("keydown", closeOnEscape);

        return () => {
            window.removeEventListener("keydown", closeOnEscape);
            document.body.style.overflow = previousOverflow;
            document.body.style.paddingRight = previousPaddingRight;
        };
    }, [selectedId, filtersOpen]);

    useEffect(() => {
        if (!selectedId) return;

        let animationFrame = 0;
        const updateInspectorHeight = () => {
            const inspectorTop = inspectorShellRef.current?.getBoundingClientRect().top;
            if (inspectorTop === undefined) return;

            const visibleTop = Math.max(16, inspectorTop);
            setInspectorMaxHeight(Math.max(320, window.innerHeight - visibleTop - 16));
        };
        const scheduleUpdate = () => {
            window.cancelAnimationFrame(animationFrame);
            animationFrame = window.requestAnimationFrame(updateInspectorHeight);
        };

        scheduleUpdate();
        window.addEventListener("resize", scheduleUpdate);
        window.addEventListener("scroll", scheduleUpdate, { passive: true });

        return () => {
            window.cancelAnimationFrame(animationFrame);
            window.removeEventListener("resize", scheduleUpdate);
            window.removeEventListener("scroll", scheduleUpdate);
        };
    }, [selectedId, sortBy]);

    useEffect(() => {
        const applyUrlFilter = () => {
            const requestedSource = getDatabaseSourceFilter(window.location.search);
            setSourceType(requestedSource);
            if (requestedSource !== "New") return;
            setSearch("");
            setRarity("All");
            setElement("All");
            setLocation("All");
            setObtainability("all");
            setPassiveFilter("all");
            setExclusiveTraitFilter("all");
            setSkillEffectFilter("all");
            setEvolutionFilter("all");
            setSortBy("index");
        };
        applyUrlFilter();
        window.addEventListener("popstate", applyUrlFilter);
        return () => window.removeEventListener("popstate", applyUrlFilter);
    }, []);

    const sourceTypes = useMemo(
        () =>
            Array.from(
                new Set(GENERATED_MONSTERS.flatMap((monster) => monster.sources.map((source) => source.type))),
            ).sort((a, b) => a.localeCompare(b)),
        [],
    );

    const locations = useMemo(() => {
        const islandLocations = new Set(
            GENERATED_MONSTERS.flatMap((monster) =>
                monster.sources
                    .filter((source) => source.type === "Island Spawn" || source.type === "Island Special Spawn")
                    .map((source) => source.location)
                    .filter((value): value is string => Boolean(value)),
            ),
        );

        return [...islandLocations].sort((a, b) => a.localeCompare(b));
    }, []);

    const passiveOptions = useMemo(() => {
        const byId = new Map<Passive, NonNullable<GeneratedMonster["passives"]>[number]>();

        for (const monster of GENERATED_MONSTERS) {
            for (const passive of monster.passives ?? []) {
                if (!byId.has(passive.id)) {
                    byId.set(passive.id, passive);
                }
            }
        }

        return [...byId.values()].sort((a, b) =>
            getPassiveUiName(a).localeCompare(getPassiveUiName(b)),
        );
    }, []);

    const sortedMonsters = useMemo(() => {
        return [...GENERATED_MONSTERS]
            .sort((a, b) => {
                if (sortBy === "index") return a.indexPosition - b.indexPosition;
                const aValue = statsById.get(a.id)![sortBy];
                const bValue = statsById.get(b.id)![sortBy];
                if (!Number.isFinite(aValue)) return Number.isFinite(bValue) ? 1 : a.indexPosition - b.indexPosition;
                if (!Number.isFinite(bValue)) return -1;
                return bValue - aValue || a.indexPosition - b.indexPosition;
            });
    }, [sortBy, statsById]);

    const dpsRanksById = useMemo(
        () => sortBy === "dps"
            ? new Map(sortedMonsters.map((monster, index) => [monster.id, index + 1]))
            : undefined,
        [sortBy, sortedMonsters],
    );

    const filteredMonsters = useMemo(() => {
        const normalizedSearch = search.trim().toLowerCase();

        return sortedMonsters
            .filter((monster) => {
                const exclusiveTraits = getMonsterExclusiveTraits(monster.id);
                if (normalizedSearch && !monster.name.toLowerCase().includes(normalizedSearch) &&
                    !exclusiveTraits.some((trait) => trait.name.toLowerCase().includes(normalizedSearch)) &&
                    !(normalizedSearch === "exclusive" && exclusiveTraits.length > 0)) return false;
                if (rarity !== "All" && monster.rarity !== rarity) return false;
                if (element !== "All" && monster.element !== element) return false;
                if (sourceType === "New" ? !isNewMonster(monster.id) : sourceType !== "All" && !monster.sources.some((source) => source.type === sourceType)) return false;
                if (location !== "All" && !monster.sources.some((source) => source.location === location)) return false;
                if (obtainability === "obtainable" && !isObtainable(monster)) return false;
                if (obtainability === "unobtainable" && isObtainable(monster)) return false;
                if (passiveFilter === "none" && getMonsterPassiveIds(monster).length > 0) return false;
                if (
                    passiveFilter !== "all" &&
                    passiveFilter !== "none" &&
                    !getMonsterPassiveIds(monster).includes(passiveFilter)
                ) {
                    return false;
                }
                if (exclusiveTraitFilter === "has" && exclusiveTraits.length === 0) return false;
                if (exclusiveTraitFilter === "none" && exclusiveTraits.length !== 0) return false;
                if (exclusiveTraitFilter !== "all" && exclusiveTraitFilter !== "has" && exclusiveTraitFilter !== "none" &&
                    !exclusiveTraits.some((trait) => trait.id === exclusiveTraitFilter)) return false;
                if (skillEffectFilter !== "all" && !monsterHasSkillEffect(monster, skillEffectFilter)) return false;
                if (!matchesEvolutionFilter(monster, evolutionFilter)) return false;
                return true;
            });
    }, [search, rarity, element, sourceType, location, obtainability, passiveFilter, exclusiveTraitFilter, skillEffectFilter, evolutionFilter, sortedMonsters]);

    useEffect(() => {
        const frame = requestAnimationFrame(() => setVisibleMonsterCount(30));
        return () => cancelAnimationFrame(frame);
    }, [search, rarity, element, sourceType, location, obtainability, passiveFilter, exclusiveTraitFilter, skillEffectFilter, evolutionFilter, sortBy, statsById]);

    useEffect(() => {
        const target = loadMoreRef.current;
        if (!target || visibleMonsterCount >= filteredMonsters.length) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    setVisibleMonsterCount((count) => Math.min(count + 30, filteredMonsters.length));
                }
            },
            { rootMargin: "700px 0px" },
        );

        observer.observe(target);
        return () => observer.disconnect();
    }, [filteredMonsters.length, visibleMonsterCount]);

    const selectedMonster = selectedId
        ? GENERATED_MONSTERS.find((monster) => monster.id === selectedId) ?? null
        : null;
    const activeFilterCount = [
        search.trim() !== "",
        rarity !== "All",
        element !== "All",
        sourceType !== "All",
        location !== "All",
        obtainability !== "all",
        passiveFilter !== "all",
        exclusiveTraitFilter !== "all",
        skillEffectFilter !== "all",
        evolutionFilter !== "all",
        sortBy !== "index",
    ].filter(Boolean).length;

    return (
        <main className={`${styles.pageSurface} min-h-screen text-white`}>
            <div className={TOOL_PAGE_CONTAINER}>
                <div className="mb-4">
                    <PageHeading title="Monster Database" image="/icons/monster-database.png" aside={<span>{filteredMonsters.length} / {GENERATED_MONSTERS.length} monsters</span>}>Discover every monster and explore its <span className="text-[#69dfaa]">skills, stats, and locations.</span></PageHeading>
                </div>

                <section aria-label="Database stat settings" className={styles.settingsPanel}>
                    <div className={styles.settingsControls}>
                        <button
                            type="button"
                            aria-pressed={maxStats}
                            onClick={() => setMaxStats(value => !value)}
                            className={`${styles.settingControl} ${maxStats ? styles.maxActive : ""}`}
                        >
                            <DatabaseUiIcon name="medal" className={styles.medalIcon} />
                            <span>Max stats</span>
                            <span className={`${styles.toggle} ${maxStats ? styles.toggleBlue : ""}`}>
                                <span>{maxStats ? "On" : "Off"}</span>
                                <span className={styles.toggleThumb} />
                            </span>
                        </button>
                        <label className={styles.settingControl}>
                            <DatabaseUiIcon name="dna" className={styles.mutationIcon} />
                            <span>Mutations</span>
                            <select
                                aria-label="Max stat mutations"
                                value={mutationMode}
                                onChange={event => setMutationMode(event.target.value as "normal" | "x")}
                                className={styles.mutationSelect}
                            >
                                <option value="normal">All normal</option>
                                <option value="x">All X</option>
                            </select>
                        </label>
                        <button
                            type="button"
                            aria-pressed={includeAccount}
                            onClick={() => setIncludeAccount(value => !value)}
                            className={`${styles.settingControl} ${includeAccount ? styles.accountActive : ""}`}
                        >
                            <DatabaseUiIcon name="bars" className={styles.accountIcon} />
                            <span>Account multipliers</span>
                            <span className={`${styles.toggle} ${includeAccount ? styles.toggleGreen : ""}`}>
                                <span>{includeAccount ? "On" : "Off"}</span>
                                <span className={styles.toggleThumb} />
                            </span>
                        </button>
                    </div>
                    <p className={styles.presetDescription}>{presetDescription}</p>
                    {includeAccount && <AccountMultipliers build={accountBuild} onBuildChangeAction={setAccountBuild} />}
                </section>

                <div className="sticky top-0 z-30 -mx-4 mt-4 border-y border-[#293443] bg-[#0d131d]/95 px-4 py-3 backdrop-blur md:hidden">
                    <div className="flex gap-2">
                        <label className="relative min-w-0 flex-1">
                            <span className="sr-only">Search monsters</span>
                            <input
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search monsters..."
                                className="h-11 w-full rounded-lg border border-[#344050] bg-[#111925] px-3 text-sm text-white outline-none placeholder:text-[#566376] focus:border-[#7182ff]"
                            />
                        </label>
                        <button
                            type="button"
                            onClick={() => setFiltersOpen(true)}
                            className="relative flex h-11 shrink-0 items-center gap-2 rounded-lg border border-[#46546a] bg-[#151e2b] px-3 text-xs font-bold text-[#dbe2ee] transition active:scale-[0.98]"
                            aria-label={`Open filters${activeFilterCount ? `, ${activeFilterCount} active` : ""}`}
                        >
                            <span aria-hidden="true">☰</span>
                            Filters
                            {activeFilterCount ? (
                                <span className="grid size-5 place-items-center rounded-full bg-[#7182ff] text-[10px] text-white">
                                    {activeFilterCount}
                                </span>
                            ) : null}
                        </button>
                    </div>
                </div>

                {filtersOpen ? (
                    <button
                        type="button"
                        aria-label="Close filters"
                        onClick={() => setFiltersOpen(false)}
                        className="fixed inset-0 z-40 bg-black/70 backdrop-blur-[2px] md:hidden"
                    />
                ) : null}

                <section className={`${filtersOpen ? "fixed" : "hidden"} ${styles.filterPanel} bottom-0 right-0 top-0 z-50 w-[min(360px,calc(100vw-24px))] overflow-y-auto border-l border-[#344050] bg-[#111925] p-4 shadow-[-18px_0_50px_rgba(0,0,0,0.5)] md:static md:mt-5 md:block md:w-auto md:overflow-visible md:rounded-xl md:p-4 md:shadow-none`}>
                    <div className="mb-4 flex items-center justify-between md:hidden">
                        <div>
                            <p className="text-base font-black text-white">Filters & Sorting</p>
                            <p className="mt-0.5 text-[10px] font-semibold text-[#7f8b9e]">{filteredMonsters.length} monsters shown</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setFiltersOpen(false)}
                            aria-label="Close filters"
                            className="grid size-10 place-items-center rounded-full border border-[#46546a] bg-[#0d141e] text-2xl leading-none text-white"
                        >
                            ×
                        </button>
                    </div>
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-[minmax(235px,1.5fr)_repeat(10,minmax(100px,0.7fr))]">
                        <label className={`${styles.filterField} hidden md:grid`}>
                            <span className={styles.filterLabel}><DatabaseUiIcon name="search" />Search Monsters</span>
                            <input
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search monsters..."
                                className={styles.filterSelect}
                            />
                        </label>

                        <FilterSelect label="Rarity" value={rarity} onChange={(value) => setRarity(value as typeof rarity)}>
                            {rarities.map((value) => <option key={value}>{value}</option>)}
                        </FilterSelect>

                        <FilterSelect label="Element" value={element} onChange={(value) => setElement(value as typeof element)}>
                            {elements.map((value) => <option key={value}>{value}</option>)}
                        </FilterSelect>

                        <FilterSelect label="Source Type" value={sourceType} onChange={setSourceType}>
                            <option value="All">All</option>
                            {NEW_MONSTER_IDS.length > 0 && <option value="New">New</option>}
                            {sourceTypes.map((value) => (
                                <option key={value} value={value}>{value}</option>
                            ))}
                        </FilterSelect>

                        <FilterSelect label="Island" value={location} onChange={setLocation}>
                            <option value="All">All</option>
                            {locations.map((value) => (
                                <option key={value} value={value}>{value}</option>
                            ))}
                        </FilterSelect>

                        <FilterSelect label="Obtainability" value={obtainability} onChange={(value) => setObtainability(value as ObtainabilityFilter)}>
                            <option value="all">All</option>
                            <option value="obtainable">Obtainable</option>
                            <option value="unobtainable">Unobtainable</option>
                        </FilterSelect>

                        <FilterSelect label="Passive" value={passiveFilter} onChange={(value) => setPassiveFilter(value as PassiveFilter)}>
                            <option value="all">All Passives</option>
                            <option value="none">No Passive</option>
                            {passiveOptions.map((passive) => (
                                <option key={passive.id} value={passive.id}>
                                    {getPassiveUiName(passive)}
                                </option>
                            ))}
                        </FilterSelect>

                        <FilterSelect label="Exclusive Trait" value={exclusiveTraitFilter} onChange={setExclusiveTraitFilter}>
                            <option value="all">All Traits</option>
                            <option value="has">Has Exclusive</option>
                            <option value="none">No Exclusive</option>
                            {TRAITS.filter((trait) => (trait.exclusiveSourceIds?.length ?? 0) > 0).map((trait) => (
                                <option key={trait.id} value={trait.id}>{trait.name}</option>
                            ))}
                        </FilterSelect>

                        <FilterSelect
                            label="Skill Effect"
                            value={skillEffectFilter}
                            onChange={(value) => setSkillEffectFilter(value as SkillEffectFilter)}
                        >
                            <option value="all">All Effects</option>
                            {databaseSkillEffectOptions.map(([value, details]) => (
                                <option key={value} value={value}>
                                    {details.label}
                                </option>
                            ))}
                        </FilterSelect>

                        <FilterSelect
                            label="Evolution"
                            value={evolutionFilter}
                            onChange={(value) => setEvolutionFilter(value as EvolutionFilter)}
                        >
                            <option value="all">All Monsters</option>
                            <option value="can-evolve">Can Evolve</option>
                            <option value="evolved">Evolved Forms</option>
                            <option value="no-evolution">No Evolution</option>
                        </FilterSelect>

                        <FilterSelect label="Sort" value={sortBy} onChange={(value) => setSortBy(value as SortKey)}>
                            <option value="index">Index</option>
                            <option value="dps">DPS</option>
                            <option value="damage">Damage</option>
                            <option value="health">Health</option>
                        </FilterSelect>
                    </div>

                    {sortBy !== "index" ? (
                        <div className={styles.comparisonGrid}>
                            <div className={styles.passiveCompare}>
                                <div className={styles.sectionHeading}>
                                    <DatabaseUiIcon name="swords" className={styles.headingIcon} />
                                    <div>
                                        <p className={styles.sectionTitle}>Passive Comparison</p>
                                        <p className={styles.sectionDescription}>Choose which self passives count toward {sortBy.toUpperCase()} ranking.</p>
                                    </div>
                                </div>
                                <div className={styles.passiveButtons}>
                                    <button
                                        type="button"
                                        onClick={() => setPassiveCompareMode("none")}
                                        aria-pressed={passiveCompareMode === "none"}
                                        className={`${styles.passiveButton} ${passiveCompareMode === "none" ? styles.passiveSelected : ""}`}
                                        title="Ignore self passives; selected team passives still apply"
                                    >No Passives</button>
                                    <button
                                        type="button"
                                        onClick={() => setPassiveCompareMode("always")}
                                        aria-pressed={passiveCompareMode === "always"}
                                        className={`${styles.passiveButton} ${passiveCompareMode === "always" ? styles.passiveSelected : ""}`}
                                        title="Include non-conditional / always-active self passives"
                                    >Non-Conditional</button>
                                    <button
                                        type="button"
                                        onClick={() => setPassiveCompareMode("conditional")}
                                        aria-pressed={passiveCompareMode === "conditional"}
                                        className={`${styles.passiveButton} ${passiveCompareMode === "conditional" ? styles.passiveSelected : ""}`}
                                        title="Include always-active self passives plus conditional effects such as Vital Surge and Crimson Siphon"
                                    >Conditional</button>
                                </div>
                            </div>
                            <div className={styles.evolutionColumn}>
                                <DatabaseEvolutionMultiplierEditor
                                    value={evolutionPercent}
                                    onChange={setEvolutionPercent}
                                    sortBy={sortBy}
                                />
                            </div>
                            <div className={styles.teamRow}>
                                <div className={styles.teamButtonsSection}>
                                    <div className={styles.teamHeading}>
                                        <DatabaseUiIcon name="users" className={styles.headingIcon} />
                                        <p className={styles.sectionTitle}>Team Passives</p>
                                    </div>
                                    <div className={styles.teamButtons}>
                                        {DATABASE_TEAM_PASSIVES.map(passive => {
                                            const active = teamPassives.includes(passive.id);
                                            return <button
                                                key={passive.id}
                                                type="button"
                                                aria-pressed={active}
                                                onClick={() => setTeamPassives(current => active ? current.filter(id => id !== passive.id) : [...current, passive.id])}
                                                title={`${passive.bonus} ${passive.name} from a teammate. Does not stack with the same self passive.`}
                                                className={`${styles.teamButton} ${active ? styles.teamSelected : ""}`}
                                            >
                                                <img src={assetPath(passive.icon)} alt="" className="size-5 shrink-0 object-contain" />
                                                <span>{passive.name} <span className="whitespace-nowrap">{passive.bonus}</span></span>
                                            </button>;
                                        })}
                                    </div>
                                </div>
                                <div className={styles.teamHelp}>
                                    <DatabaseUiIcon name="info" className={styles.helpIcon} />
                                    <div>
                                        <p>Apply either or both to every monster. Duplicate self and team passives count once. Team passives remain active with No Passives selected.</p>
                                        <p>Conditional includes supported self conditions such as Vital Surge. Boss, Rift, Spire, and Dungeon context passives remain excluded.</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : null}

                    <div className="sticky bottom-0 -mx-4 mt-5 flex gap-2 border-t border-[#293443] bg-[#111925] px-4 py-3 md:hidden">
                        <button
                            type="button"
                            onClick={() => {
                                setSearch("");
                                setRarity("All");
                                setElement("All");
                                setSourceType("All");
                                setLocation("All");
                                setObtainability("all");
                                setPassiveFilter("all");
                                setExclusiveTraitFilter("all");
                                setSkillEffectFilter("all");
                                setEvolutionFilter("all");
                                setSortBy("index");
                                setEvolutionPercent(MIN_EVOLUTION_PERCENT);
                                setPassiveCompareMode("always");
                                setTeamPassives([]);
                                setMaxStats(false);
                                setMutationMode("normal");
                                setIncludeAccount(false);
                            }}
                            className="h-11 flex-1 rounded-lg border border-[#46546a] bg-[#141c28] text-xs font-bold text-[#aeb9cb]"
                        >
                            Clear All
                        </button>
                        <button
                            type="button"
                            onClick={() => setFiltersOpen(false)}
                            className="h-11 flex-[1.35] rounded-lg bg-[#7182ff] text-xs font-black text-white shadow-[0_8px_24px_rgba(113,130,255,0.25)]"
                        >
                            Show {filteredMonsters.length} Monsters
                        </button>
                    </div>
                </section>

                <div className={`mt-5 ${selectedMonster ? "xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(460px,500px)] xl:items-start xl:gap-5" : ""}`}>
                    <section className="min-w-0">
                        {filteredMonsters.length ? (
                            <div className={`grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 ${selectedMonster ? "2xl:grid-cols-4" : "xl:grid-cols-4 2xl:grid-cols-5"}`}>
                                {filteredMonsters.slice(0, visibleMonsterCount).map((monster, index) => (
                                    <MonsterCard
                                        key={monster.id}
                                        monster={monster}
                                        rank={dpsRanksById?.get(monster.id) ?? index + 1}
                                        selected={selectedMonster?.id === monster.id}
                                        onSelect={() => {
                                            setFiltersOpen(false);
                                            setSelectedId(monster.id);
                                        }}
                                        comparisonStats={statsById.get(monster.id)!}
                                        presetDescription={presetDescription}
                                        sortBy={sortBy}
                                        eagerImage={index < 8}
                                    />
                                ))}
                                {visibleMonsterCount < filteredMonsters.length && (
                                    <div ref={loadMoreRef} className="col-span-full py-5 text-center text-xs text-[#69768a]">
                                        Loading more monsters…
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="grid min-h-64 place-items-center rounded-xl border border-dashed border-[#344050] bg-[#111925] p-8 text-center">
                                <div>
                                    <p className="font-bold text-[#c8d1df]">No monsters match those filters.</p>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearch("");
                                            setRarity("All");
                                            setElement("All");
                                            setSourceType("All");
                                            setLocation("All");
                                            setObtainability("all");
                                            setPassiveFilter("all");
                                            setExclusiveTraitFilter("all");
                                            setSkillEffectFilter("all");
                                            setEvolutionFilter("all");
                                            setEvolutionPercent(MIN_EVOLUTION_PERCENT);
                                        }}
                                        className="mt-3 text-xs font-bold text-[#7182ff] hover:text-[#9aa7ff]"
                                    >
                                        Clear filters
                                    </button>
                                </div>
                            </div>
                        )}
                    </section>

                    {selectedMonster ? (
                        <aside
                            ref={inspectorShellRef}
                            className="sticky top-4 hidden min-w-0 rounded-2xl shadow-[-14px_0_36px_rgba(0,0,0,0.3)] xl:block"
                        >
                            <div
                                ref={inspectorRef}
                                className="overflow-y-auto overscroll-contain rounded-2xl"
                                style={{ maxHeight: inspectorMaxHeight ? `${inspectorMaxHeight}px` : "calc(100vh - 2rem)" }}
                            >
                                <div className="pointer-events-none sticky top-3 z-20 flex h-0 justify-end pr-3">
                                    <button
                                        type="button"
                                        aria-label="Close monster inspector"
                                        onClick={() => setSelectedId("")}
                                        className="pointer-events-auto grid size-9 place-items-center rounded-full border border-[#59677a] bg-[#0b111a]/95 text-xl font-bold leading-none text-white shadow-lg transition hover:border-[#7182ff] hover:bg-[#182235] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7182ff]"
                                    >
                                        ×
                                    </button>
                                </div>
                                <DetailPanel
                                    key={selectedMonster.id}
                                    monster={selectedMonster}
                                    comparisonStats={statsById.get(selectedMonster.id)!}
                                    presetDescription={presetDescription}
                                    onMonsterSelect={setSelectedId}
                                    sortBy={sortBy}
                                    desktopInspector
                                />
                            </div>
                        </aside>
                    ) : null}
                </div>
            </div>

            {selectedMonster ? (
                <div className="fixed inset-0 z-[99] xl:hidden" role="presentation">
                    <button
                        type="button"
                        aria-label="Close monster details"
                        className="absolute inset-0 h-full w-full cursor-default bg-black/70 backdrop-blur-[2px]"
                        onClick={() => setSelectedId("")}
                    />
                    <div
                        ref={drawerRef}
                        role="dialog"
                        aria-modal="true"
                        aria-label={`${selectedMonster.name} details`}
                        className="fixed bottom-4 right-4 top-4 z-[100] w-[min(430px,calc(100vw-32px))] overflow-y-auto overscroll-contain rounded-2xl shadow-[-18px_0_50px_rgba(0,0,0,0.45)]"
                    >
                        <div className="pointer-events-none sticky top-3 z-20 flex h-0 justify-end pr-3">
                            <button
                                type="button"
                                aria-label="Close monster details"
                                onClick={() => setSelectedId("")}
                                className="pointer-events-auto grid size-10 place-items-center rounded-full border border-[#59677a] bg-[#0b111a]/95 text-2xl font-bold leading-none text-white shadow-lg transition hover:border-[#7182ff] hover:bg-[#182235] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7182ff]"
                            >
                                ×
                            </button>
                        </div>
                        <DetailPanel
                            key={selectedMonster.id}
                            monster={selectedMonster}
                            comparisonStats={statsById.get(selectedMonster.id)!}
                                    presetDescription={presetDescription}
                            onMonsterSelect={setSelectedId}
                            sortBy={sortBy}
                        />
                    </div>
                </div>
            ) : null}
        </main>
    );
}
