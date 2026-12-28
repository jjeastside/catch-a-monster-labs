"use client";

import { useCombatMode } from "../lib/combat-mode";
import { buildForCombatMode } from "../lib/combat-mode-build";
import { useEffect, useRef, useState } from "react";

import { monsters } from "../data/monsters";
import { achievementIds, getAchievementsByCategory } from "../data/achievements";
import { createDefaultBuild, type Build } from "../types/build";
import { createBuildShareUrl, getSharedBuildFromLocation, primeBuildSharePreview, type BuildSharePreview } from "../lib/build-sharing";
import type { Monster } from "../types/monster";

import { BuildEditor } from "./build-editor";
import { AccountMultipliers } from "./account-multipliers";
import { CalculatorResults } from "./calculator-results";
import { MonsterBrowser } from "./monster-browser";
import { TopNavigation } from "./top-navigation";
import { SiteFooter } from "./site-footer";
import { SiteHeading } from "./site-heading";
import { assetPath } from "../lib/asset-path";
import { SavedBuildsPanel, type SavedBuildSlot } from "./saved-builds-panel";

const SAVED_BUILDS_KEY = "cam-lab-saved-builds";
const LEGACY_SAVED_BUILD_KEY = "cam-lab-saved-build";
const ACTIVE_BUILD_KEY = "cam-lab-active-build";
const LEGACY_SELECTED_MONSTER_KEY = "cam-lab-selected-monster";
const SAVE_SLOT_COUNT = 20;

function emptySaveSlots(): Array<SavedBuildSlot | null> {
    return Array.from({ length: SAVE_SLOT_COUNT }, () => null);
}

function normalizeSavedBuild(saved: Partial<Build>): Build {
    const legacyBossContext = String(saved.combatContext) === "boss";

    return {
        ...createDefaultBuild({
            monsterId: saved.monsterId ?? null,
            evolutionPercent: saved.evolutionPercent,
        }),
        ...saved,
        targetIsBoss: saved.targetIsBoss === true || legacyBossContext,
        rallyingWarCryActive: saved.rallyingWarCryActive === true,
        vulnerabilityActive: saved.vulnerabilityActive === true,
        rudeAwakeningActive: saved.rudeAwakeningActive === true,
        combatContext: legacyBossContext
            ? "standard"
            : saved.combatContext ?? "standard",
    };
}

function normalizeMonsterHash(value: string): string {
    let decoded = value;

    try {
        decoded = decodeURIComponent(value);
    } catch {
        // Keep the original hash when it contains malformed URI escapes.
    }

    return decoded.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function getMonsterFromLocationHash(): Monster | null {
    const hash = window.location.hash.slice(1);

    // #b= is reserved for full shared builds.
    if (!hash || hash.startsWith("b=")) return null;

    const normalizedHash = normalizeMonsterHash(hash);
    if (!normalizedHash) return null;

    return monsters.find((monster) =>
        normalizeMonsterHash(monster.id) === normalizedHash ||
        normalizeMonsterHash(monster.name) === normalizedHash
    ) ?? null;
}

function getMonsterShareHash(monster: Monster): string {
    const slug = monster.name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "");

    return `#${slug || monster.id}`;
}

export function AppShell() {
    const [combatMode, setCombatMode] = useCombatMode();
    const hasInitializedFavoriteStorage = useRef(false);
    const [hasLoadedActiveBuild, setHasLoadedActiveBuild] = useState(false);
    const [savedBuildsMode, setSavedBuildsMode] = useState<"save" | "load" | null>(null);
    const [shareBuildStatus, setShareBuildStatus] = useState<"idle" | "copied" | "error">("idle");
    const [sharePreview, setSharePreview] = useState<BuildSharePreview | null>(null);
    const [mobilePanel, setMobilePanel] = useState<"monster" | "results" | "build">("monster");
    const [savedBuildSlots, setSavedBuildSlots] = useState<Array<SavedBuildSlot | null>>(emptySaveSlots);
    const [build, setBuild] = useState<Build>(() => {
        const defaultMonster = monsters[0];

        return {
            ...createDefaultBuild({
                monsterId: defaultMonster?.id ?? null,
            }),
            selectedSkillId:
                defaultMonster?.skillIds[0] ?? null,
        };
    });

    useEffect(() => {
        const frameId = window.requestAnimationFrame(() => {
            // A shared build includes its own account multipliers so the result
            // matches the sender's build exactly.
            if (getSharedBuildFromLocation()) return;

            const saved = window.localStorage.getItem("monster-lab-account-multipliers");
            if (!saved) return;

            try {
                const parsed = JSON.parse(saved) as Partial<Build["accountMultipliers"]> & {
                    indexMania?: boolean;
                    petQuestAchievement?: boolean;
                    pathOfProgress?: boolean;
                };
                const storedIds = Array.isArray(parsed.completedAchievementIds)
                    ? parsed.completedAchievementIds.filter(
                        (id): id is string => typeof id === "string" && achievementIds.has(id),
                    )
                    : [];

                if (storedIds.length === 0) {
                    if (parsed.indexMania) {
                        storedIds.push(...getAchievementsByCategory("index-mania").map(({ id }) => id));
                    }
                    if (parsed.pathOfProgress) {
                        storedIds.push(...getAchievementsByCategory("path-of-progress").map(({ id }) => id));
                    }
                    if (parsed.petQuestAchievement) {
                        storedIds.push(...getAchievementsByCategory("pet-quest").map(({ id }) => id));
                    }
                }

                setBuild((current) => ({
                    ...current,
                    accountMultipliers: {
                        completedAchievementIds: [...new Set(storedIds)],
                    },
                }));
            } catch {
                window.localStorage.removeItem("monster-lab-account-multipliers");
            }
        });

        return () => window.cancelAnimationFrame(frameId);
    }, []);

    useEffect(() => {
        // The initial render precedes the storage reads scheduled for the first frame.
        if (!hasLoadedActiveBuild) return;

        window.localStorage.setItem(
            "monster-lab-account-multipliers",
            JSON.stringify(build.accountMultipliers),
        );
    }, [build.accountMultipliers, hasLoadedActiveBuild]);

    const [favoriteMonsterIds, setFavoriteMonsterIds] = useState<string[]>([]);

    useEffect(() => {
        const frameId = window.requestAnimationFrame(() => {
            const saved = window.localStorage.getItem("cam-lab-favorite-monsters");
            if (!saved) return;

            try {
                const parsed = JSON.parse(saved);
                if (!Array.isArray(parsed)) return;

                const validMonsterIds = new Set(monsters.map(({ id }) => id));
                setFavoriteMonsterIds(
                    parsed.filter(
                        (id): id is string =>
                            typeof id === "string" && validMonsterIds.has(id),
                    ),
                );
            } catch {
                window.localStorage.removeItem("cam-lab-favorite-monsters");
            }
        });

        return () => window.cancelAnimationFrame(frameId);
    }, []);

    useEffect(() => {
        if (!hasInitializedFavoriteStorage.current) {
            hasInitializedFavoriteStorage.current = true;
            return;
        }

        window.localStorage.setItem(
            "cam-lab-favorite-monsters",
            JSON.stringify(favoriteMonsterIds),
        );
    }, [favoriteMonsterIds]);

    const selectedMonster =
        monsters.find((monster) => monster.id === build.monsterId) ?? null;

    const isSharePreviewReady =
        hasLoadedActiveBuild &&
        !!sharePreview &&
        !!selectedMonster &&
        sharePreview.monsterName === selectedMonster.name;

    useEffect(() => {
        const frameId = window.requestAnimationFrame(() => {
            try {
                const sharedBuild = getSharedBuildFromLocation();

                if (sharedBuild) {
                    const parsed = normalizeSavedBuild(sharedBuild);
                    setCombatMode(parsed.combatMode ?? "pve");
                    const sharedMonster = monsters.find(({ id }) => id === parsed.monsterId);

                    if (sharedMonster) {
                        setBuild({
                            ...parsed,
                            monsterId: sharedMonster.id,
                            selectedSkillId:
                                parsed.selectedSkillId &&
                                sharedMonster.skillIds.includes(parsed.selectedSkillId)
                                    ? parsed.selectedSkillId
                                    : sharedMonster.skillIds[0] ?? null,
                            mutations: Array.isArray(parsed.mutations) ? parsed.mutations : [],
                            traitId: typeof parsed.traitId === "string" ? parsed.traitId : null,
                            teammateMonsterIds: Array.isArray(parsed.teammateMonsterIds)
                                ? [
                                    parsed.teammateMonsterIds[0] ?? null,
                                    parsed.teammateMonsterIds[1] ?? null,
                                ]
                                : [null, null],
                            targetStatused: parsed.targetStatused === true,
                            targetIsBoss: parsed.targetIsBoss === true,
                            rallyingWarCryActive: parsed.rallyingWarCryActive === true,
                            vulnerabilityActive: parsed.vulnerabilityActive === true,
                            rudeAwakeningActive: parsed.rudeAwakeningActive === true,
                            weaponAttributeIds: Array.isArray(parsed.weaponAttributeIds)
                                ? parsed.weaponAttributeIds
                                : [],
                            armorAttributeIds: Array.isArray(parsed.armorAttributeIds)
                                ? parsed.armorAttributeIds
                                : [],
                            currentHpPercent:
                                typeof parsed.currentHpPercent === "number"
                                    ? parsed.currentHpPercent
                                    : 100,
                            accountMultipliers: {
                                completedAchievementIds: Array.isArray(parsed.accountMultipliers?.completedAchievementIds)
                                    ? parsed.accountMultipliers.completedAchievementIds.filter(
                                        (id): id is string => typeof id === "string" && achievementIds.has(id),
                                    )
                                    : [],
                            },
                        });
                        return;
                    }
                }

                const linkedMonster = getMonsterFromLocationHash();

                if (linkedMonster) {
                    setBuild((current) => ({
                        ...createDefaultBuild({ monsterId: linkedMonster.id }),
                        selectedSkillId: linkedMonster.skillIds[0] ?? null,
                        accountMultipliers: current.accountMultipliers,
                    }));
                    setMobilePanel("results");
                    return;
                }

                const savedActiveBuild = window.localStorage.getItem(ACTIVE_BUILD_KEY);

                if (savedActiveBuild) {
                    const parsed = normalizeSavedBuild(
                        JSON.parse(savedActiveBuild) as Partial<Build>,
                    );
                    const savedMonster = monsters.find(
                        ({ id }) => id === parsed.monsterId,
                    );

                    if (savedMonster) {
                        setBuild((current) => ({
                            ...parsed,
                            monsterId: savedMonster.id,
                            selectedSkillId:
                                parsed.selectedSkillId &&
                                savedMonster.skillIds.includes(parsed.selectedSkillId)
                                    ? parsed.selectedSkillId
                                    : savedMonster.skillIds[0] ?? null,
                            mutations: Array.isArray(parsed.mutations)
                                ? parsed.mutations
                                : [],
                            traitId:
                                typeof parsed.traitId === "string"
                                    ? parsed.traitId
                                    : null,
                            teammateMonsterIds: Array.isArray(parsed.teammateMonsterIds)
                                ? [
                                    parsed.teammateMonsterIds[0] ?? null,
                                    parsed.teammateMonsterIds[1] ?? null,
                                ]
                                : [null, null],
                            targetStatused: parsed.targetStatused === true,
                            targetIsBoss: parsed.targetIsBoss === true,
                            rallyingWarCryActive: parsed.rallyingWarCryActive === true,
                            vulnerabilityActive: parsed.vulnerabilityActive === true,
                            rudeAwakeningActive: parsed.rudeAwakeningActive === true,
                            weaponAttributeIds: Array.isArray(parsed.weaponAttributeIds)
                                ? parsed.weaponAttributeIds
                                : [],
                            armorAttributeIds: Array.isArray(parsed.armorAttributeIds)
                                ? parsed.armorAttributeIds
                                : [],
                            currentHpPercent:
                                typeof parsed.currentHpPercent === "number"
                                    ? parsed.currentHpPercent
                                    : 100,
                            // Account multipliers already have their own persistent key.
                            accountMultipliers: current.accountMultipliers,
                        }));
                    }
                } else {
                    // One-time fallback for users coming from the older
                    // selected-monster-only persistence.
                    const savedMonsterId =
                        window.localStorage.getItem(LEGACY_SELECTED_MONSTER_KEY);
                    const savedMonster = monsters.find(
                        ({ id }) => id === savedMonsterId,
                    );

                    if (savedMonster) {
                        setBuild((current) => ({
                            ...createDefaultBuild({ monsterId: savedMonster.id }),
                            selectedSkillId: savedMonster.skillIds[0] ?? null,
                            accountMultipliers: current.accountMultipliers,
                        }));
                    }
                }
            } catch {
                window.localStorage.removeItem(ACTIVE_BUILD_KEY);
            } finally {
                setHasLoadedActiveBuild(true);
            }
        });

        return () => window.cancelAnimationFrame(frameId);
    }, [setCombatMode]);

    useEffect(() => {
        if (!hasLoadedActiveBuild) {
            return;
        }

        try {
            window.localStorage.setItem(
                ACTIVE_BUILD_KEY,
                JSON.stringify({
                    ...build,
                    // Stored separately; don't duplicate account state here.
                    accountMultipliers: { completedAchievementIds: [] },
                }),
            );

            // Keep the old key updated for backwards compatibility.
            if (build.monsterId) {
                window.localStorage.setItem(
                    LEGACY_SELECTED_MONSTER_KEY,
                    build.monsterId,
                );
            } else {
                window.localStorage.removeItem(LEGACY_SELECTED_MONSTER_KEY);
            }
        } catch {
            // localStorage can fail in private/restricted browser contexts.
        }
    }, [build, hasLoadedActiveBuild]);

    useEffect(() => {
        const frameId = window.requestAnimationFrame(() => {
            try {
                const saved = window.localStorage.getItem(SAVED_BUILDS_KEY);
                if (saved) {
                    const parsed = JSON.parse(saved);
                    if (Array.isArray(parsed)) {
                        const slots = emptySaveSlots();
                        parsed.slice(0, SAVE_SLOT_COUNT).forEach((value, index) => {
                            if (!value || typeof value !== "object") return;
                            const candidate = value as Partial<SavedBuildSlot>;
                            const candidateBuild = candidate.build as Partial<Build> | undefined;
                            if (!candidateBuild?.monsterId) return;
                            if (!monsters.some(({ id }) => id === candidateBuild.monsterId)) return;

                            const monster = monsters.find(({ id }) => id === candidateBuild.monsterId);
                            slots[index] = {
                                version: 2,
                                savedAt: typeof candidate.savedAt === "number" ? candidate.savedAt : Date.now(),
                                name: typeof candidate.name === "string" && candidate.name.trim()
                                    ? candidate.name.trim().slice(0, 40)
                                    : `${monster?.name ?? "Monster"} Build`,
                                favorite: candidate.favorite === true,
                                build: normalizeSavedBuild(candidateBuild),
                            };
                        });
                        setSavedBuildSlots(slots);
                        return;
                    }
                }

                // One-time migration from the original single-save system into Slot 1.
                const legacy = window.localStorage.getItem(LEGACY_SAVED_BUILD_KEY);
                if (!legacy) return;

                const legacyBuild = JSON.parse(legacy) as Partial<Build>;
                if (!legacyBuild.monsterId || !monsters.some(({ id }) => id === legacyBuild.monsterId)) return;

                const migrated: SavedBuildSlot = {
                    version: 2,
                    savedAt: Date.now(),
                    name: `${monsters.find(({ id }) => id === legacyBuild.monsterId)?.name ?? "Monster"} Build`,
                    favorite: false,
                    build: normalizeSavedBuild(legacyBuild),
                };
                const slots = emptySaveSlots();
                slots[0] = migrated;
                setSavedBuildSlots(slots);
                window.localStorage.setItem(SAVED_BUILDS_KEY, JSON.stringify(slots));
            } catch {
                window.localStorage.removeItem(SAVED_BUILDS_KEY);
            }
        });

        return () => window.cancelAnimationFrame(frameId);
    }, []);

    useEffect(() => {
        const handleHashChange = () => {
            // A short share-link redirect can resolve back to this exact page
            // with only the #b= hash changed. Browsers may treat that as a
            // same-document navigation, so the initial shared-build loader
            // does not run again. Reload once so the #b= build is decoded and
            // applied during the normal startup path.
            if (getSharedBuildFromLocation()) {
                window.location.reload();
                return;
            }

            const linkedMonster = getMonsterFromLocationHash();
            if (!linkedMonster) return;

            setBuild((current) => ({
                ...createDefaultBuild({ monsterId: linkedMonster.id }),
                selectedSkillId: linkedMonster.skillIds[0] ?? null,
                accountMultipliers: current.accountMultipliers,
            }));
            setMobilePanel("results");
        };

        window.addEventListener("hashchange", handleHashChange);
        return () => window.removeEventListener("hashchange", handleHashChange);
    }, []);

    function selectMonster(monster: Monster) {
        setBuild((current) => ({
            ...createDefaultBuild({ monsterId: monster.id }),
            selectedSkillId: monster.skillIds[0] ?? null,
            accountMultipliers: current.accountMultipliers,
        }));

        // Keep the selected monster directly linkable without creating a
        // full shared-build URL. replaceState avoids filling browser history
        // as the user browses through monsters.
        window.history.replaceState(null, "", getMonsterShareHash(monster));
    }

    function selectEvolutionMonster(monster: Monster) {
        setBuild((current) => ({
            ...current,
            monsterId: monster.id,
            selectedSkillId: monster.skillIds[0] ?? null,
        }));

        // Evolution browsing is a comparison-like action, so keep the current
        // build settings while updating the directly-linkable monster hash.
        window.history.replaceState(null, "", getMonsterShareHash(monster));
    }

    function resetBuild() {
        if (!selectedMonster) {
            setBuild((current) => ({
                ...createDefaultBuild(),
                accountMultipliers: current.accountMultipliers,
            }));
            return;
        }

        setBuild((current) => ({
            ...createDefaultBuild({ monsterId: selectedMonster.id }),
            selectedSkillId: selectedMonster.skillIds[0] ?? null,
            accountMultipliers: current.accountMultipliers,
        }));
    }

    function toggleMonsterFavorite(monsterId: string) {
        setFavoriteMonsterIds((currentIds) =>
            currentIds.includes(monsterId)
                ? currentIds.filter((id) => id !== monsterId)
                : [...currentIds, monsterId],
        );
    }

    function toggleSelectedMonsterFavorite() {
        if (!selectedMonster) return;
        toggleMonsterFavorite(selectedMonster.id);
    }

    function persistSavedBuildSlots(nextSlots: Array<SavedBuildSlot | null>): boolean {
        try {
            window.localStorage.setItem(SAVED_BUILDS_KEY, JSON.stringify(nextSlots));
            setSavedBuildSlots(nextSlots);
            return true;
        } catch {
            return false;
        }
    }

    function saveBuildToSlot(slotIndex: number, name?: string): boolean {
        if (!selectedMonster || slotIndex < 0 || slotIndex >= SAVE_SLOT_COUNT) return false;

        const existing = savedBuildSlots[slotIndex];
        const nextSlots = [...savedBuildSlots];
        nextSlots[slotIndex] = {
            version: 2,
            savedAt: Date.now(),
            name: (name?.trim() || existing?.name || `${selectedMonster.name} Build`).slice(0, 40),
            favorite: existing?.favorite === true,
            build: {
                ...build,
                accountMultipliers: { completedAchievementIds: [] },
            },
        };

        return persistSavedBuildSlots(nextSlots);
    }

    function loadBuildFromSlot(slotIndex: number): boolean {
        try {
            const savedSlot = savedBuildSlots[slotIndex];
            if (!savedSlot) return false;

            const parsed = normalizeSavedBuild(savedSlot.build);
            const savedMonster = monsters.find(({ id }) => id === parsed.monsterId);
            if (!savedMonster) return false;

            setBuild((current) => ({
                ...createDefaultBuild({ monsterId: savedMonster.id }),
                ...parsed,
                monsterId: savedMonster.id,
                selectedSkillId: parsed.selectedSkillId && savedMonster.skillIds.includes(parsed.selectedSkillId)
                    ? parsed.selectedSkillId
                    : savedMonster.skillIds[0] ?? null,
                mutations: Array.isArray(parsed.mutations) ? parsed.mutations : [],
                traitId: typeof parsed.traitId === "string" ? parsed.traitId : null,
                targetStatused: parsed.targetStatused === true,
                targetIsBoss: parsed.targetIsBoss === true,
                rallyingWarCryActive: parsed.rallyingWarCryActive === true,
                vulnerabilityActive: parsed.vulnerabilityActive === true,
                rudeAwakeningActive: parsed.rudeAwakeningActive === true,
                weaponAttributeIds: Array.isArray(parsed.weaponAttributeIds) ? parsed.weaponAttributeIds : [],
                armorAttributeIds: Array.isArray(parsed.armorAttributeIds) ? parsed.armorAttributeIds : [],
                combatContext: parsed.combatContext,
                currentHpPercent: typeof parsed.currentHpPercent === "number" ? parsed.currentHpPercent : 100,
                accountMultipliers: current.accountMultipliers,
            }));
            // A previous monster or share link would override the loaded slot on refresh.
            if (window.location.hash && (getMonsterFromLocationHash() || getSharedBuildFromLocation())) {
                window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
            }
            return true;
        } catch {
            return false;
        }
    }

    function clearBuildSlot(slotIndex: number) {
        if (slotIndex < 0 || slotIndex >= SAVE_SLOT_COUNT) return;
        const nextSlots = [...savedBuildSlots];
        nextSlots[slotIndex] = null;
        persistSavedBuildSlots(nextSlots);
    }

    function renameBuildSlot(slotIndex: number, name: string): boolean {
        const slot = savedBuildSlots[slotIndex];
        const trimmed = name.trim();
        if (!slot || !trimmed || slotIndex < 0 || slotIndex >= SAVE_SLOT_COUNT) return false;

        const nextSlots = [...savedBuildSlots];
        nextSlots[slotIndex] = { ...slot, name: trimmed.slice(0, 40) };
        return persistSavedBuildSlots(nextSlots);
    }

    function toggleBuildFavorite(slotIndex: number): boolean {
        const slot = savedBuildSlots[slotIndex];
        if (!slot || slotIndex < 0 || slotIndex >= SAVE_SLOT_COUNT) return false;

        const nextSlots = [...savedBuildSlots];
        nextSlots[slotIndex] = { ...slot, favorite: !slot.favorite };
        return persistSavedBuildSlots(nextSlots);
    }

    function compareSavedBuilds(slotIndices: number[]): boolean {
        const selected = slotIndices
            .map((index) => savedBuildSlots[index])
            .filter((slot): slot is SavedBuildSlot => Boolean(slot?.build.monsterId))
            .slice(0, 4);

        if (selected.length < 2) return false;

        try {
            const ids = selected.map((slot) => slot.build.monsterId as string);
            const sharedBuild = {
                ...createDefaultBuild(),
                ...selected[0].build,
                monsterId: null,
                accountMultipliers: build.accountMultipliers,
            };
            const customBuilds = selected.map((slot) => ({
                ...slot.build,
                monsterId: null,
                accountMultipliers: build.accountMultipliers,
            }));

            window.localStorage.setItem("cam-lab-monster-compare-v1", JSON.stringify({
                ids,
                mode: "custom",
                build: sharedBuild,
                customBuilds,
            }));
            window.location.assign(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/compare/`);
            return true;
        } catch {
            return false;
        }
    }

    async function shareBuild() {
        if (!selectedMonster) return;

        const sharedBuild = buildForCombatMode(build, combatMode);
        let shareUrl = createBuildShareUrl(sharedBuild, sharePreview ?? undefined);

        if (sharePreview) {
            try {
                shareUrl = await primeBuildSharePreview(sharedBuild, sharePreview);
            } catch {
                // Fall back to the full C1 link if the short-link service fails.
            }
        }

        try {
            await navigator.clipboard.writeText(shareUrl);
            setShareBuildStatus("copied");
        } catch {
            try {
                const textarea = document.createElement("textarea");
                textarea.value = shareUrl;
                textarea.style.position = "fixed";
                textarea.style.opacity = "0";
                document.body.appendChild(textarea);
                textarea.focus();
                textarea.select();
                const copied = document.execCommand("copy");
                textarea.remove();
                setShareBuildStatus(copied ? "copied" : "error");
            } catch {
                setShareBuildStatus("error");
            }
        }

        window.setTimeout(() => setShareBuildStatus("idle"), 2200);
    }

    return (
        <div className="cam-calculator min-h-screen min-w-0 overflow-x-hidden bg-[radial-gradient(ellipse_at_50%_0,#071c2e_0%,#031322_65%,#041421_100%)] text-[#f6f8fc]">
            {isSharePreviewReady && sharePreview && (
                <div
                    id="cam-lab-share-preview-data"
                    data-preview={JSON.stringify(sharePreview)}
                    data-ready="true"
                    aria-hidden="true"
                    style={{
                        position: "fixed",
                        left: "-10000px",
                        top: "-10000px",
                        width: "1px",
                        height: "1px",
                        overflow: "hidden",
                        pointerEvents: "none",
                        opacity: 0,
                    }}
                >
                    {JSON.stringify(sharePreview)}
                </div>
            )}
            <TopNavigation />
            <SiteHeading />

            <AccountMultipliers build={build} onBuildChangeAction={setBuild} />
            <div className={`mx-auto w-full max-w-[1800px] space-y-3 px-3 pt-3 sm:px-5 xl:px-7 2xl:px-8 ${shareBuildStatus === "idle" ? "hidden" : ""}`}>
                {shareBuildStatus !== "idle" && (
                    <div
                        role="status"
                        className={`mt-2 rounded-md border px-3 py-2 text-center text-xs font-semibold ${
                            shareBuildStatus === "copied"
                                ? "border-[#7182ff]/40 bg-[#143452] text-[#c7ceff]"
                                : "border-[#ff6b6b]/35 bg-[#3a1f25] text-[#ffb0b0]"
                        }`}
                    >
                        {shareBuildStatus === "copied"
                            ? "Build link copied to clipboard."
                            : "Build link is in the address bar. Copy it to share this build."}
                    </div>
                )}
            </div>

            <nav
                aria-label="Calculator sections"
                className="sticky top-0 z-40 mx-3 mt-2 grid grid-cols-3 overflow-hidden rounded-lg border border-[#25475f] bg-[#041320]/95 p-1 shadow-lg backdrop-blur sm:mx-5 sm:mt-3 lg:hidden"
            >
                {([
                    ["monster", "Monster"],
                    ["results", "Results"],
                    ["build", "Build"],
                ] as const).map(([panel, label]) => (
                    <button
                        key={panel}
                        type="button"
                        aria-current={mobilePanel === panel ? "page" : undefined}
                        onClick={() => setMobilePanel(panel)}
                        className={`min-w-0 rounded-md px-1 py-2 text-xs font-semibold transition ${
                            mobilePanel === panel
                                ? "bg-[#7182ff] text-white shadow-[0_4px_16px_rgba(113,130,255,0.28)]"
                                : "text-[#8e99ad] hover:bg-[#0b2336] hover:text-white"
                        }`}
                    >
                        {label}
                    </button>
                ))}
            </nav>

            <main
                className="
                    grid
                    mx-auto
                    w-full
                    max-w-[1800px]
                    gap-3
                    px-3
                    pb-5
                    pt-2
                    sm:px-5
                    lg:h-[calc(100vh-318px)] lg:min-h-[470px]
                    lg:grid-cols-[minmax(240px,0.85fr)_minmax(380px,1.65fr)_minmax(290px,1fr)]
                    lg:overflow-hidden
                    xl:gap-3
                    xl:px-7
                    2xl:px-8
                "
            >
                <div className={`${mobilePanel === "monster" ? "block" : "hidden"} w-full min-w-0 max-w-full overflow-visible lg:block lg:h-full lg:min-h-0 lg:overflow-hidden`}>
                    <MonsterBrowser
                        monsters={monsters}
                        selectedMonster={selectedMonster}
                        favoriteMonsterIds={favoriteMonsterIds}
                        onToggleFavoriteAction={toggleMonsterFavorite}
                        onSelectAction={(monster) => {
                            selectMonster(monster);
                            setMobilePanel("results");
                        }}
                    />
                </div>

                <div className={`${mobilePanel === "results" ? "block" : "hidden"} w-full min-w-0 max-w-full overflow-visible lg:block lg:h-full lg:min-h-0 lg:overflow-hidden`}>
                    <CalculatorResults
                        monster={selectedMonster}
                        build={build}
                        isFavorite={
                            selectedMonster
                                ? favoriteMonsterIds.includes(selectedMonster.id)
                                : false
                        }
                        onToggleFavorite={toggleSelectedMonsterFavorite}
                        onMonsterSelectAction={selectEvolutionMonster}
                        onSharePreviewChange={setSharePreview}
                    />
                </div>

                <div className={`${mobilePanel === "build" ? "block" : "hidden"} w-full min-w-0 max-w-full overflow-visible lg:block lg:h-full lg:min-h-0 lg:overflow-hidden`}>
                    <BuildEditor
                        monster={selectedMonster}
                        build={build}
                        onBuildChangeAction={setBuild}
                        onResetAction={resetBuild}
                        onOpenSaveBuildsAction={() => setSavedBuildsMode("save")}
                        onOpenLoadBuildsAction={() => setSavedBuildsMode("load")}
                        onShareBuildAction={shareBuild}
                    />
                </div>
            </main>

            <SiteFooter />

            {savedBuildsMode && (
                <SavedBuildsPanel
                    mode={savedBuildsMode}
                    currentBuild={build}
                    currentMonster={selectedMonster}
                    monsters={monsters}
                    slots={savedBuildSlots}
                    onCloseAction={() => setSavedBuildsMode(null)}
                    onSaveSlotAction={saveBuildToSlot}
                    onLoadSlotAction={loadBuildFromSlot}
                    onClearSlotAction={clearBuildSlot}
                    onRenameSlotAction={renameBuildSlot}
                    onToggleFavoriteAction={toggleBuildFavorite}
                    onCompareBuildsAction={compareSavedBuilds}
                />
            )}
        </div>
    );
}
