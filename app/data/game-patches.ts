export type PatchSection = {
    title: string;
    date?: string;
    changes: string[];
};

export type Patch = {
    version: string;
    date?: string;
    label?: string;
    sections: PatchSection[];
};

export const gamePatches: readonly Patch[] = [
    {
        version: "Update 0.64",
        date: "January 1, 2027",
        label: "Latest",
        sections: [
            {
                title: "Trader Event",
                changes: [
                    "The Trader Event is live.",
                    "Fight Ignisrex, a Mythical Fire monster, every hour in Starfall Outpost.",
                    "Bonewraith can now evolve into Kitsuwraith, a Secret Dark monster.",
                ],
            },
            {
                title: "Event Boosts",
                changes: [
                    "Battles grant +100% Event Coins and +100% XP.",
                    "Rank Luck increases by 50%.",
                    "Hatching time decreases by 50%.",
                    "Estimated end times are January 1 at 6 PM CST for hatching and January 4 at 6 PM CST for Event Coins, XP, and Rank Luck.",
                ],
            },
            {
                title: "Admin Abuse",
                changes: ["January 1 at 14:00 UTC and January 3 at 02:00 UTC."],
            },
            {
                title: "Redeem Codes",
                changes: ["NewYear — 2 New Year Eggs", "HappyNewYear — 10,000 Event Coins"],
            },
            {
                title: "Cam Lab research · Evolved pets in PvP",
                changes: [
                    "Owned Kitsuwraith and Vampbloom showed half the damage and HP predicted from the Index simulator. Ignisrex, a non-evolved monster, matched the original estimate.",
                    "For evolved pets in PvP, Cam Lab now applies an extra ×0.5 after the existing ×0.5 EM adjustment. Multiply the stored PvP base stats by the selected EM percentage divided by 400. At 220% EM, that gives 55% of base damage and HP before other bonuses.",
                    "This estimate comes from the Pet PvP stat screen. The effect in battle remains unverified. PvE, non-evolved pets, and trait transfer are unchanged.",
                ],
            },
        ],
    },
    {
        version: "Update 0.63",
        date: "December 25, 2026",
        sections: [
            {
                title: "Christmas Event Part 2",
                changes: [
                    "Hatch Starbelle and Santayeti from the Evergreen Star Egg.",
                    "Starbelle, Santayeti, and Snowboxer can pass on Fortify IV through breeding.",
                ],
            },
            {
                title: "New Dungeon",
                changes: ["Find Snowboxer’s Egg in Snowman’s Workshop at Cinderclaw Castle."],
            },
            {
                title: "Veloros Evolution",
                changes: [
                    "Veloros now evolves into Vampbloom.",
                    "Crimson Siphon restores HP equal to 25% of damage dealt and grants +40% damage against burning or poisoned enemies.",
                ],
            },
            {
                title: "Path of Progress",
                changes: [
                    "Complete all three Starfall Outpost objectives and claim the group reward for +2% HP.",
                    "Claiming all 17 island rewards, including Pumpkin Mirage and Starfall Outpost, grants a total of +34% HP.",
                ],
            },
            {
                title: "Admin Abuse",
                changes: ["Two Admin Abuse sessions will run for players in different time zones."],
            },
            {
                title: "Redeem Codes",
                changes: ["xmas1", "xmas2"],
            },
        ],
    },
    {
        version: "Update 0.62",
        date: "December 18, 2026",
        sections: [
            {
                title: "Christmas Event Part 1",
                changes: [
                    "Christmas Event Part 1 is now live.",
                    "The Christmas Boss has arrived.",
                    "Gingolem, a Mythical Ice monster, appeared as a special spawn on Skyheart Isle during the event.",
                ],
            },
            {
                title: "New Rift — Starfall Outpost",
                changes: ["Starfall Outpost Rift 3 is now available, featuring Clockward and Frostag."],
            },
            {
                title: "Memory Chest 1 and breeding traits",
                changes: [
                    "Twirly Bird is available from Memory Chest 1 in the Abyss Shop.",
                    "Cam Lab lists Rookshade as a source of Fortify IV, Seraphion as a source of Fragility against burning or poisoned enemies, and Tempestrum as a source of Scorch.",
                ],
            },
            {
                title: "Admin Abuse",
                changes: ["Admin Abuse will be held twice for different time zones."],
            },
            {
                title: "Redeem Codes",
                changes: ["clockward", "frostag", "gingolem", "xmasgift"],
            },
        ],
    },
    {
        version: "Update 0.61",
        sections: [
            {
                title: "Solarius & the Christmas Battle Pass",
                changes: [
                    "Solarius is the new Starfall Outpost boss.",
                    "The Christmas Battle Pass is live.",
                ],
            },
            {
                title: "Level cap and Yuletide Jammer",
                changes: [
                    "The maximum monster level increased to 125.",
                    "Yuletide Jammer is a Secret weapon with +30% damage, two rollable attributes, and Interference Pulse.",
                    "On cast, Interference Pulse has a 25% chance to increase engaged monsters’ skill cooldowns by 20% for 4 seconds.",
                ],
            },
            {
                title: "Thornewarden Evolutions",
                changes: ["Thornewarden can now evolve into Arborwarden, Emberwarden, or Rimewarden."],
            },
            {
                title: "Admin Abuse",
                changes: ["Admin Abuse will be held twice for different time zones."],
            },
            {
                title: "Redeem Codes",
                changes: ["solarius", "warden", "xmas"],
            },
        ],
    },
    {
        version: "Update 0.60",
        sections: [
            {
                title: "Starfall Outpost",
                changes: [
                    "Starfall Outpost is now open.",
                    "Robbit, Bytebun, and Xenox are natural spawns. Stellune is a special spawn.",
                ],
            },
            {
                title: "Celestian Evolution",
                changes: ["Celestian can now evolve into Seraphion, a Secret Light monster."],
            },
            {
                title: "Admin Abuse",
                changes: ["Admin Abuse will be held twice for different time zones."],
            },
            {
                title: "Redeem Codes",
                changes: ["celestian", "robbit", "stellune"],
            },
        ],
    },
    {
    "version": "Update 0.59",
    "date": "November 27, 2026",
    "sections": [
        {
            "title": "World Boss Event",
            "changes": [
                "The World Boss event is now live."
            ]
        },
        {
            "title": "Stormhorn Evolution",
            "changes": [
                "Stormhorn can now evolve into Tempestrum, a Secret Electric monster."
            ]
        },
        {
            "title": "New Monster — Tidewisp",
            "changes": [
                "Tidewisp, a Mythical Water monster, is available as a special spawn on Pumpkin Mirage."
            ]
        },
        {
            "title": "Pumpkin Mirage Pet Quest",
            "changes": [
                "Complete the Pumpkin Mirage Pet Quest after the first five Pet Quests to earn +8% Damage.",
                "Completing all six Pet Quests grants a total of +24% Health and +24% Damage."
            ]
        },
        {
            "title": "Admin Abuse",
            "changes": [
                "Admin Abuse will be held twice for different time zones."
            ]
        },
        {
            "title": "Redeem Codes",
            "changes": [
                "bossevent",
                "tidewisp"
            ]
        }
    ]
},
    {
    "version": "Update 0.58",
    "date": "November 20, 2026",
    "sections": [
        {
            "title": "New Dungeon Boss",
            "changes": [
                "A new boss has been added to Apocalypse difficulty in the Dungeon."
            ]
        },
        {
            "title": "Turretor Evolutions",
            "changes": [
                "Turretor can now evolve into Territor (Mythical Ground), Cryotor (Mythical Ice), and Cinderor (Secret Mechanical)."
            ]
        },
        {
            "title": "New Monster — Rookshade",
            "changes": [
                "Rookshade, a Secret Dark monster, is available from Rookshade’s Egg in Cinderclaw Castle on Cataclysm difficulty."
            ]
        },
        {
            "title": "Trader Event",
            "changes": [
                "The Trader Event is now live."
            ]
        },
        {
            "title": "PvP Season",
            "changes": [
                "A new PvP season is now live."
            ]
        },
        {
            "title": "Admin Abuse",
            "changes": [
                "Admin Abuse will be held twice for different time zones."
            ]
        },
        {
            "title": "Redeem Codes",
            "changes": [
                "Turretor"
            ]
        }
    ]
},

    {
        version: "Update 0.57",
        date: "November 13, 2026",
        sections: [
            {
                title: "Pumpkin Mirage Rift 3",
                changes: ["Rhinolith (Mythical Ground) and Ravenclis (Mythical Dark) are available from the new Pumpkin Mirage Rift."],
            },
            {
                title: "Violetaegis Evolution",
                changes: ["Violetaegis can now evolve into Violetaether, a Secret Light monster."],
            },
            {
                title: "Case Event",
                changes: ["The Case Event is live."],
            },
            {
                title: "Admin Abuse",
                changes: ["Admin Abuse will be held twice for different time zones."],
            },
            {
                title: "Redeem Codes",
                changes: ["raven", "violet", "rhino"],
            },
        ],
    },
    {
        version: "Update 0.56",
        date: "November 7, 2026",
        sections: [
            {
                title: "Memory Chest 1",
                date: "November 11, 2026",
                changes: ["Lunaron and Palejack can be found in Memory Chest 1 in the Abyss Shop."],
            },
            {
                title: "New Boss and Evolution",
                changes: [
                    "Bonewraith, a Mythical Dark boss, has arrived on Pumpkin Mirage.",
                    "Soulguard can now evolve into SoulPaladin, a Secret Fire monster.",
                ],
            },
            {
                title: "Treasure Hunt and Admin Abuse",
                changes: [
                    "The Treasure Hunt event is live.",
                    "Admin Abuse will be held twice to accommodate different time zones.",
                ],
            },
            {
                title: "Level Cap",
                changes: ["The maximum monster level is now 120."],
            },
            {
                title: "Shroomvale Pet Quest",
                changes: [
                    "Complete the Shroomvale Pet Quest after the first four Pet Quests to earn +8% Health.",
                    "Completing all five Pet Quests grants a total of +24% Health and +16% Damage.",
                ],
            },
            {
                title: "New Code",
                changes: ["Bonewraith"],
            },
        ],
    },
    {
        version: "Update 0.55",
        date: "October 31, 2026",
        sections: [
            {
                title: "Halloween Event — Part II & Pumpkin Mirage",
                changes: [
                    "Halloween Event Part II is now live!",
                    "Added a new island: Pumpkin Mirage.",
                    "Added Gloombat (Epic Dark), Emberkit (Epic Fire), Grimveil (Legendary Dark), and Palejack (Mythical Dark) on Pumpkin Mirage.",
                ],
            },
            {
                title: "New Global Boss — Capejack",
                changes: [
                    "Capejack, a Mythical Dark monster, has arrived as the new global boss on Skyheart Isle.",
                    "Capejack spawns every hour and remains available for 10 minutes.",
                ],
            },
            {
                title: "Halloween Discounts & New Items",
                changes: [
                    "The Halloween limited-time discount is now live!",
                    "Added items that reduce breeding time and directly upgrade mutations.",
                ],
            },
            {
                title: "Endless Spire",
                changes: ["Updated the Endless Spire monster lineup for the next week."],
            },
        ],
    },
    {
        version: "Update 0.54",
        date: "October 24, 2026",
        sections: [
            {
                title: "Halloween Event — Part 1",
                changes: [
                    "Halloween Event Part 1 is live!",
                    "The Halloween World Boss now spawns on the Central Island.",
                ],
            },
            {
                title: "New Evolution",
                changes: ["Gravion's new evolution, Gravitas, is now available!"],
            },
            {
                title: "Path of Progress",
                changes: ["Added the Shroomvale Path of Progress quest and its +2% HP completion reward, bringing the total to 15 rewards (+30% HP)."],
            },
            {
                title: "Admin Abuse",
                changes: ["Admin Abuse will be held twice for different time zones."],
            },
            {
                title: "New Code",
                changes: ["Halloween"],
            },
            {
                title: "Update 0.54.1",
                date: "October 24, 2026",
                changes: [
                    "Fixed some bugs.",
                    "New Code: eventb",
                    "Old Code: Halloween",
                ],
            },
        ],
    },
    {
        version: "Update 0.53",
        date: "October 16, 2026",
        sections: [
            {
                title: "Dungeon & Apocalypse Difficulty",
                changes: [
                    "Added Apocalypse difficulty to the Dungeon.",
                    "Luminara is available from Luminara's Egg in Cinderclaw Castle on Apocalypse difficulty.",
                ],
            },
            {
                title: "Trader Event",
                changes: ["The Trader Event is live!"],
            },
            {
                title: "Spire Shop",
                changes: ["Reduced the EXP Fruit price in the Spire Shop."],
            },
            {
                title: "New Evolutions",
                changes: [
                    "Added Umbra Sentinel, the evolution of Umbra Reaver.",
                    "Added Lumen Sentinel, the evolution of Lumen Knight.",
                ],
            },
            {
                title: "EXP Dungeon",
                changes: ["The EXP Dungeon is now open daily!"],
            },
            {
                title: "Admin Abuse",
                changes: ["Admin Abuse will be held twice for different time zones."],
            },
        ],
    },
    {
        version: "Update 0.52",
        date: "October 9, 2026",
        sections: [
            {
                title: "Shroomvale Rift & Rewards",
                changes: [
                    "Added a new Rift to Shroomvale.",
                    "Updated rewards for various chest rarities.",
                ],
            },
            {
                title: "Events",
                changes: [
                    "The Rift Event is live!",
                    "Admin Abuse will be held twice for different time zones.",
                ],
            },
            {
                title: "New Code",
                changes: ["cernunnos"],
            },
            {
                title: "Update 0.52.1",
                date: "October 13, 2026",
                changes: [
                    "Added a daily limit for valid PvP attempts. Score is only earned within valid attempts.",
                    "Added PvP prime time. Score rewards are increased during prime time.",
                    "New Code: newpvp",
                    "Old Code: cernunnos",
                ],
            },
        ],
    },
    {
        version: "Update 0.51",
        date: "October 3, 2026",
        sections: [
            {
                title: "Shroomvale & Evolution",
                changes: [
                    "Added a new boss on Shroomvale.",
                    "A new evolution for Rainimp is now available.",
                ],
            },
            {
                title: "Events",
                changes: [
                    "The Boss Event is live!",
                    "Admin Abuse will be held twice for different time zones.",
                ],
            },
            {
                title: "Codes",
                changes: [
                    "New Code: absbug",
                    "Old Code: thornewarden",
                ],
            },
            {
                title: "Update 0.51.1",
                changes: [
                    "Updated Thornewarden to drop Rainimp's evolution material.",
                ],
            },
        ],
    },
    {
        version: "Update 0.50",
        date: "September 25, 2026",
        sections: [
            {
                title: "Aether Event & Shroomvale",
                changes: [
                    "Added the Aether Event.",
                    "Added a new island: Shroomvale.",
                ],
            },
            {
                title: "Evolution & Berserkor",
                changes: [
                    "A new evolution for Aetherpanther is now available.",
                    "Defeat Berserkor on the new island to receive evolution materials.",
                ],
            },
            {
                title: "PvP",
                changes: [
                    "Fixed a bug where some pet skills did not work in PvP Mode.",
                ],
            },
            {
                title: "Update 0.50.1",
                date: "September 28, 2026",
                changes: [
                    "Fixed the code bug.",
                    "New Code: codebug",
                    "Old Code: toadstool berserker",
                ],
            },
        ],
    },
    {
        version: "Update 0.49",
        date: "September 19, 2026",
        sections: [
            {
                title: "World Boss Event",
                changes: [
                    "The World Boss Event is live!",
                    "Defeat World Bosses to receive Trait Server Buffs.",
                ],
            },
            {
                title: "PvP",
                changes: [
                    "Added the PvP Battle Pass.",
                    "Added PvP Rank Rewards.",
                    "Added PvP Season Leaderboard Rewards.",
                ],
            },
            {
                title: "New Content & Coilwork City",
                changes: [
                    "Added a new Trait.",
                    "Added new Mythic Gear.",
                    "Added achievements for Coilwork City.",
                    "Added quests for Coilwork City.",
                ],
            },
            {
                title: "New Code",
                changes: ["Twirly"],
            },
        ],
    },
    {
        version: "Update 0.48",
        date: "September 11, 2026",
        sections: [
            {
                title: "PvP",
                changes: [
                    "PvP Mode is now live — teleport to PvP Island via the map.",
                ],
            },
            {
                title: "Dungeon & Evolution",
                changes: [
                    "Added a new boss to Dungeon Cataclysm difficulties.",
                    "Beatopus has unlocked a new evolution.",
                ],
            },
            {
                title: "Events",
                changes: [
                    "Super Event Boosts are active during Admin Abuse and scheduled Wednesday time slots.",
                ],
            },
            {
                title: "Update 0.48.1",
                date: "September 11, 2026",
                changes: [
                    "Fixed some bugs.",
                    "New Code: pxpvef",
                    "Old Code: veloros",
                ],
            },
        ],
    },
    {
        version: "Update 0.47",
        date: "September 5, 2026",
        sections: [
            {
                title: "Rift Event",
                changes: [
                    "Added a Rift to Coilwork City.",
                    "The Rift Event is now live.",
                ],
            },
            {
                title: "Rewards & Shop",
                changes: [
                    "Added tiers for the Tower's daily rewards.",
                    "Reduced the prices of some items in the Dungeon Shop.",
                    "Added Roblox Plus to the shop purchase options.",
                ],
            },
            {
                title: "Coming Next & New Code",
                changes: [
                    "PVP Mode is planned for next week, as announced in Update 0.47.",
                    "New Code: stellawolf",
                ],
            },
        ],
    },
    {
        version: "Update 0.46",
        date: "August 28, 2026",
        sections: [
            {
                title: "Boss & Evolution",
                changes: [
                    "Coilwork City now features a brand-new boss.",
                    "Added a new evolution for AbyssalDrake.",
                ],
            },
            {
                title: "Progression & Rewards",
                changes: [
                    "Added time-limited titles for the top 30 players in weekly Index Points.",
                    "Added an exclusive title for Roblox Plus users.",
                ],
            },
            {
                title: "Crafting, Drops & Shop",
                changes: [
                    "Added a crafting recipe for Super Breeding Fruit.",
                    "Normal monsters now drop more items.",
                    "Added Islands 1–5 rifts to the Spire Tower Shop.",
                ],
            },
            {
                title: "Update 0.46.1",
                date: "August 28, 2026",
                changes: [
                    "Fixed some bugs.",
                    "New Code: Achievebug",
                    "Old Code: Turret",
                ],
            },
            {
                title: "Update 0.46.2",
                date: "August 29, 2026",
                changes: [
                    "Fixed some bugs.",
                    "New Code: mutatebug",
                    "Old Codes: achievebug, turret",
                ],
            },
        ],
    },
    {
        version: "Update 0.45",
        date: "August 21, 2026",
        sections: [
            {
                title: "Coilwork City",
                changes: [
                    "New Island: Coilwork City is now available.",
                    "Mechizza — Epic Fire monster obtained as a Natural Spawn on Coilwork City.",
                    "Geariff — Epic Common monster obtained as a Natural Spawn on Coilwork City.",
                    "Lynxgear — Legendary Common monster obtained as a Natural Spawn on Coilwork City.",
                    "Plaguecannon — Mythical Common monster obtained as a Natural Spawn on Coilwork City.",
                ],
            },
            {
                title: "Splash Isle",
                changes: [
                    "Added new map quests for Splash Isle.",
                    "Added a new Splash Isle Pet Quest.",
                    "Added a new Splash Isle Path of Progress quest.",
                ],
            },
            {
                title: "Events & Shop",
                changes: [
                    "The Cog Event is now live.",
                    "The Limited-Time Shop now opens periodically.",
                ],
            },
        ],
    },
];

