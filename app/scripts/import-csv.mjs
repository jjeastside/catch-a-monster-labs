import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const sourceDir = path.join(root, "data-source");
const outputDir = path.join(root, "data", "generated");

export function parseCsv(fileName) {
    const input = fs
        .readFileSync(path.join(sourceDir, fileName), "utf8")
        .replace(/^\uFEFF/, "");

    const rows = [];
    let row = [];
    let field = "";
    let quoted = false;

    for (let i = 0; i < input.length; i += 1) {
        const character = input[i];

        if (quoted) {
            if (
                character === '"' &&
                input[i + 1] === '"'
            ) {
                field += '"';
                i += 1;
            } else if (character === '"') {
                quoted = false;
            } else {
                field += character;
            }
        } else if (character === '"') {
            quoted = true;
        } else if (character === ",") {
            row.push(field);
            field = "";
        } else if (character === "\n") {
            row.push(field.replace(/\r$/, ""));
            rows.push(row);
            row = [];
            field = "";
        } else {
            field += character;
        }
    }

    if (field || row.length) {
        row.push(field.replace(/\r$/, ""));
        rows.push(row);
    }

    const headers = rows.shift();

    return rows
        .filter((values) => values.some(Boolean))
        .map((values) =>
            Object.fromEntries(
                headers.map((header, index) => [
                    header,
                    values[index] ?? "",
                ]),
            ),
        );
}

function number(value, fallback = null) {
    if (value === "") {
        return fallback;
    }

    const parsed = Number(value);

    if (!Number.isFinite(parsed)) {
        throw new Error(`Invalid number: ${value}`);
    }

    return parsed;
}

function titleCase(value) {
    return value
        ? value[0].toUpperCase() +
        value.slice(1).toLowerCase()
        : value;
}

function slug(value) {
    return String(value ?? "")
        .trim()
        .toLowerCase()
        .replace(/['’]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

function splitLines(value) {
    return String(value ?? "")
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);
}

function splitPipeLine(line, maximumFields, context) {
    const fields = line
        .split("|")
        .map((field) => field.trim());

    if (fields.length > maximumFields) {
        throw new Error(
            `${context} has ${fields.length} pipe fields; expected at most ${maximumFields}: ${line}`,
        );
    }

    return fields;
}

const passiveIdsByName = {
    "Crimson Siphon": "crimsonSiphon",
    "Vital Surge": "vitalSurge",
    "Critical Chance": "criticalChance",
    "Critical Damage": "criticalDamage",
    "Hard Carapace": "hardCarapace",
    "Sacred Beetle": "sacredBeetle",
    "Fortune Spirit": "fortuneSpirit",
    "Marigon Fortune Spirit": "marigonFortuneSpirit",
    "Mentor Spirit": "mentorSpirit",
    "Capturer's Boon": "captureBoon",
    "Capture's Boon": "captureBoon",
    "Boss Slayer": "bossSlayer",
    "Boss Resistance": "bossResistance",
    "Spire Dominance": "spireDominance",
    "Spire Guard": "spireGuard",
    "Rift Dominance": "riftDominance",
    "Rift Guard": "riftGuard",
    "Trial Power": "trialPower",
    "Dungeon Guard": "dungeonGuard",
    "Last Blessing": "lastBlessing",
    "Potential Seeker": "potentialSeeker",
    "Dragon's Curse": "dragonsCurse",
    "Mutation Catalyst": "mutationCatalyst",
};

function parseDamageInstances(value, skillId) {
    const instances = [
        ...value.matchAll(
            /multiplier:\s*(-?\d+(?:\.\d+)?),\s*hits:\s*(\d+)/g,
        ),
    ].map((match) => ({
        multiplier: Number(match[1]),
        hits: Number(match[2]),
    }));

    if (
        value.trim() !== "[]" &&
        instances.length === 0
    ) {
        throw new Error(
            `Could not parse damageInstances for ${skillId}`,
        );
    }

    return instances;
}

function parseDamageIncreaseEffects(notes) {
    const effects = [];
    const isRandomOutcome = /chance for one of the following to activate/i.test(notes);
    const matches = notes.matchAll(
        /(\d+(?:\.\d+)?)%\s+(self|team)\s+damage\s+for\s+(\d+(?:\.\d+)?)\s*(?:secs?|seconds?)/gi,
    );

    for (const match of matches) {
        effects.push({
            type: "damageIncrease",
            target: match[2].toLowerCase() === "team" ? "Team" : "Self",
            amountPercent: Number(match[1]),
            durationSeconds: Number(match[3]),
            ...(isRandomOutcome
                ? { condition: "Random Egg Blast result" }
                : {}),
        });
    }

    // Joker's Trick omits the target in its source description. The positive
    // Red Card result is a temporary self buff; the Black Card penalty will be
    // handled with Damage Decrease.
    if (/red card:/i.test(notes)) {
        const redCard = notes.match(
            /red card:\s*;?\s*(\d+(?:\.\d+)?)%\s+damage\s+for\s+(\d+(?:\.\d+)?)\s*(?:secs?|seconds?)/i,
        );

        if (redCard) {
            effects.push({
                type: "damageIncrease",
                target: "Self",
                amountPercent: Number(redCard[1]),
                durationSeconds: Number(redCard[2]),
                condition: "Red Card result",
            });
        }
    }

    return effects;
}

function parseVulnerabilityEffects(notes) {
    const effects = [];

    for (const match of notes.matchAll(
        /vulnerability\s*\((\d+(?:\.\d+)?)%\)\s*incoming damage\s*for\s*(\d+(?:\.\d+)?)\s*(?:secs?|seconds?)/gi,
    )) {
        effects.push({
            type: "vulnerability",
            target: "Enemy",
            amountPercent: Number(match[1]),
            durationSeconds: Number(match[2]),
        });
    }

    for (const match of notes.matchAll(
        /(\d+(?:\.\d+)?)%\s+vulnerability\s+on\s+(self|enemy)\s+for\s+(\d+(?:\.\d+)?)\s*(?:secs?|seconds?)/gi,
    )) {
        effects.push({
            type: "vulnerability",
            target: match[2].toLowerCase() === "self" ? "Self" : "Enemy",
            amountPercent: Number(match[1]),
            durationSeconds: Number(match[3]),
            ...(/chance for one of the following to activate/i.test(notes)
                ? { condition: "Random Egg Blast result" }
                : {}),
        });
    }

    return effects;
}

function parseDamageDecreaseEffects(notes) {
    const effects = [];
    const variableRange = notes.match(
        /-(\d+(?:\.\d+)?)%\s+to\s+-(\d+(?:\.\d+)?)%\s+damage(?:\s+(?:for\s+)?(\d+(?:\.\d+)?)\s*(?:s|secs?|seconds?))?/i,
    );

    if (variableRange) {
        effects.push({
            type: "damageDecrease",
            target: "Enemy",
            amountPercent: Number(variableRange[1]),
            maxAmountPercent: Number(variableRange[2]),
            durationSeconds: variableRange[3] !== undefined
                ? Number(variableRange[3])
                : 2,
        });
        return effects;
    }

    for (const match of notes.matchAll(
        /(\d+(?:\.\d+)?)%\s+decreased damage(?:\s+for\s+(\d+(?:\.\d+)?)\s*(?:secs?|seconds?))?/gi,
    )) {
        effects.push({
            type: "damageDecrease",
            target: "Enemy",
            amountPercent: Number(match[1]),
            durationSeconds: match[2] !== undefined ? Number(match[2]) : 2,
        });
    }

    const blackCard = notes.match(
        /black card:\s*;?\s*-(\d+(?:\.\d+)?)%\s+damage(?:\s+for\s+(\d+(?:\.\d+)?)\s*(?:secs?|seconds?))?/i,
    );
    if (blackCard) {
        effects.push({
            type: "damageDecrease",
            target: "Enemy",
            amountPercent: Number(blackCard[1]),
            durationSeconds: blackCard[2] !== undefined ? Number(blackCard[2]) : 2,
            condition: "Black Card result",
        });
    }

    if (!blackCard) {
        for (const match of notes.matchAll(
            /-(\d+(?:\.\d+)?)%\s+damage(?:\s+(?:for\s+)?(\d+(?:\.\d+)?)\s*(?:s|secs?|seconds?))?/gi,
        )) {
            effects.push({
                type: "damageDecrease",
                target: "Enemy",
                amountPercent: Number(match[1]),
                durationSeconds: match[2] !== undefined ? Number(match[2]) : 2,
            });
        }
    }

    return effects;
}

function parseDamageReductionEffects(notes) {
    const effects = [];

    for (const match of notes.matchAll(
        /(\d+(?:\.\d+)?)%\s+damage reduction(?:\s+(?:for\s+)?self)?(?:\s+(?:for\s+)?(\d+(?:\.\d+)?)\s*(?:secs?|seconds?))?/gi,
    )) {
        effects.push({
            type: "damageReduction",
            target: "Self",
            amountPercent: Number(match[1]),
            durationSeconds: match[2] !== undefined ? Number(match[2]) : 2,
        });
    }

    return effects;
}

function parseDamageReflectionEffects(notes) {
    const effects = [];

    for (const match of notes.matchAll(
        /(\d+(?:\.\d+)?)%\s+damage reflection(?:\s+for\s+(\d+(?:\.\d+)?)\s*(?:secs?|seconds?))?/gi,
    )) {
        effects.push({
            type: "damageReflection",
            target: "Self",
            amountPercent: Number(match[1]),
            durationSeconds: match[2] !== undefined ? Number(match[2]) : 2,
        });
    }

    return effects;
}

function parseStunEffects(notes) {
    const effects = [];

    for (const match of notes.matchAll(
        /\bstun(?:\s+for)?\s+(\d+(?:\.\d+)?)\s*(?:secs?|seconds?)\b/gi,
    )) {
        effects.push({
            type: "stun",
            target: "Enemy",
            durationSeconds: Number(match[1]),
        });
    }

    return effects;
}

function parseKnockbackEffects(notes) {
    if (!/\bknockback\b/i.test(notes)) {
        return [];
    }

    return [{
        type: "knockback",
        target: "Enemy",
    }];
}

function parseTauntEffects(notes) {
    const tauntIndex = notes.search(/\btaunt\b/i);

    if (tauntIndex === -1) {
        return [];
    }

    const allyEffectsIndex = notes.search(/\bally effects:/i);
    const duration = notes.match(
        /\btaunt(?:\s+for)?\s+(\d+(?:\.\d+)?)\s*(?:s|secs?|seconds?)\b/i,
    );

    return [{
        type: "taunt",
        target: allyEffectsIndex !== -1 && allyEffectsIndex < tauntIndex
            ? "Self"
            : "Enemy",
        durationSeconds: duration ? Number(duration[1]) : 2,
    }];
}

function parsePoisonEffects(notes) {
    if (!/\bpoison\b/i.test(notes)) {
        return [];
    }

    const explicitStacks = notes.match(/(\d+(?:\.\d+)?)\s+stacks?\s+of\s+poison/i);
    const orbCount = notes.match(/cast\s+(\w+)\s+poison\s+orbs?/i);
    const numberWords = new Map([
        ["one", 1],
        ["two", 2],
        ["three", 3],
        ["four", 4],
        ["five", 5],
    ]);
    const stacks = explicitStacks
        ? Number(explicitStacks[1])
        : orbCount
            ? (Number(orbCount[1]) || numberWords.get(orbCount[1].toLowerCase()) || 1)
            : 1;
    const damage = notes.match(/poison\s+deals\s+(\d+(?:\.\d+)?)%\s+of\s+current\s+hp\s+per\s+second/i);
    const attackReduction = notes.match(/reduces\s+enemy\s+attack\s+by\s+(\d+(?:\.\d+)?)%/i);
    const duration = notes.match(/poison[^.;]*?for\s+(\d+(?:\.\d+)?)\s*(?:secs?|seconds?)/i);
    const maximum = notes.match(/up\s+to\s+(\d+)\s+stacks/i);

    return [{
        type: "poison",
        target: "Enemy",
        amountPercent: damage ? Number(damage[1]) : 0.4,
        durationSeconds: duration ? Number(duration[1]) : 20,
        stacks,
        maxStacks: maximum ? Number(maximum[1]) : 10,
        attackReductionPercent: attackReduction ? Number(attackReduction[1]) : 4,
    }];
}

function parseBurnEffects(notes) {
    if (!/\bburn\b/i.test(notes)) {
        return [];
    }

    const applications = notes.match(/burn\s+(\d+(?:\.\d+)?)\s+times/i);
    const damage = notes.match(/burn\s+deals\s+(\d+(?:\.\d+)?)%\s+of\s+the\s+target's\s+max\s+hp\s+per\s+second/i);
    const duration = notes.match(/for\s+(\d+(?:\.\d+)?)\s*(?:secs?|seconds?)/i);
    const maximum = notes.match(/up\s+to\s+(\d+)\s+stacks/i);

    return [{
        type: "burn",
        target: "Enemy",
        amountPercent: damage ? Number(damage[1]) : 0.5,
        durationSeconds: duration ? Number(duration[1]) : 8,
        stacks: applications ? Number(applications[1]) : 1,
        maxStacks: maximum ? Number(maximum[1]) : 10,
    }];
}

function getSupportEffectTarget(notes) {
    if (/\bself\b/i.test(notes) && !/\bteam\s+(?:heal|shield)\b/i.test(notes)) {
        return "Self";
    }

    return "Team";
}

function parseHealingEffects(notes) {
    if (!/\b(?:heal|restore)\b/i.test(notes)) {
        return [];
    }

    const effects = [];
    const target = getSupportEffectTarget(notes);

    for (const match of notes.matchAll(
        /(\d+(?:\.\d+)?)%\s+of\s+damage/gi,
    )) {
        effects.push({
            type: "healing",
            target,
            amountPercent: Number(match[1]),
            scaling: "Damage",
        });
    }

    for (const match of notes.matchAll(
        /(\d+(?:\.\d+)?)%\s+of\s+(?:(?:their|ally's)\s+)?(?:max(?:imum)?\s+)?(?:health|hp)/gi,
    )) {
        effects.push({
            type: "healing",
            target,
            amountPercent: Number(match[1]),
            scaling: "MaxHealth",
        });
    }

    for (const match of notes.matchAll(
        /(\d+(?:\.\d+)?)%\s+(self|team)\s+(?:heal|healing|restore)\b/gi,
    )) {
        effects.push({
            type: "healing",
            target: match[2].toLowerCase() === "self" ? "Self" : "Team",
            amountPercent: Number(match[1]),
        });
    }

    return effects;
}

function parseShieldEffects(notes) {
    if (!/\bshield\b/i.test(notes)) {
        return [];
    }

    const isRandomOutcome = /chance for one of the following to activate/i.test(notes);
    const effects = [];
    const supportEffectsText = notes.match(/ally effects:\s*(.*?)(?=\s+(?:enemy|self) effects:|$)/i)?.[1] ?? notes;
    const sharedDuration = supportEffectsText.match(/(?:for\s+)?(\d+(?:\.\d+)?)\s*(?:secs?|seconds?)/i);

    for (const clause of notes.split(";")) {
        if (!/\bshield\b/i.test(clause)) continue;

        const amount = clause.match(/(\d+(?:\.\d+)?)%/);
        if (!amount) continue;

        const duration = clause.match(/(?:for\s+)?(\d+(?:\.\d+)?)\s*(?:secs?|seconds?)/i);
        const chance = clause.match(/\((\d+(?:\.\d+)?)%\s*chance\)/i);

        effects.push({
            type: "shield",
            target: getSupportEffectTarget(`${notes} ${clause}`),
            amountPercent: Number(amount[1]),
            ...(/max\s*(?:health|hp)/i.test(clause) || /of\s+max\s+hp/i.test(clause)
                ? { scaling: "MaxHealth" }
                : {}),
            durationSeconds: duration
                ? Number(duration[1])
                : sharedDuration
                    ? Number(sharedDuration[1])
                    : 2,
            ...(chance ? { chancePercent: Number(chance[1]) } : {}),
            ...(isRandomOutcome ? { condition: "Random Egg Blast result" } : {}),
        });
    }

    return effects;
}

function parseSkillStatusEffects(notes) {
    const effects = [
        ...parseDamageIncreaseEffects(notes),
        ...parseVulnerabilityEffects(notes),
        ...parseDamageDecreaseEffects(notes),
        ...parseDamageReductionEffects(notes),
        ...parseDamageReflectionEffects(notes),
        ...parseStunEffects(notes),
        ...parseKnockbackEffects(notes),
        ...parseTauntEffects(notes),
        ...parsePoisonEffects(notes),
        ...parseBurnEffects(notes),
        ...parseHealingEffects(notes),
        ...parseShieldEffects(notes),
    ];

    if (!/chance for one of the following to activate/i.test(notes)) {
        return effects;
    }

    return effects.map((effect) => ({
        ...effect,
        durationSeconds: 2,
        condition: "Random Egg Blast result",
    }));
}

const passiveEffects = {
    crimsonSiphon: (healing, damage) => {
        if (healing <= 0 || damage == null || damage <= 0) {
            throw new Error("Crimson Siphon requires life steal and conditional damage percentages.");
        }
        return [
            { stat: "lifeSteal", value: healing },
            { stat: "statusDamage", value: damage },
        ];
    },

    fortuneSpirit: (a) => [
        { stat: "coinGain", value: a },
    ],

    mentorSpirit: (a) => [
        { stat: "xpGain", value: a },
    ],

    captureBoon: (a) => [
        { stat: "rankLuck", value: a },
    ],

    bossSlayer: (a) => [
        { stat: "bossDamage", value: a },
    ],

    bossResistance: (a) => [
        { stat: "bossIncomingDamage", value: -a },
    ],

    spireDominance: (a) => [
        { stat: "spireDamage", value: a },
    ],

    spireGuard: (a) => [
        { stat: "spireIncomingDamage", value: -a },
    ],

    riftDominance: (a) => [
        { stat: "riftDamage", value: a },
    ],

    riftGuard: (a) => [
        { stat: "riftIncomingDamage", value: -a },
    ],

    trialPower: (a) => [
        { stat: "dungeonDamage", value: a },
    ],

    dungeonGuard: (a) => [
        { stat: "dungeonIncomingDamage", value: -a },
    ],

    criticalChance: (a) => [
        { stat: "critChance", value: a },
    ],

    criticalDamage: (a) => [
        { stat: "critDamage", value: a },
    ],

    hardCarapace: (a, b) => [
        { stat: "damage", value: a },
        {
            stat: "incomingDamage",
            value: -(b ?? a),
        },
    ],

    marigonFortuneSpirit: (a, b) => [
        { stat: "critChance", value: a },
        { stat: "critDamage", value: b },
    ],

    sacredBeetle: (a) => [
        { stat: "stunImmunity", value: true },
        { stat: "bossDamage", value: a },
    ],

    lastBlessing: (a) => [
        { stat: "healthRestore", value: a },
    ],

    vitalSurge: (a) => [
        { stat: "damage", value: a },
    ],

    potentialSeeker: () => [],

    dragonsCurse: () => [],

    mutationCatalyst: (a) => [
        { stat: "mutationRate", value: a },
    ],
};

// Gear catalogs are CSV-driven; validate all rows before writing generated files.
const gearRows = parseCsv("gear.csv");
const attributeRows = parseCsv("attributes.csv");
const rarities = new Set(["Rare", "Epic", "Legendary", "Mythical", "Secret"]);
const effectTypes = new Set(["skill_damage", "skill_resistance", "shield_damage", "heal_effectiveness", "shield_effectiveness", "life_steal", "cooldown_skip", "damage_redirect", "damage_immunity", "max_hp_regen", "damage_double", "stun_shield", "enemy_cooldown_increase"]);
function validateCatalog(rows, file, idColumn, columns) {
    assertCsvColumns(file, rows, columns);
    const ids = new Set();
    for (const [index, row] of rows.entries()) {
        for (const key of Object.keys(row)) row[key] = row[key].trim();
        if (!row[idColumn] || ids.has(row[idColumn])) throw new Error(`${file} row ${index + 2}: missing or duplicate ${idColumn}`);
        ids.add(row[idColumn]);
        if (!row.name || !rarities.has(row.rarity)) throw new Error(`${file} row ${index + 2}: invalid name or rarity`);
    }
}
validateCatalog(attributeRows, "attributes.csv", "attribute_id", ["attribute_id", "rarity", "name", "gear_type", "Tier", "effect_type", "value", "skill_element", "hp_condition"]);
const generatedAttributes = attributeRows.map((row) => {
    const effectType = row.effect_type === "healing_pulse" ? "max_hp_regen" : row.effect_type === "stun-aegis" ? "stun_shield" : row.effect_type;
    if (!effectTypes.has(effectType) || !["weapon", "armor"].includes(row.gear_type)) throw new Error(`attributes.csv: invalid type for ${row.attribute_id}`);
    const value = number(row.value);
    const chanceEffect = effectType === "damage_double" || effectType === "enemy_cooldown_increase";
    if (value === null || value < 0 || (chanceEffect && value > 100)) throw new Error(`attributes.csv: invalid value for ${row.attribute_id}`);
    const tier = number(row.Tier);
    if (tier !== null && (!Number.isInteger(tier) || tier < 1)) throw new Error(`attributes.csv: invalid tier for ${row.attribute_id}`);
    if (row.hp_condition && !/^[<>]\d+(?:\.\d+)?$/.test(row.hp_condition)) throw new Error(`attributes.csv: invalid HP condition for ${row.attribute_id}`);
    const skillElement = row.skill_element.toLowerCase();
    if (skillElement && !["earth", "ground", "ice", "grass", "water", "fire", "dragon", "mechanical", "dark", "light", "electric"].includes(skillElement)) throw new Error(`attributes.csv: invalid element for ${row.attribute_id}`);
    const attribute = {
        id: row.attribute_id, rarity: row.rarity, name: row.name, gearType: row.gear_type,
        tier, effectType, value, skillElement: skillElement || null, hpCondition: row.hp_condition || null,
    };
    if (effectType === "stun_shield") {
        return { ...attribute, description: `When Stunned, gain a shield equal to ${value}% of your max Health.` };
    }
    if (effectType === "enemy_cooldown_increase") {
        const enemyCooldownIncrease = { percent: 20, durationSeconds: 4 };
        const { percent, durationSeconds } = enemyCooldownIncrease;
        return {
            ...attribute,
            enemyCooldownIncrease,
            description: `On cast, ${value}% chance to increase engaged monsters’ skill cooldowns by ${percent}% for ${durationSeconds}s.`,
        };
    }
    return attribute;
});
validateCatalog(gearRows, "gear.csv", "equipment_id", ["equipment_id", "rarity", "name", "type", "percentage", "attributes"]);
const attributesById = new Map(generatedAttributes.map((attribute) => [attribute.id, attribute]));
const generatedEquipment = gearRows.map((row) => {
    const type = ({ hp: "armor", dmg: "weapon", armor: "armor", weapon: "weapon" })[row.type];
    const percentage = number(row.percentage);
    if (!type || percentage === null || percentage < 0) throw new Error(`gear.csv: invalid type or percentage for ${row.equipment_id}`);
    const attributes = row.attributes.split("|").map((id) => id.trim()).filter(Boolean);
    for (const id of attributes) {
        if (id === "random") continue;
        const attribute = attributesById.get(id);
        if (!attribute || attribute.gearType !== type) throw new Error(`gear.csv: unknown or incompatible attribute ${id} on ${row.equipment_id}`);
    }
    return { id: row.equipment_id, name: row.name, rarity: row.rarity, type, percentage, attributes };
});

const monsterRows = parseCsv("monsters.csv");
const traitRows = parseCsv("traits.csv");
assertCsvColumns("traits.csv", traitRows, ["trait_id", "exclusive_source"]);
const skills = parseCsv("skills.csv");
const achievementRows = parseCsv("achievements.csv");

function assertCsvColumns(fileName, rows, requiredColumns) {
    const columns = new Set(Object.keys(rows[0] ?? {}));
    const missing = requiredColumns.filter((column) => !columns.has(column));

    if (missing.length > 0) {
        throw new Error(
            `${fileName} has the wrong columns. Missing: ${missing.join(", ")}. ` +
            "Check that the correct CSV was placed in app/data-source.",
        );
    }
}

assertCsvColumns("monsters.csv", monsterRows, ["Monster", "Rarity", "Element", "Damage", "Health"]);
assertCsvColumns("skills.csv", skills, ["id", "name", "description", "notes"]);

const monsters = monsterRows.map((monster, index) => {
    const name = monster.Monster.trim();

    if (!name) {
        throw new Error(
            `Monster row ${index + 2} is missing Monster`,
        );
    }

    const growthType = monster["Growth Type"]
        .trim()
        .toLowerCase();
    if (growthType === "dragon cannelloni" && name !== "Dragon Cannelloni") {
        throw new Error(`Dragon Cannelloni is only valid for Dragon Cannelloni (row ${index + 2})`);
    }

    return {
        monster_id: slug(name),
        name,
        damage: monster.Damage,
        health: monster.Health,
        pvp_damage: monster["PvP Damage"],
        pvp_health: monster["PvP Health"],
        crit_chance: monster["Crit Chance"],
        growth_type:
            growthType === "dummee" ||
            growthType === "a"
                ? "A"
                : growthType === "dragon cannelloni"
                  ? "DRAGON_CANNELLONI"
                  : "B",
        element: monster.Element,
        rarity: monster.Rarity,
        evolution_source: slug(
            monster["Evolution Source"],
        ),
        index_position: monster["Index (Position)"],
    };
});

// Index order is a public-facing identifier: missing or duplicated positions
// otherwise appear as #0 or collide in the Database and Index Tracker.
const indexPositions = new Map();
for (const monster of monsters) {
    const position = number(monster.index_position);
    if (!Number.isSafeInteger(position) || position < 1) {
        throw new Error(`Missing or invalid Index (Position) for ${monster.name}`);
    }
    if (indexPositions.has(position)) {
        throw new Error(`Index position ${position} is shared by ${indexPositions.get(position)} and ${monster.name}`);
    }
    indexPositions.set(position, monster.name);
}
if (indexPositions.size !== Math.max(...indexPositions.keys())) {
    throw new Error(`Monster Index positions must be contiguous from 1 to ${monsters.length}`);
}

// When variants share a display name, prefer the canonical ID for name references.
const skillIdsByName = new Map();
for (const skill of skills) {
    const name = skill.name.trim().toLowerCase();
    if (!skillIdsByName.has(name) || skill.id === slug(name)) {
        skillIdsByName.set(name, skill.id);
    }
}

// Spreadsheet labels distinguish Fire Dash variants by damage multiplier.
const skillReferenceAliases = new Map([
    ["fire-dash-1-2", "fire-dash"],
    ["fire-dash-2", "fire-dash-oblivion-drake"],
]);

const monsterSkills = monsterRows.flatMap(
    (monster) =>
        ["Skill 1", "Skill 2", "Skill 3"].flatMap(
            (column, index) => {
                const skillName =
                    monster[column].trim();

                if (!skillName) {
                    return [];
                }

                const skillReference = slug(skillName);

                return [
                    {
                        monster_id: slug(
                            monster.Monster,
                        ),
                        // Resolve from the canonical skill name first. This
                        // supports display names whose slug differs from the
                        // explicit CSV id (for example Earthshatter ->
                        // earth-shatter), while preserving the existing slug
                        // fallback for older data.
                        skill_id:
                            skillIdsByName.get(
                                skillName.toLowerCase(),
                            )
                            ?? skillReferenceAliases.get(skillReference)
                            ?? skillReference,
                        skill_slot: String(
                            index + 1,
                        ),
                    },
                ];
            },
        ),
);

const monsterPassives = monsterRows.flatMap(
    (monster) =>
        splitLines(monster.Passives).map((line) => {
            const [
                name,
                value1 = "",
                value2 = "",
                condition = "",
            ] = splitPipeLine(
                line,
                4,
                `${monster.Monster} passive`,
            );

            const passiveId =
                passiveIdsByName[name];

            if (!passiveId) {
                throw new Error(
                    `${monster.Monster}: unknown passive "${name}"`,
                );
            }

            return {
                monster_id: slug(monster.Monster),
                passive_id: passiveId,
                value_1: value1,
                value_2: value2,
                condition_1: condition,
            };
        }),
);

const monsterSources = monsterRows.flatMap(
    (monster) =>
        splitLines(monster.Sources).map((line) => {
            const [
                type,
                name,
                location = "",
                status = "",
                condition = "",
                notes = "",
            ] = splitPipeLine(
                line,
                6,
                `${monster.Monster} source`,
            );

            if (!type || !name) {
                throw new Error(
                    `${monster.Monster}: each source requires Type and Name: ${line}`,
                );
            }

            return {
                monster_id: slug(monster.Monster),
                source_type: type,
                source_name: name,
                location,
                status,
                condition,
                notes,
            };
        }),
);

const skillIds = new Set(
    skills.map((skill) => skill.id),
);

const monsterIds = new Set(
    monsters.map((monster) => monster.monster_id),
);

const validationErrors = [];

for (const link of monsterSkills) {
    if (!monsterIds.has(link.monster_id)) {
        validationErrors.push(
            `Unknown monster_id in Monster Skills: ${link.monster_id}`,
        );
    }

    if (!skillIds.has(link.skill_id)) {
        validationErrors.push(
            `Unknown skill_id in Monster Skills: ${link.skill_id}`,
        );
    }
}

for (const passive of monsterPassives) {
    if (!monsterIds.has(passive.monster_id)) {
        validationErrors.push(
            `Unknown monster_id in Monster Passives: ${passive.monster_id}`,
        );
    }

    if (!passiveEffects[passive.passive_id]) {
        validationErrors.push(
            `Unknown passive_id: ${passive.passive_id}`,
        );
    }
}

for (const source of monsterSources) {
    if (!monsterIds.has(source.monster_id)) {
        validationErrors.push(
            `Unknown monster_id in Monster Sources: ${source.monster_id}`,
        );
    }
}

if (validationErrors.length) {
    throw new Error(
        [...new Set(validationErrors)].join("\n"),
    );
}

const skillsByMonster = Map.groupBy(
    monsterSkills,
    (link) => link.monster_id,
);

const passivesByMonster = Map.groupBy(
    monsterPassives,
    (passive) => passive.monster_id,
);

const sourcesByMonster = Map.groupBy(
    monsterSources,
    (source) => source.monster_id,
);

const generatedSkills = Object.fromEntries(
    skills.map((skill) => {
        const statusEffects = parseSkillStatusEffects(skill.notes);

        return [
            skill.id,
            {
            id: skill.id,
            name: skill.name,
            element: titleCase(skill.element),
            ...(skill.description
                ? { description: skill.description }
                : {}),
            damageInstances: parseDamageInstances(
                skill.damageInstances,
                skill.id,
            ),
            cooldown: number(skill.cooldown),

            ...(statusEffects.length > 0
                ? { statusEffects }
                : {}),

            ...(skill.notes
                ? { notes: skill.notes }
                : {}),

            validationStatus:
            skill.validation_status,
            },
        ];
    }),
);

const skillEffectCount = Object.values(generatedSkills).reduce(
    (total, skill) => total + (skill.statusEffects?.length ?? 0),
    0,
);
const skillDescriptionCount = Object.values(generatedSkills).filter(
    (skill) => Boolean(skill.description),
).length;

const generatedMonsters = monsters.map(
    (monster) => ({
        id: monster.monster_id,
        name: monster.name,

        image:
            `/monster-artwork/${monster.monster_id}.${fs.existsSync(path.join(root, "..", "public", "monster-artwork", `${monster.monster_id}.webp`)) ? "webp" : "png"}`,

        element: titleCase(monster.element),
        rarity: titleCase(monster.rarity),

        sources: (
            sourcesByMonster.get(
                monster.monster_id,
            ) ?? []
        ).map((source) => ({
            type: source.source_type,
            name: source.source_name,

            ...(source.location
                ? { location: source.location }
                : {}),

            ...(source.condition
                ? { condition: source.condition }
                : {}),

            status: source.status,

            ...(source.notes
                ? { notes: source.notes }
                : {}),
        })),

        skillIds: (
            skillsByMonster.get(
                monster.monster_id,
            ) ?? []
        )
            .sort(
                (a, b) =>
                    number(a.skill_slot, 0) -
                    number(b.skill_slot, 0),
            )
            .map((link) => link.skill_id),

        passives: (
            passivesByMonster.get(
                monster.monster_id,
            ) ?? []
        ).map((passive) => {
            const first = number(
                passive.value_1,
                0,
            );

            const second = number(
                passive.value_2,
            );

            return {
                id: passive.passive_id,

                effects:
                    passiveEffects[
                        passive.passive_id
                        ](first, second),

                values: [
                    first,
                    second,
                ].filter(
                    (value) => value !== null,
                ),

                ...(passive.condition_1
                    ? {
                        condition:
                            number(
                                passive.condition_1,
                            ) ??
                            passive.condition_1,
                    }
                    : {}),
            };
        }),

        hasEvolution: monsters.some(
            (candidate) =>
                candidate.evolution_source ===
                monster.monster_id,
        ),

        ...(monster.evolution_source
            ? {
                isEvolved: true,
                evolutionSource:
                monster.evolution_source,
            }
            : {}),

        baseDamageELevel1: number(
            monster.damage,
            0,
        ),

        baseHealthELevel1: number(
            monster.health,
            0,
        ),

        ...Object.fromEntries([
            ["pvpBaseDamageELevel1", monster.pvp_damage],
            ["pvpBaseHealthELevel1", monster.pvp_health],
        ].filter(([, value]) => value != null && String(value).trim() !== "").map(([key, value]) => {
            const parsed = Number(String(value).replaceAll(",", "").trim());
            if (!Number.isFinite(parsed) || parsed < 0) throw new Error(`Invalid ${key} for ${monster.name}: ${value}`);
            return [key, parsed];
        })),

        baseCritChance: number(
            monster.crit_chance,
            0,
        ),

        growthType:
            monster.growth_type === "A"
                ? "dummee"
                : monster.growth_type === "DRAGON_CANNELLONI"
                  ? "dragon-cannelloni"
                  : "standard",

        indexPosition: number(
            monster.index_position,
            0,
        ),
    }),
);

fs.mkdirSync(outputDir, {
    recursive: true,
});

const banner =
    "// Generated from app/data-source/*.csv by app/scripts/import-csv.mjs. Do not edit manually.\n";

for (const [file, type, name, data] of [
    ["equipments.ts", "Equipment", "GENERATED_EQUIPMENT", generatedEquipment],
    ["attributes.ts", "GearAttribute", "GENERATED_ATTRIBUTES", generatedAttributes],
]) {
    const typeFile = type === "Equipment" ? "equipment" : "attribute";
    fs.writeFileSync(path.join(outputDir, file), `${banner}import type { ${type} } from "../../types/${typeFile}";\n\nexport const ${name}: ${type}[] = ${JSON.stringify(data, null, 2)};\n`);
}
console.log(`Imported ${generatedEquipment.length} gear items and ${generatedAttributes.length} attributes.`);

fs.writeFileSync(
    path.join(outputDir, "skills.ts"),
    `${banner}import type { Skill } from "../../types/skill";

export const GENERATED_SKILLS = ${JSON.stringify(
        generatedSkills,
        null,
        2,
    )} as const satisfies Record<string, Skill>;
`,
);

fs.writeFileSync(
    path.join(outputDir, "monsters.ts"),
    `${banner}import type { GeneratedMonster } from "../../types/monster";

export const GENERATED_MONSTERS: GeneratedMonster[] = ${JSON.stringify(
        generatedMonsters,
        null,
        2,
    )};
`,
);

const generatedAchievements = achievementRows.map((row) => ({
    id: row.achievement_id,
    category: row.category,
    order: number(row.order, 0),
    name: row.name,
    island: row.island || null,
    goalType: row.goal_type,
    goalAmount: number(row.goal_amount),
    rewardStat: row.reward_stat,
    rewardPercent: number(row.reward_percent, 0),
    requiresPrevious: row.requires_previous.toLowerCase() === "true",
    description: row.description,
}));

fs.writeFileSync(
    path.join(outputDir, "achievements.ts"),
    `${banner}import type { Achievement } from "../../types/achievement";

export const GENERATED_ACHIEVEMENTS: Achievement[] = ${JSON.stringify(
        generatedAchievements,
        null,
        2,
    )};
`,
);

// Exclusive trait ownership is defined in traits.csv; each source is a monster
// that naturally carries the trait, not every monster that can inherit it.
const monsterNamesById = new Map(monsters.map(({ monster_id, name }) => [monster_id, name]));
const traitExclusiveSources = Object.fromEntries(traitRows
    .filter((row) => row.exclusive_source.trim())
    .map((row) => {
        const ids = [...new Set(row.exclusive_source.split("|").map((name) => slug(name.trim())).filter(Boolean))];
        for (const id of ids) {
            if (!monsterNamesById.has(id)) {
                throw new Error(`Trait ${row.trait_id} references unknown exclusive monster: ${id}`);
            }
        }
        return [row.trait_id, ids.map((id) => ({ id, name: monsterNamesById.get(id) }))];
    }));
fs.writeFileSync(
    path.join(outputDir, "trait-exclusive-sources.ts"),
    `${banner}export const GENERATED_TRAIT_EXCLUSIVE_SOURCES: Record<string, { id: string; name: string }[]> = ${JSON.stringify(traitExclusiveSources, null, 2)};\n`,
);
console.log(`Imported exclusive trait sources for ${Object.keys(traitExclusiveSources).length} traits.`);

console.log(
    `Imported ${monsters.length} monsters, ` +
    `${skills.length} skills, ` +
    `${skillDescriptionCount} skill descriptions, ` +
    `${skillEffectCount} skill effects, ` +
    `${monsterSkills.length} monster-skill links, ` +
    `${monsterPassives.length} passives, ` +
    `${monsterSources.length} source records, and ` +
    `${achievementRows.length} achievements.`,
);
