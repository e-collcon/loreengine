# LoreEngine — Roadmap (v1)

**Status:** v3.2, 7 Dec 2026. The live roadmap for LoreEngine: what is built, what comes next, and in what order. `ROADMAP_v0.md` stays frozen and is kept for its rationale; where the two differ, this file wins.

**Numbering: whole numbers in build order, Phase 1 to Phase 39 (D231, gap G1; D233 added Phases 30–32 and moved Stage 3 to 33–39).**
- **Phases 1–12 kept their numbers.** From Phase 13 on, a phase's number is its place in the build order.
- **What still uses the old numbers:** decision-log entries before D231, revision-history rows, quotes, `ROADMAP_v0.md` and the frozen `_v0` copies. §6 maps them.
- **The old decimals are retired.** Roadmap v0's 13.5, 20.5, 20.18 and so on, when they appear in history, read version-style, as D218 said: 20.5 < 20.18 < 20.19 < 20.20.

### Revision history

| | Change | Why |
| --- | --- | --- |
| v3.2 | **Stage 2 reviewed (D233).** New phases: **30 Stealth, 31 Crafting, 32 Cutscenes**; Stage 3 moves to **33–39**. Direction for Phases 26–29: owned and summoned mounts on one model; weather as a pure function of time; trade profit only from carrying goods between regions; territories that change hands with no off-screen simulation. Phase 26 is designed first. Achievements and statistics go to Phase 34; difficulty and accessibility to Phase 11. | E, 7 Dec 2026 |
| v3.1 | Phase 29 renamed **NPC Crime & Faction Wars** (D232): wars between factions, gangs among them. | E, 7 Dec 2026 |
| v3.0 | **Every phase renumbered** to whole numbers in build order, Phase 1 to Phase 36 (D231, gap G1). Combat Encounters is Phase 13, Crowd Scripting Phase 25, Stage 2 is 26–29 and Stage 3 30–36. §6 maps the old numbers. | E, 7 Dec 2026 |
| v2.5 | Gaps settled (D230). Lockable doors join Phase 15 (v2, chunk 15D). Jump links (G4) go to Phase 21 and hirelings (G8) to Phase 23. Turn-based parts removed from Phases 6, 8, 9, 10, 12, 13 and 14, which move up a version each, with frozen `_v0` copies. Renumbering (G1) comes last. | E, 7 Dec 2026 |
| v2.4 | Phase 20.20 v2: every question answered (D229). | E, 7 Dec 2026 |
| v2.3 | Phase 20.20 Crowd Scripting designed (D227, D228): effort Extra High, three chunks. Every Stage 1 phase now has a design. | `PHASE20.20_DESIGN.md` v1 |
| v2.2 | Phase 20.19 v2: every question answered (D226); the multiclass penalty is a toggle, off by default. | E, 7 Dec 2026 |
| v2.1 | Phase 20.19 Perk Trees designed (D225): effort Extra High, three chunks. | `PHASE20.19_DESIGN.md` v1 |
| v2.0 | **Crowd Scripting placed as Phase 20.20**, the last of Stage 1; **NPC Crime & Gang Wars placed as Phase 24**, the last of Stage 2; Stage 3 renumbered **25–31** (D224). | E, 7 Dec 2026 |
| v1.9 | Phase 20.18 v2: every question answered (D223); busy streets by suspicion, jail progress loss. | E, 7 Dec 2026 |
| v1.8 | Phase 20.18 Crime & Bounty designed (D222): effort Extra High, three chunks. NPC crime and gang wars added as later, unplaced work. | `PHASE20.18_DESIGN.md` v1 |
| v1.7 | Baby Mode renamed Story Mode (D221). | E, 7 Dec 2026 |
| v1.6 | Phase 20.5 v2: every question answered, Baby Mode added (D220). | E, 7 Dec 2026 |
| v1.5 | Phase 20.5 designed (D219): effort Extra High, three chunks, larger than v0's estimate because of switch control. Hirelings added as later, unplaced work. Phase 19's row corrected to v2. | `PHASE20.5_DESIGN.md` v1 |
| v1.4 | Crime & Bounty named **Phase 20.18** and Perk Trees **Phase 20.19**; version-style numbering noted (D218). | E, 7 Dec 2026 |
| v1.3 | Crowd scripting added as later, unplaced work (D217). | E, 6 Dec 2026 |
| v1.2 | Phase 20 designed. **Perk Trees placed before Phase 21**, as the last phase of Stage 1 (D216). | E, 6 Dec 2026; `PHASE20_DESIGN.md` v1 |
| v1.1 | Phase 19 designed (D214): effort Extra High, two chunks. | `PHASE19_DESIGN.md` v1 |
| v1 | Created. Build order as decided so far: v0.3 opens with Phase 6 (V1); Phase 16 before Phase 13 (D209); Phase 13 also builds the relation resolver's grudge layer (D213); Crime & Bounty added after Phase 20.5 (D213); perk trees and turn-based combat listed as later work. | E, 6 Dec 2026: "Put in roadmap" (P18-Q4) |

Revision rows before v3.0 use the old numbers (§6).

### How to keep it current

1. **A phase design that changes order, dependencies, or adds a phase** updates this file in the same change, with its D-number.
2. **Open questions and unowned gaps** go in `ROADMAP_GAP.md`, not here.
3. **Numbers follow the build order** (D231). A phase that is added or moved takes its place in that order, and every later number moves with it in the same change. That change searches every document for the old numbers, including prose, tables and file names, and extends §6.

---

## 1. Where things stand

| Release | Contents | Status |
| --- | --- | --- |
| **v0.1** | Foundation, Phases 1–5 (`FOUNDATION_DESIGN.md`) | Built |
| **v0.2** | The stable release: QA fixes, the interim UI, Civ-style terrain, CI (`V0.2_PLAN.md`). No new phase features (V1). | In progress |
| **v0.3** | Opens with Phase 6, alongside the full UI redesign (V1, V4) | Next |

## 2. Stage 1 build order

Every phase below has a design document. Effort is the design document's own estimate. Since D231 the phase number is the build order, so the table needs no separate order column. "Was" is the number before D231.

| Phase | Title | Was | Design | Effort | Notes |
| --- | --- | --- | --- | --- | --- |
| 6 | Core Stat System | 6 | v7 | Extra High | Opens v0.3 |
| 7 | Equipment, Damage Types & Immunity | 7 | v5 | High; Extra High for §5 | |
| 8 | Items, Currency & Inventory | 8 | v8 | High | Check C1 at reconciliation |
| 9 | Enemy Database, Resistance & Loot | 9 | v6 | High; Extra High for §5–§6 | |
| 10 | Spells, Abilities & Delivery | 10 | v7 | Extra High | Checks C2 and C3 at build |
| 11 | Runtime Shell, Save State & Input | 11 | v2 | Extra High | Also owns the difficulty and accessibility settings (D233), to be specified at its reconciliation (gaps G14, G15) |
| 12 | Gameplay Constants, Variables & Flags | 12 | v9 | High | |
| 13 | Combat Encounters & Non-Lethal Defeat | 16 | v2 | High | Before Phase 14, its first consumer (D209) |
| 14 | Dialogue, Shops & World Interaction | 13 | v5 | Extra High | Also builds the relation resolver's grudge and grid layers and mutual hostility, for `provoke` (D213) |
| 15 | Quests & Journal | 13.5 | v2 | High | |
| 16 | World Clock, Calendar & Rest | 14 | v3 | High | |
| 17 | World Map, Interiors & Fast Travel | 15 | v2 | High; four chunks | Lockable doors, gates and portcullises in chunk 17D (D230). One open question |
| 18 | Proficiencies: Skills That Grow by Use (TEA) | 17 | v2 | High | |
| 19 | Faction Relations, Standing & Friendly Fire | 18 | v2 | Extra High | |
| 20 | Audio | 19 | v2 | Extra High | F built the basic mixer; Phase 20 makes sound positional, streams music, adds ambience, voice and UI sounds, and prepares every later phase's audio |
| 21 | NPC Schedules & Crowds | 20 | v2 | Extra High | Residents, crowds as a pure function; seams for Phases 22, 23 and 26–28 |
| 22 | Companions & Followers | 20.5 | v3 | Extra High; three chunks | Switch control (the protagonist and the controlled character are separate roles), packs, escorts, summons and pets, Story Mode. Reuses Phase 13's incapacitation, Phase 19's relations and Phase 21's residents. Makes Phase 15's escort objectives playable |
| 23 | **Crime & Bounty** | 20.18 | v2 | Extra High; three chunks | Four dials (standing, bounty, heat, hunters) with five presets after Oblivion, GTA San Andreas, Skyrim, New Vegas and Cyberpunk; witness calls that can be interrupted; busy streets that remember unseen crimes; arrests, jail, theft, trespass, disguises. See §3 |
| 24 | **Perk Trees** | 20.19 | v2 | Extra High; three chunks | One perk engine for Oblivion, Amalur, plain level perks, Skyrim, Fallout 4, Starfield and Neverwinter Nights: perks with three ways in, conditions as requirements, point pools, trees as layouts, optional tracks (classes, with a multiclass penalty toggle), a modifier registry. Placed before Phase 26 (D216) |
| 25 | **Crowd Scripting** | 20.20 | v2 | Extra High; three chunks | The crowd stays a formula: timed directives (gather, avoid, follow, queue, density), commuters, scripted promotion as lasting or temporary NPCs, capped mobs when a crowd's faction turns hostile, passersby who witness and call or run to report, display-only ambient reactions. Builds on Phases 21, 23 and 24 (D217, D224, D227) |

### Why this order

- **Phase 13 before Phase 14.** Phases 14, 16 and 17 consume "in combat"; Phase 13 needs only the foundation (D209).
- **Phase 14 builds part of Phase 19.** Its `provoke` writes a grudge, so the resolver pieces it needs come with it (D213).
- **Phase 24 Perk Trees before Phase 26.** E's call (D216). Perk trees need only Phase 18.
- **Phase 25 Crowd Scripting closes Stage 1** (D224). It needs Phase 21's crowds and Phase 23's calls and watched regions.
- **Everything else** keeps Roadmap v0's order.

## 3. New phase: Phase 23, Crime & Bounty

**Decided by E on 6 Dec 2026 (P19-Q4, D213): a separate phase, added on top of the current ones.**

**Scope (designed in `PHASE23_DESIGN.md` v2):** consequences for crimes beyond standing. Fines and bounties per faction or region, guards who demand payment or make an arrest, and jail or another penalty.

**Builds on:**
- **Phase 19:** witnesses, and standing per faction, which already covers being disliked.
- **Phase 14:** dialogue, to pay or resist.
- **Phase 13:** knockouts, for an arrest that is not a death.
- **Phase 21:** guards who patrol and respond.

Placed after Phase 22, so that Phase 21's guards are in place.

## 4. Later and unplaced

| Work | Status | Needs | Source |
| --- | --- | --- | --- |
| Turn-based combat and arena staging | Later, not now; LoreEngine focuses on action RPG | — | D209 |

## 5. Stages 2 and 3

**Stage 2 was reviewed on 7 Dec 2026 (D233).** It grew from four phases to seven, and each original phase has E's direction on its main fork. None is designed yet. Roadmap v0's promise for it stands: at the end of Stage 2, E's game can be built on the engine, so it is the last stage for gameplay systems.

**Design order:** Phase 26 first, then by number.

**Stage 3 is still provisional**, not yet reviewed for LoreEngine.

"Was" is the number before D231. Stage 3 has moved three times:
- `ROADMAP_v0.md`: 24–30.
- D224: 25–31.
- D231: 30–36.
- D233: 33–39.

| Stage | Phase | Title | Was | Note |
| --- | --- | --- | --- | --- |
| 2 — Engine expansion | 26 | Traversal, Mounts & Vehicles | 21 | **Designed first.** Movement modes and altitude are already in F (Roadmap v0's 21A). What is left: swimming stamina and drowning, authored flight, and jump links in pathfinding (gap G4, D230). **Owned and summoned mounts are one model (D233):** an owned mount is a follower kind on Phase 22's party, a summoned one comes through Phase 22's `summon`, and carts and boats are mounts with seats. Also the seams Phases 17 and 20–25 left: the party riding and swimming together, mounted chases and horse theft, caravans with travel time, traffic on crowd lanes |
| | 27 | Weather & Seasonal Terrain | 22 | **Weather is a pure function of seed, region and game time (D233),** like Phase 21's crowds: the same on every map, never stepped per tick, never saved. Seasons swap ground textures and decoration per terrain (Civ-style terrain, D205). Feeds the seams in Phases 17, 20, 21, 23, 24 and 25 |
| | 28 | Economy & Trade | 23 | **Trade profit comes only from carrying goods between regions (D233).** Never from currency exchange, where a changer always takes a spread, and never from buying and selling at one shop. The rule gets its own validation pass. Also hirelings: paid followers with contracts and wages, a new follower kind on Phase 22's party (gap G8, D230) |
| | 29 | **NPC Crime & Faction Wars** | 24 | New (D224), renamed from Gang Wars (D232): NPCs who steal and get arrested; factions, gangs among them, at war with their own heat against each other, calling reinforcements in their own fights. **Territories change hands in play**, through fights the player sees and authored events, **with no off-screen battle simulation (D233).** The territories are Phase 23's. Builds on Phases 23 and 25 |
| | 30 | **Stealth** | — | New (D233): sneaking, detection beyond line of sight by light and noise, pickpocketing, a lockpicking minigame. Builds on Phases 16 and 27 (night and weather), 17 (locks), 19 and 23 (witnesses), and 25 (passersby). Phase 20's footsteps stay presentation; NPCs hearing the player is new here |
| | 31 | **Crafting** | — | New (D233): recipes over Phase 8's items and cargo. Builds on Phases 8, 18 (proficiencies such as smithing), 24 (perks) and 28 (materials in the economy) |
| | 32 | **Cutscenes** | — | New (D233): scripted scenes with camera, actors and timing. Builds on Phases 14 (dialogue), 20 (music and voice), 21 (`set-activity`) and 22 (the party in a scene) |
| 3 — Platform | 33 | Localization | 25 | Roadmap v0's 24 |
| | 34 | Accounts & Identity | 26 | Roadmap v0's 25. Also achievements and statistics, which Phase 11 left unowned (D233) |
| | 35 | Cloud Storage & Sync | 27 | Roadmap v0's 26 |
| | 36 | Publishing & Versioning | 28 | Roadmap v0's 27 |
| | 37 | Discovery & Library | 29 | Roadmap v0's 28 |
| | 38 | Moderation & Safety | 30 | Roadmap v0's 29 |
| | 39 | Mobile & Touch | 31 | Roadmap v0's 30 |

**What else D233 settled:**
- **Each new design adds its rows** to the later-phase seam tables of Phases 20–25 in the same change.
- **Difficulty and accessibility** are not phases. Phase 11 owns both settings: chosen at a new game and in Options, and saved. Other phases read them: for difficulty, Phase 7's hit step and Phase 9's enemies.

## 6. Old numbers

The numbers used before D231: by every phase document until 7 Dec 2026, by decision-log entries D1–D230, by revision-history rows, and by the frozen `_v0` copies.

| Phase now | Title | Before D231 | Document now | Document before |
| --- | --- | --- | --- | --- |
| 1–5 | Foundation | 1–5 | `FOUNDATION_DESIGN.md` | Same |
| — | Schema v2 Consolidation | 5.5 | `PHASE5.5_DESIGN.md` (history) | Same. Dissolved into the foundation, so it has no number |
| 6–12 | Core Stat System … Gameplay Constants, Variables & Flags | 6–12 | `PHASE6_DESIGN.md` … `PHASE12_DESIGN.md` | Same |
| 13 | Combat Encounters & Non-Lethal Defeat | 16 | `PHASE13_DESIGN.md` | `PHASE16_DESIGN.md` |
| 14 | Dialogue, Shops & World Interaction | 13 | `PHASE14_DESIGN.md`, `PHASE14_DESIGN_v0.md` | `PHASE13_DESIGN.md`, `PHASE13_DESIGN_v0.md` |
| 15 | Quests & Journal | 13.5 | `PHASE15_DESIGN.md` | `PHASE13.5_DESIGN.md` |
| 16 | World Clock, Calendar & Rest | 14 | `PHASE16_DESIGN.md`, `PHASE16_DESIGN_v0.md` | `PHASE14_DESIGN.md`, `PHASE14_DESIGN_v0.md` |
| 17 | World Map, Interiors & Fast Travel | 15 | `PHASE17_DESIGN.md` | `PHASE15_DESIGN.md` |
| 18 | Proficiencies: Skills That Grow by Use (TEA) | 17 | `PHASE18_DESIGN.md` | `PHASE17_DESIGN.md` |
| 19 | Faction Relations, Standing & Friendly Fire | 18 | `PHASE19_DESIGN.md` | `PHASE18_DESIGN.md` |
| 20 | Audio | 19 | `PHASE20_DESIGN.md` | `PHASE19_DESIGN.md` |
| 21 | NPC Schedules & Crowds | 20 | `PHASE21_DESIGN.md` | `PHASE20_DESIGN.md` |
| 22 | Companions & Followers | 20.5 | `PHASE22_DESIGN.md` | `PHASE20.5_DESIGN.md` |
| 23 | Crime & Bounty | 20.18 | `PHASE23_DESIGN.md` | `PHASE20.18_DESIGN.md` |
| 24 | Perk Trees | 20.19 | `PHASE24_DESIGN.md` | `PHASE20.19_DESIGN.md` |
| 25 | Crowd Scripting | 20.20 | `PHASE25_DESIGN.md` | `PHASE20.20_DESIGN.md` |
| 26 | Traversal, Mounts & Vehicles | 21 | Not designed | — |
| 27 | Weather & Seasonal Terrain | 22 | Not designed | — |
| 28 | Economy & Trade | 23 | Not designed | — |
| 29 | NPC Crime & Faction Wars (named Gang Wars before D232) | 24 | Not designed | — |
| 30–32 | Stealth, Crafting, Cutscenes | — (new, D233) | Not designed | — |
| 33–39 | Localization … Mobile & Touch | 25–31 (Roadmap v0: 24–30); 30–36 from D231 until D233 | Not designed | — |

**Also renumbered:**
- **Chunk names** follow their phase: 16A is now 13A, and 20.18B is now 23B.
- **Question ids** in `ROADMAP_GAP.md` follow their phase: P16-Q6 is now P13-Q6, and P20.19-Q3 is now P24-Q3.
- **Reader-manifest test ids** follow their chunk: `16A.combat.linger` is now `13A.combat.linger`.
