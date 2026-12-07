# LoreEngine — Roadmap (v1)

**Status:** v1.3, 6 Dec 2026. The live roadmap for LoreEngine: what is built, what comes next, and in what order. `ROADMAP_v0.md` stays frozen and is kept for its rationale; where the two differ, this file wins.

**Numbering:** Roadmap v0 numbers (5.5, 13.5, 20.5…), because every phase document uses them. Renumbering to integers (F Q10) is still pending as its own change (gap G1 in `ROADMAP_GAP.md`). New phases stay unnumbered until then.

### Revision history

| | Change | Why |
| --- | --- | --- |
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
| 1 | 6 | Core Stat System | v6 | Extra High | Opens v0.3 |
| 2 | 7 | Equipment, Damage Types & Immunity | v5 | High; Extra High for §5 | |
| 3 | 8 | Items, Currency & Inventory | v7 | High | Check C1 at reconciliation |
| 4 | 9 | Enemy Database, Resistance & Loot | v5 | High; Extra High for §5–§6 | |
| 5 | 10 | Spells, Abilities & Delivery | v6 | Extra High | Checks C2 and C3 at build |
| 6 | 11 | Runtime Shell, Save State & Input | v2 | Extra High | |
| 7 | 12 | Gameplay Constants, Variables & Flags | v8 | High | |
| 8 | **16** | Combat Encounters & Non-Lethal Defeat | v2 | High | **Before Phase 13**, its first consumer (D209) |
| 9 | 13 | Dialogue, Shops & World Interaction | v4 | Extra High | Also builds the relation resolver's grudge and grid layers and mutual hostility, for `provoke` (D213) |
| 10 | 13.5 | Quests & Journal | v2 | High | |
| 11 | 14 | World Clock, Calendar & Rest | v2 | High | |
| 12 | 15 | World Map, Interiors & Fast Travel | v1 | High | Two open questions |
| 13 | 17 | Proficiencies: Skills That Grow by Use (TEA) | v2 | High | |
| 14 | 18 | Faction Relations, Standing & Friendly Fire | v2 | Extra High | |
| 15 | 19 | Audio | v1 | Extra High | F built the basic mixer; Phase 19 makes sound positional, streams music, adds ambience, voice and UI sounds, and prepares every later phase's audio |
| 16 | 20 | NPC Schedules & Crowds | v1 | Extra High | Residents, crowds as a pure function; seams for 20.5, Crime & Bounty, 21–23 |
| 17 | 20.5 | Companions & Followers | Not designed | Extra High (v0) | Reuses Phase 16's incapacitation and Phase 18's relations |
| 18 | — | **Crime & Bounty** (new) | Not designed | — | See §3 |
| 19 | — | **Perk Trees** (new) | Not designed | — | Spends Phase 17 proficiency levels; placed before Phase 21 (D216) |

### Why this order

- **Phase 16 before Phase 13.** Phases 13, 14 and 15 consume "in combat"; Phase 16 needs only the foundation (D209).
- **Phase 13 builds part of Phase 18.** Its `provoke` writes a grudge, so the resolver pieces it needs come with it (D213).
- **Perk Trees before Phase 21.** E's call (D216). Perk trees need only Phase 17, so they close Stage 1.
- **Everything else** keeps Roadmap v0's order.

## 3. New phase: Crime & Bounty

**Decided by E on 6 Dec 2026 (P18-Q4, D213): a separate phase, added on top of the current ones.**

**Scope, to be designed:** consequences for crimes beyond standing. Fines and bounties per faction or region, guards who demand payment or make an arrest, and jail or another penalty.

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
| Crowd scripting | A future phase (E): scripts that promote crowd agents to full NPCs, faction-aligned crowds that turn hostile together, other crowd-driven events | Phase 20 (promotion), Phase 18 (factions) | D217; gap G7 |
| Jump links in pathfinding | Backlog | — | F §7.9c; gap G4 |
| Entity occluders (doors that block movement and sight) | Backlog, tied to P15-Q1 | — | Gap G5 |

## 5. Stages 2 and 3, from Roadmap v0

Listed as Roadmap v0 has them. They have not yet been reviewed for LoreEngine, so their place here is provisional.

| Stage | Phase (v0 no.) | Title | Note |
| --- | --- | --- | --- |
| 2 — Engine expansion | 21 | Traversal, Mounts & Vehicles | Movement modes and altitude are already in F (absorbed from 21A) |
| | 22 | Weather & Seasonal Terrain | |
| | 23 | Economy & Trade | |
| 3 — Platform | 24 | Localization | |
| | 25 | Accounts & Identity | |
| | 26 | Cloud Storage & Sync | |
| | 27 | Publishing & Versioning | |
| | 28 | Discovery & Library | |
| | 29 | Moderation & Safety | |
| | 30 | Mobile & Touch | |
