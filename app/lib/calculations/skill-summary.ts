import { applyBreedingLimits } from "../breeding-limits";
import { monsters } from "../../data/monsters";
import {
  getSkill,
  getSkillTotalMultiplier,
  getSkillExpectedProcMultiplier,
  getActiveRallyingWarCryDamageIncrease,
  getEnemyVulnerability,
  getActiveEnemyVulnerability,
} from "../../data/skills";
import { calculateSkillAttributeEffects } from "./attributes";
import { calculateCombatDamage } from "./combat";
import { getPassiveEffectTotals } from "./passive-effects";
import { getMutationCooldownMultiplier } from "./mutations";
import {
  getTraitDamageMultiplier,
  getTraitCooldownMultiplier,
  getTraitEffectValue,
  getTraitPostCastShield,
  getTraitPostCastShieldEffect,
} from "./traits";
import type { CalculatedStats } from "./stats";
import type { Build, MonsterPassive } from "../../types/build";
import type { Monster } from "../../types/monster";

export function calculateSkillSummary(
  monster: Monster,
  skill: NonNullable<ReturnType<typeof getSkill>>,
  stats: CalculatedStats,
  build: Build,
  effectivePassives: MonsterPassive[],
) {
  build = applyBreedingLimits(build, monster.id);
  const totalMultiplier = getSkillTotalMultiplier(skill);

  const attributeEffects = calculateSkillAttributeEffects(build, skill.element);

  const accountRiftDamageMultiplier =
    build.combatContext === "rift" ? stats.accountRiftDamageMultiplier : 1;

  const traitDamageMultiplier = getTraitDamageMultiplier(build.traitId, {
    targetStatused: build.targetStatused,
  });
  const teammateSkillIdGroups = build.teammateMonsterIds.flatMap(
    (monsterId) => {
      const teammate = monsters.find((candidate) => candidate.id === monsterId);
      return teammate ? [teammate.skillIds] : [];
    },
  );
  const rallyingWarCryDamageIncrease = getActiveRallyingWarCryDamageIncrease(
    monster.skillIds,
    teammateSkillIdGroups,
  );
  const rallyingWarCryMultiplier = build.rallyingWarCryActive
    ? 1 + (build.teamCombatEffects?.damageIncreasePercent ?? rallyingWarCryDamageIncrease) / 100
    : 1;
  const ownVulnerability = getEnemyVulnerability(monster.skillIds);
  const activeVulnerability = getActiveEnemyVulnerability(
    monster.skillIds,
    teammateSkillIdGroups,
  );
  const vulnerabilityEffectiveness =
    ownVulnerability >= activeVulnerability
      ? getTraitEffectValue(build.traitId, "vulnerabilityEffectiveness")
      : 0;
  const effectiveVulnerability =
    activeVulnerability * (1 + vulnerabilityEffectiveness / 100);
  const vulnerabilityMultiplier = build.vulnerabilityActive
    ? 1 + (build.teamCombatEffects?.vulnerabilityPercent ?? effectiveVulnerability) / 100
    : 1;

  const combatDamage = calculateCombatDamage({
    monster,
    baseDamage:
      stats.damage *
      totalMultiplier *
      traitDamageMultiplier *
      rallyingWarCryMultiplier *
      vulnerabilityMultiplier *
      attributeEffects.skillDamageMultiplier *
      accountRiftDamageMultiplier,
    critMultiplier: stats.critMultiplier,
    combatContext: build.combatContext,
    targetIsBoss: build.targetIsBoss,
    targetStatused: build.targetStatused,
    currentHpPercent: build.currentHpPercent,
    passives: effectivePassives,
  });

  const cooldownMultiplier =
    getMutationCooldownMultiplier(build.mutations) *
    getTraitCooldownMultiplier(build.traitId);

  const displayedCooldown =
    skill.cooldown === null ? null : skill.cooldown * cooldownMultiplier;

  const critChance = Math.min(Math.max(stats.critChance / 100, 0), 1);

  const expectedDamage = (
    combatDamage.normalDamage * (1 - critChance) +
    combatDamage.criticalDamage * critChance
  ) * getSkillExpectedProcMultiplier(skill);

  const damaging = skill.damageInstances.length > 0;
  const traitHealing = getTraitEffectValue(build.traitId, "healingEffectiveness");
  const healingMultiplier = 1 + (attributeEffects.healEffectiveness + traitHealing) / 100;
  // Combine life steal sources once, then apply Grace to the resulting healing.
  const passiveLifeSteal = getPassiveEffectTotals(effectivePassives, build).lifeSteal;
  const lifeStealPercent = damaging ? (attributeEffects.lifeSteal + passiveLifeSteal) * (1 + traitHealing / 100) : 0;
  // Damage/Health scaling is the caster's raw stat, without skill-damage or
  // crit multipliers. Target Max-HP restoration stays percentage-based when
  // the healed ally's HP is unknown, matching Calculator Results.
  const casterHealthScaling = /\d+(?:\.\d+)?% of (?:base )?health/i.test(skill.notes ?? "");
  const healingAmounts = (skill.statusEffects ?? []).filter(effect => effect.type === "healing" && !effect.condition).flatMap(effect => {
    const base = effect.scaling === "Damage" ? stats.damage : effect.scaling === "MaxHealth" && casterHealthScaling ? stats.health : null;
    return base == null || effect.amountPercent == null ? [] : [base * effect.amountPercent / 100 * healingMultiplier];
  });
  const healingAmount = healingAmounts.length ? healingAmounts.reduce((sum, value) => sum + value, 0) : null;
  return {
    combatDamage,
    postCastShieldEffect: getTraitPostCastShieldEffect(build.traitId),
    postCastShield: getTraitPostCastShield(build.traitId, stats.health),
    normalDamage: damaging ? combatDamage.normalDamage : null,
    criticalDamage: damaging ? combatDamage.criticalDamage : null,
    cooldown: displayedCooldown,
    lifeStealPercent,
    normalLifeSteal: combatDamage.normalDamage * lifeStealPercent / 100,
    criticalLifeSteal: combatDamage.criticalDamage * lifeStealPercent / 100,
    healingAmount,
    healingPerSecond: healingAmount != null && displayedCooldown != null && displayedCooldown > 0 ? healingAmount / displayedCooldown : null,
    dps:
      damaging && displayedCooldown !== null && displayedCooldown > 0
        ? expectedDamage * attributeEffects.expectedDamageMultiplier / displayedCooldown
        : null,
  };
}

export function calculateSkillDps(
  ...args: Parameters<typeof calculateSkillSummary>
): number | null {
  return calculateSkillSummary(...args).dps;
}
