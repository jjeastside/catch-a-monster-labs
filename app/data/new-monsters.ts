// Discovery groups for the two latest game updates; actual sources stay unchanged.
export const NEW_MONSTER_GROUPS = [
    { version: "0.59", date: "November 27, 2026", monsterIds: ["tidewisp", "tempestrum"] },
    { version: "0.58", date: "November 20, 2026", monsterIds: ["rookshade", "territor", "cryotor", "cinderor"] },
] as const;
export const NEW_MONSTER_IDS: readonly string[] = NEW_MONSTER_GROUPS.flatMap(group => [...group.monsterIds]);
export const NEW_MONSTERS_DATABASE_HREF = "/monster-database/?source=new";

export function isNewMonster(id: string): boolean {
    return NEW_MONSTER_IDS.some(candidate => candidate === id);
}

/** Read the actual URL after hydration, including on static GitHub Pages exports. */
export function getDatabaseSourceFilter(search: string): "New" | "All" {
    return new URLSearchParams(search).get("source")?.toLowerCase() === "new" ? "New" : "All";
}
