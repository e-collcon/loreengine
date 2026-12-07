# LoreEngine — Roadmap (v1)

**Status:** v2.5, 7 Dec 2026. The live roadmap for LoreEngine: what is built, what comes next, and in what order. `ROADMAP_v0.md` stays frozen and is kept for its rationale; where the two differ, this file wins.

**Numbering:** Roadmap v0 numbers (5.5, 13.5, 20.5…), because every phase document uses them. Renumbering to integers (F Q10) is still pending as its own change (gap G1 in `ROADMAP_GAP.md`).

**Numbers after the point are version-style, not decimals (D218).** 20.18 and 20.19 come *after* 20.5: read them as 20.5 < 20.18 < 20.19. Anything that sorts phase numbers as plain decimals puts 20.18 and 20.19 *before* 20.5, so tools and file listings must sort by the part after the point as a whole number.

### Revision history

| | Change | Why |
| --- | --- | --- |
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

### How to keep it current

1. **A phase design that changes order, dependencies, or adds a phase** updates this file in the same change, with its D-number.
2. **Open questions and unowned gaps** go in `ROADMAP_GAP.md`, not here.
3. **Renumbering** happens once, as its own change. It searches every document for old numbers, including prose, tables and file names.

---

## 1. Where things stand

| Release | Contents | Status |
| --- | --- | --- |
| **v0.1** | Foundation, Phases 1–5 (`FOUNDATION_DESIGN.md`) | Built |
| **v0.2** | The stable release: QA fixes, the interim UI, Civ-style terrain, CI (`V0.2_PLAN.md`). No new phase features (V1). | In progress |
| **v0.3** | Opens with Phase 6, alongside the full UI redesign (V1, V4) | Next |

## 2. Stage 1 build order

Every phase below has a design document except where marked. Effort is the design document's own estimate.

| Order | Phase (v0 no.) | Title | Design | Effort | Notes |
| --- | --- | --- | --- | --- | --- |
| 1 | 6 | Core Stat System | v7 | Extra High | Opens v0.3 |
| 2 | 7 | Equipment, Damage Types & Immunity | v5 | High; Extra High for §5 | |
| 3 | 8 | Items, Currency & Inventory | v8 | High | Check C1 at reconciliation |
| 4 | 9 | Enemy Database, Resistance & Loot | v6 | High; Extra High for §5–§6 | |
| 5 | 10 | Spells, Abilities & Delivery | v7 | Extra High | Checks C2 and C3 at build |
| 6 | 11 | Runtime Shell, Save State & Input | v2 | Extra High | |
| 7 | 12 | Gameplay Constants, Variables & Flags | v9 | High | |
| 8 | **16** | Combat Encounters & Non-Lethal Defeat | v2 | High | **Before Phase 13**, its first consumer (D209) |
| 9 | 13 | Dialogue, Shops & World Interaction | v5 | Extra High | Also builds the relation resolver's grudge and grid layers and mutual hostility, for `provoke` (D213) |
| 10 | 13.5 | Quests & Journal | v2 | High | |
| 11 | 14 | World Clock, Calendar & Rest | v3 | High | |
| 12 | 15 | World Map, Interiors & Fast Travel | v2 | High; four chunks | Lockable doors, gates and portcullises in chunk 15D (D230). One open question |
| 13 | 17 | Proficiencies: Skills That Grow by Use (TEA) | v2 | High | |
| 14 | 18 | Faction Relations, Standing & Friendly Fire | v2 | Extra High | |
| 15 | 19 | Audio | v2 | Extra High | F built the basic mixer; Phase 19 makes sound positional, streams music, adds ambience, voice and UI sounds, and prepares every later phase's audio |
| 16 | 20 | NPC Schedules & Crowds | v2 | Extra High | Residents, crowds as a pure function; seams for 20.5, 20.18, 21–23 |
| 17 | 20.5 | Companions & Followers | v3 | Extra High; three chunks | Switch control (the protagonist and the controlled character are separate roles), packs, escorts, summons and pets, Story Mode. Reuses Phase 16's incapacitation, Phase 18's relations and Phase 20's residents. Makes Phase 13.5's escort objectives playable |
| 18 | **20.18** | **Crime & Bounty** | v2 | Extra High; three chunks | Four dials (standing, bounty, heat, hunters) with five presets after Oblivion, GTA San Andreas, Skyrim, New Vegas and Cyberpunk; witness calls that can be interrupted; busy streets that remember unseen crimes; arrests, jail, theft, trespass, disguises. See §3 |
| 19 | **20.19** | **Perk Trees** | v2 | Extra High; three chunks | One perk engine for Oblivion, Amalur, plain level perks, Skyrim, Fallout 4, Starfield and Neverwinter Nights: perks with three ways in, conditions as requirements, point pools, trees as layouts, optional tracks (classes, with a multiclass penalty toggle), a modifier registry. Placed before Phase 21 (D216) |
| 20 | **20.20** | **Crowd Scripting** | v2 | Extra High; three chunks | The crowd stays a formula: timed directives (gather, avoid, follow, queue, density), commuters, scripted promotion as lasting or temporary NPCs, capped mobs when a crowd's faction turns hostile, passersby who witness and call or run to report, display-only ambient reactions. Builds on Phases 20, 20.18 and 20.19 (D217, D224, D227) |

### Why this order

- **Phase 16 before Phase 13.** Phases 13, 14 and 15 consume "in combat"; Phase 16 needs only the foundation (D209).
- **Phase 13 builds part of Phase 18.** Its `provoke` writes a grudge, so the resolver pieces it needs come with it (D213).
- **Phase 20.19 Perk Trees before Phase 21.** E's call (D216). Perk trees need only Phase 17.
- **Phase 20.20 Crowd Scripting closes Stage 1** (D224). It needs Phase 20's crowds and Phase 20.18's calls and watched regions.
- **Everything else** keeps Roadmap v0's order.

## 3. New phase: 20.18 Crime & Bounty

**Decided by E on 6 Dec 2026 (P18-Q4, D213): a separate phase, added on top of the current ones.**

**Scope (designed in `PHASE20.18_DESIGN.md` v2):** consequences for crimes beyond standing. Fines and bounties per faction or region, guards who demand payment or make an arrest, and jail or another penalty.

**Builds on:**
- **Phase 18:** witnesses, and standing per faction, which already covers being disliked.
- **Phase 13:** dialogue, to pay or resist.
- **Phase 16:** knockouts, for an arrest that is not a death.
- **Phase 20:** guards who patrol and respond.

Placed after Phase 20.5 for that last dependency.

## 4. Later and unplaced

| Work | Status | Needs | Source |
| --- | --- | --- | --- |
| Turn-based combat and arena staging | Later, not now; LoreEngine focuses on action RPG | — | D209 |

## 5. Stages 2 and 3

From Roadmap v0, plus Phase 24. They have not yet been reviewed for LoreEngine, so their place here is provisional.

Stage 3 moved up by one when Phase 24 was added (D224); Roadmap v0's numbers for it are shown for reference.

| Stage | Phase | Title | Note |
| --- | --- | --- | --- |
| 2 — Engine expansion | 21 | Traversal, Mounts & Vehicles | Movement modes and altitude are already in F (absorbed from 21A). Also jump links in pathfinding, so a click across a gap routes through a jump point (gap G4, D230) |
| | 22 | Weather & Seasonal Terrain | |
| | 23 | Economy & Trade | Also hirelings: paid followers with contracts and wages, a new follower kind on Phase 20.5's party (gap G8, D230) |
| | **24** | **NPC Crime & Gang Wars** | New (D224): NPCs who steal and get arrested; gangs with heat against each other, calling reinforcements in their own fights. Builds on Phases 20.18 and 20.20 |
| 3 — Platform | 25 | Localization | v0's 24 |
| | 26 | Accounts & Identity | v0's 25 |
| | 27 | Cloud Storage & Sync | v0's 26 |
| | 28 | Publishing & Versioning | v0's 27 |
| | 29 | Discovery & Library | v0's 28 |
| | 30 | Moderation & Safety | v0's 29 |
| | 31 | Mobile & Touch | v0's 30 |
