import { GENERATED_MONSTERS } from "../data/generated/monsters";
import { isNewMonster } from "../data/new-monsters";
import { MIN_EVOLUTION_PERCENT } from "./calculations/evolution";
import { getDatabaseStats } from "./database-stats";
import { compactNumber, sortDatabaseMonsters } from "./database-rankings";

// Run during static export so the homepage only ships the featured results.
function getReferenceRanks(mode: "pve" | "pvp") {
    const stats = new Map(GENERATED_MONSTERS.map(monster => [
        monster.id,
        getDatabaseStats(monster, MIN_EVOLUTION_PERCENT, "always", mode, {
            maxStats: false, mutationMode: "normal",
        }),
    ]));
    function ranks(key: "dps" | "health") {
        return new Map(sortDatabaseMonsters(GENERATED_MONSTERS, stats, key).map(({ id }, index) => {
            const value = stats.get(id)![key];
            return [id, Number.isFinite(value) ? { rank: index + 1, value: compactNumber(value) } : null];
        }));
    }
    const dps = ranks("dps");
    const health = ranks("health");
    return (id: string) => ({ dps: dps.get(id)!, health: health.get(id)! });
}

export function getFeaturedMonsters() {
    const pve = getReferenceRanks("pve");
    const pvp = getReferenceRanks("pvp");
    return GENERATED_MONSTERS.filter(monster => isNewMonster(monster.id))
        .map(({ id, name, image, rarity, element, indexPosition }) => ({
            id, name, image, rarity, element, indexPosition, pve: pve(id), pvp: pvp(id),
        }));
}
