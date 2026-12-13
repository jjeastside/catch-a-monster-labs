// Featured monsters for the latest game update.
export const NEW_MONSTER_IDS: readonly string[] = ["solarius", "arborwarden", "emberwarden", "rimewarden"];
export const NEW_MONSTERS_DATABASE_HREF = "/monster-database/?source=new";

export function isNewMonster(id: string): boolean {
    return NEW_MONSTER_IDS.some(candidate => candidate === id);
}

/** Read the actual URL after hydration, including on static GitHub Pages exports. */
export function getDatabaseSourceFilter(search: string): "New" | "All" {
    return new URLSearchParams(search).get("source")?.toLowerCase() === "new" ? "New" : "All";
}
