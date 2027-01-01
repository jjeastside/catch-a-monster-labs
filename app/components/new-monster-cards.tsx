"use client";

import Image from "next/image";
import Link from "next/link";
import { NEW_MONSTERS_DATABASE_HREF } from "../data/new-monsters";
import { assetPath } from "../lib/asset-path";
import { useCombatMode } from "../lib/combat-mode";
import type { getFeaturedMonsters } from "../lib/featured-monsters";

type Props = { monsters: ReturnType<typeof getFeaturedMonsters>; total: number };

export function NewMonsterCards({ monsters, total }: Props) {
    const [mode] = useCombatMode();
    if (!monsters.length) return null;

    return (
        <section aria-labelledby="new-monsters-title" className="min-w-0 border-t border-[#214467] pt-4 xl:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 id="new-monsters-title" className="text-base font-black text-white">New Monsters</h3>
                    <p className="text-xs text-[#a8c6e5]">
                        {mode === "pvp" ? "PvP" : "PvE"} ranks among all {total} monsters · E rank, level 1 · 100% EM
                    </p>
                </div>
                <a href={assetPath(NEW_MONSTERS_DATABASE_HREF)} className="text-xs font-bold text-[#66d3ff] hover:underline">
                    View in Monster Database <span aria-hidden="true">→</span>
                </a>
            </div>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
                {monsters.map(monster => (
                    <Link key={monster.id} href={`/monster-database/${monster.id}`}
                        className="@container grid min-w-0 rounded-xl border border-[#295379] bg-[#07172d]/90 p-3 transition hover:border-[#60c8ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#60c8ff]">
                        <div className="grid grid-cols-[auto_1fr] items-center gap-3 @min-[26rem]:grid-cols-[auto_1fr_auto] @min-[32rem]:gap-5">
                            <div className="grid size-20 place-items-center rounded-lg bg-[#102b43] @min-[26rem]:size-28">
                                {monster.image && <Image src={assetPath(monster.image)} width={112} height={112} alt="" unoptimized className="size-full object-contain" />}
                            </div>
                            <div>
                                <h4 className="font-black text-white @min-[30rem]:text-lg">{monster.name}</h4>
                                <p className="mt-1 text-xs text-[#bcd0e5]">{monster.rarity} · {monster.element}</p>
                                <p className="mt-1 text-xs text-[#90afd2]">Index {monster.indexPosition}</p>
                            </div>
                            <dl className="col-span-2 grid grid-cols-2 gap-2 @min-[26rem]:col-span-1 @min-[26rem]:grid-cols-1 @min-[26rem]:w-44 @min-[34rem]:w-56">
                                {(["dps", "health"] as const).map(key => {
                                    const stat = monster[mode][key];
                                    const dps = key === "dps";
                                    return (
                                        <div key={key} className="flex flex-col gap-1 rounded-lg border border-[#254a6a] bg-[#0a2035] px-2.5 py-2 text-xs font-bold tabular-nums @min-[21rem]:flex-row @min-[21rem]:items-center @min-[21rem]:justify-between">
                                            <dt className="flex items-center gap-1.5 text-[#bcd0e5]">
                                                <Image src={assetPath(dps ? "/icons/dps.png" : "/account-icons/health.png")} width={16} height={16} unoptimized alt="" />
                                                {dps ? "DPS" : "HP"}
                                            </dt>
                                            <dd className="flex items-center justify-between gap-2 text-white">
                                                {stat?.value ?? "—"}
                                                {stat && <span className={dps ? "text-[#ffbc72]" : "text-[#71e49a]"}>#{stat.rank}</span>}
                                            </dd>
                                        </div>
                                    );
                                })}
                            </dl>
                        </div>
                    </Link>
                ))}
            </div>
        </section>
    );
}
