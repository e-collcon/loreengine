# LoreEngine — Roadmap Gaps & Open Questions

**Status:** v19, 7 Dec 2026. Covers the foundation (Phases 1–5) and every phase with a design document: 5.5, 6–20, 13.5, 20.5, 20.18, 20.19 and 20.20. Uses Roadmap v0 numbering, like the phase documents, until the LoreEngine `ROADMAP.md` renumbers.

**What this is:** the one place to see everything still waiting on E, and everything no phase owns.
- **Open questions** waiting on E, phase by phase, each with Claudia's lean, so most can be answered in one word.
- **Unowned gaps:** work no phase owns yet.
- **Checks owed:** facts to verify before a phase is built.
- **Cross-document inconsistencies:** places where two documents disagree, with the proposed fix.

The question itself still lives in its phase document. This register points to it and must stay in step with it.

### Revision history

| | Change | Why |
| --- | --- | --- |
| v1 | Register started from every design document on the Phase 16 branch. | E, 6 Dec 2026: "Where do we put all the open questions per phase?" |
| v2 | Phase 17 added: four questions, the perk-tree phase as gap G6, and two checks owed at Phase 10's build (C2, C3). | `PHASE17_DESIGN.md` v1 |
| v3 | P17-Q1 to Q4 closed (D211). | E, 6 Dec 2026 |
| v4 | Phase 18 added: five questions. G2 closed by Phase 18 §4.4. | `PHASE18_DESIGN.md` v1 |
| v5 | P18-Q1 to Q5 closed (D213). G1 narrowed: `ROADMAP.md` now exists; only renumbering is pending. | E, 6 Dec 2026 |
| v6 | Phase 19 added: five questions. Inconsistency X2 (Phase 11's volume names) found and resolved. | `PHASE19_DESIGN.md` v1 |
| v7 | P19-Q1 to Q5 closed (D215). | E, 6 Dec 2026 |
| v8 | Phase 20 added: six questions. G6 closed: Perk Trees placed before Phase 21 (D216). | `PHASE20_DESIGN.md` v1 |
| v9 | P20-Q1 to Q6 closed (D217). G7 added: the crowd scripting phase is unplaced. | E, 6 Dec 2026 |
| v10 | Crime & Bounty is Phase 20.18 and Perk Trees Phase 20.19 (D218). | E, 7 Dec 2026 |
| v11 | Phase 20.5 added: seven questions. G8 added: hirelings are unplaced. | `PHASE20.5_DESIGN.md` v1 |
| v12 | P20.5-Q1 to Q7 closed (D220), with Baby Mode added to Q7. | E, 7 Dec 2026 |
| v13 | Baby Mode renamed Story Mode (D221). | E, 7 Dec 2026 |
| v14 | Phase 20.18 added: seven questions. G9 added: NPC crime and gang wars are unplaced. | `PHASE20.18_DESIGN.md` v1 |
| v15 | P20.18-Q1 to Q7 closed (D223), with E's notes on Q1 (busy streets by suspicion) and Q3 (jail costs proficiency and level progress, with exemptions). | E, 7 Dec 2026 |
| v16 | G7 closed: Crowd Scripting is Phase 20.20. G9 closed: NPC Crime & Gang Wars is Phase 24. Stage 3 renumbered 25–31 (D224). | E, 7 Dec 2026 |
| v17 | Phase 20.19 added: five questions. | `PHASE20.19_DESIGN.md` v1 |
| v18 | P20.19-Q1 to Q5 closed (D226), with Q3 as a toggle, off by default. | E, 7 Dec 2026 |
| v19 | Phase 20.20 added: four questions. | `PHASE20.20_DESIGN.md` v1 |

### How to keep it current

1. **A new or revised phase design** adds its open questions and gaps here in the same change.
2. **When E answers,** record the ruling in the phase document and in `DECISIONS_LOG.md` (a D-number), then move the row to §6 Closed with that D-number.
3. **Keep each document's own numbering** in the id (`P9-Q2` is Phase 9's Q2), so references never drift.
4. **Implementation-time questions** stay under **Needs E** in `DECISIONS_LOG.md`. This register lists any of them still open. Today there are none: N1–N10 all have E's rulings.

---

## 1. At a glance

| | Count |
| --- | --- |
| Phase questions waiting on E | 13 |
| Release and art questions waiting on E | 4 |
| Unowned gaps | 5 |
| Checks owed before a build | 3 |
| Cross-document inconsistencies | 1 |

**V3** gates the v0.2 release and waits on E's QA results. **ART-1 to ART-3** gate Lexie's next art batch. Nothing else blocks current work.

---

## 2. Open questions, by phase

### Foundation, Phases 1–5 (built as v0.1)

None. All sixteen questions are decided (`FOUNDATION_DESIGN.md` §12), and N1–N10 have E's rulings.

### Phase 5.5 — Schema v2 Consolidation

None. The phase dissolved into the foundation.

### Phase 6 — Core Stat System (v6)

None. See inconsistency X1 (jump).

### Phase 7 — Equipment, Damage Types & Immunity (v5)

| Id | Question | Lean | Source |
| --- | --- | --- | --- |
| P7-Q1 | Weapon-versus-armor-class matchups: a damage-type × armor-class matrix, so a mace beats plate? | **Skip.** `armorPen` and typed damage already cover the fantasy. The matrix can drop in later if playtests show it thin; nothing forecloses it. | `PHASE7_DESIGN.md` §13 |

### Phase 8 — Items, Currency & Inventory (v7)

Both were written before the foundation rewrite. Confirm they still apply at Phase 8's reconciliation before build.

| Id | Question | Lean | Source |
| --- | --- | --- | --- |
| P8-Q2 | Starting wallet and inventory: set in Phase 11's character creation, or authored on the player now? | **Author it on the player now;** Phase 11's creation flow overrides it. | `PHASE8_DESIGN.md` §11 |
| P8-Q3 | Item icons: procedural placeholders, or wait for real art? | **Procedural placeholders now.** The database cannot be tested without something to look at, and real art swaps in later. | `PHASE8_DESIGN.md` §11 |

### Phase 9 — Enemy Database, Resistance & Loot (v5)

| Id | Question | Lean | Source |
| --- | --- | --- | --- |
| P9-Q1 | Can a monster have both a flat elemental resistance and an intrinsic percentage resistance to the same damage type? | **Yes, allow both.** They compose in the order of Phase 9 §6. | `PHASE9_DESIGN.md` §12 |
| P9-Q2 | Attack selection: is "random among ready attacks" enough for now, with smarter priorities explicitly deferred? | **Yes.** Defer prioritization until enemies feel samey in playtests. | `PHASE9_DESIGN.md` §12 |
| P9-Q4 | Does an NPC's carried `inventory` and `wallet` (Phase 8 R.1) drop on death, beside the rolled `loot` table? | **Yes, except what it has equipped.** Otherwise a quest item an NPC carries can be taken while it is unconscious (D209) but vanishes if it is killed, which can soft-lock a quest. | Raised by Phase 16 v2 §18; added to `PHASE9_DESIGN.md` §12 |

### Phase 10 — Spells, Abilities & Delivery (v6)

None. Its turn-based parts are gap G3.

### Phase 11 — Runtime Shell, Save State & Input (v2)

None.

### Phase 12 — Gameplay Constants, Variables & Flags (v8)

None.

### Phase 13 — Dialogue, Shops & World Interaction (v4)

None. G1 (in combat) was resolved by Phase 16.

### Phase 13.5 — Quests & Journal (v2)

None. Its "authorable but not yet playable" list is owned: escorts by Phase 20.5, subdue objectives by Phase 16, favor-driven hostility by Phase 18.

### Phase 14 — World Clock, Calendar & Rest (v2)

None. Its turn-based time setting is part of gap G3.

### Phase 15 — World Map, Interiors & Fast Travel (v1)

| Id | Question | Lean | Source |
| --- | --- | --- | --- |
| P15-Q1 | Doors that open and close? | **Later.** Doorways only in v1. A door needs an entity that can block movement and sight, and F's sight test reads terrain only. See gap G5. | `PHASE15_DESIGN.md` §14 |
| P15-Q3 | Fast travel from anywhere outdoors, Skyrim style, as a project setting? | **No.** It conflicts with "only from travel points". Revisit if a game asks for it. | `PHASE15_DESIGN.md` §14 |

### Phase 16 — Combat Encounters & Non-Lethal Defeat (v2)

Built right after Phase 12 (D209).

| Id | Question | Lean | Source |
| --- | --- | --- | --- |
| P16-Q6 | Should players also get a combat-music mute beside the volume sliders in Phase 11's Options? | **Not now.** The author's toggle covers the design. Add the option when a playtester asks. | `PHASE16_DESIGN.md` §19 |

### Phase 17 — Proficiencies: Skills That Grow by Use (v2)

None. All four answered (D211); see §6.

### Phase 18 — Faction Relations, Standing & Friendly Fire (v2)

None. All five answered (D213); see §6.

### Phase 19 — Audio (v2)

None. All five answered (D215); see §6.

### Phase 20 — NPC Schedules & Crowds (v2)

None. All six answered (D217); see §6.

### Phase 20.5 — Companions & Followers (v3)

None. All seven answered (D220); see §6. A mortal companion's pack on death follows **P9-Q4**, still open (Phase 20.5 §7.1).

### Phase 20.18 — Crime & Bounty (v2)

None. All seven answered (D223); see §6.

### Phase 20.19 — Perk Trees (v2)

None. All five answered (D226); see §6.

### Phase 20.20 — Crowd Scripting (v1)

E answered four questions before the design (D227); see §6.

| Id | Question | Lean | Source |
| --- | --- | --- | --- |
| P20.20-Q1 | Do passersby also count as witnesses for Phase 18's standing harm? | **Yes,** by the same search, without stepping out. | `PHASE20.20_DESIGN.md` §22 |
| P20.20-Q2 | How long before a dead passerby is replaced by a new face? | **24 game hours by default, per crowd;** `null` for never. | `PHASE20.20_DESIGN.md` §22 |
| P20.20-Q3 | When an outbreak calms, do surviving fighters return to the crowd? | **Yes,** once unseen. | `PHASE20.20_DESIGN.md` §22 |
| P20.20-Q4 | Talking pauses a witness's report and dialogue can cancel it; apply to 20.18's entity callers too? | **Yes:** one rule for every caller. | `PHASE20.20_DESIGN.md` §22 |

### Phases 21–31

No LoreEngine design documents yet, so no questions are registered. Phase 19 §2.2 lists the audio each will need, Phase 20 §2 the routines, Phase 20.5 §2 the follower seams, Phase 20.18 §3 the crime seams, Phase 20.19 §3 the perk seams, and Phase 20.20 §3 the crowd seams. Each phase adds its own when it is designed (§5 lists them).

---

## 3. Release and art questions

Not tied to a phase, but waiting on E all the same.

| Id | Question | Lean | Source |
| --- | --- | --- | --- |
| V3 | Which QA results block the v0.2 release? | Every failure in setup and chunks 1–9 blocks. For K1–K5, Pass means "acceptable for v0.2". E decides once QA is done. | `V0.2_PLAN.md`, Decisions for E |
| ART-1 | Tree scale next to the hero | A tree about 1 to 1.5 times the hero's height, so the hero reads as smaller than a tree. E decides after the proof screenshots. | `ART_CONTRACT.md` §8.1 |
| ART-2 | Painted PNG or flat vector SVG for ground textures | No lean; E chooses by looking. The first batch carries grassland both ways. | `ART_CONTRACT.md` §8.2 |
| ART-3 | The angle characters are drawn from | **55°, the same as the decoration,** so units and trees look like one world. Needed before Lexie draws the hero. | `ART_CONTRACT.md` §8.3 |

---

## 4. Unowned gaps, checks and inconsistencies

### 4.1 Unowned gaps

Work that no phase owns yet. Each needs a home in the LoreEngine `ROADMAP.md`.

| Id | Gap | Found in | Proposed home | When it starts to matter |
| --- | --- | --- | --- | --- |
| G1 | **Integer renumbering of the roadmap is pending.** `ROADMAP.md` now exists (v1, 6 Dec 2026) and records the build order and new phases, still in Roadmap v0 numbers. Renumbering to integers (F Q10) is the remaining work, as its own change. | F Q10; D213 | Claudia | Before Phase 6 is built, or whenever E wants it |
| ~~G2~~ | ~~**Hostiles do not acquire whoever hits them.**~~ **Closed** by Phase 18 §4.4: a victim with no target retaliates at once, and a struck neutral gains a grudge. | `PHASE16_DESIGN.md` §2 | Phase 18 | — |
| G3 | **Turn-based parts of other phases.** Turn-based combat is later, not now (D209). These parts would add fields nothing reads: Phase 6 §5.3 (ATB); the `autoCollect` rationale in Phases 8 and 9; Phase 10's `msPerTurn`, `actionPointCost`, `*Turns` fields and analytic projectiles; Phase 12 §8.3 `turnNumber`; Phase 13 §6.2b and §7.3b turn costs; Phase 14 R.3 `turnBasedCombat`. | D209; `PHASE16_DESIGN.md` §18 | Each phase skips them at its pre-build reconciliation; they return with the turn-based phase | At each of those phases' builds |
| G4 | **Jump links in pathfinding.** Clicking across a gap walks to the nearest reachable point instead of jumping. E put it on the backlog on 17 Nov. | F §7.9c, "Known limit" | A traversal phase (v0 Phase 21) or a small item in the roadmap | When a game uses scripted jumps across gaps |
| G5 | **Entity occluders.** An entity that can block movement and sight and be toggled, for doors and gates. F's sight test reads terrain only. | `PHASE15_DESIGN.md` §14, Q1 | Undecided; tied to P15-Q1 | When doors are wanted |
| ~~G6~~ | ~~**A perk-tree phase.**~~ **Closed:** Perk Trees are placed before Phase 21, as the last phase of Stage 1 (D216). | `PHASE17_DESIGN.md` §2 | `ROADMAP.md` §2 | — |
| ~~G7~~ | ~~**A crowd scripting phase.**~~ **Closed:** placed as Phase 20.20, Crowd Scripting, the last of Stage 1 (D224). | `PHASE20_DESIGN.md` §2 | `ROADMAP.md` §2 | — |
| G8 | **Hirelings.** Paid followers with a contract and wages. E chose companions, escorts, summons and pets for Phase 20.5 and left hirelings out. The follower `kind` list is closed in Phase 20.5, so adding `hireling` is a schema revision with its own rules. | `PHASE20.5_DESIGN.md` §2 | Phase 23 (Economy & Trade), or its own phase | When a game wants mercenaries |
| ~~G9~~ | ~~**NPC crime and gang wars.**~~ **Closed:** placed as Phase 24, NPC Crime & Gang Wars, the last of Stage 2 (D224). | `PHASE20.18_DESIGN.md` §2 | `ROADMAP.md` §5 | — |

### 4.2 Checks owed before a build

| Id | Check | Owner | When |
| --- | --- | --- | --- |
| C1 | Does an equipped item also stay in the inventory? If so, Phase 8's `take-item` must skip the equipped copy, so unconscious looting stays "non-equipped only" (D209). | Phase 8 | At Phase 8's reconciliation |
| C2 | Phase 10's `school` is "reserved" with no reader in Phase 10's own build, which fails the reader manifest. Proposed: the Skill Database groups and filters by school. | Phase 10 | At Phase 10's build |
| C3 | Phase 10's `damage` effect must apply hits through Phase 7's apply step (one pipeline, L6), carrying the hit's source. Phase 17's training depends on it. | Phases 7 and 10 | At Phase 10's build |

### 4.3 Cross-document inconsistencies

| Id | Where | Disagreement | Proposed fix |
| --- | --- | --- | --- |
| ~~X2~~ | `PHASE11_DESIGN.md` §9 and F `PlayerPrefs` | Phase 11 listed `volumes: { master, music, sfx }` as "reserved, no-op"; F's are `{ master, music, effects }` and live. | **Resolved** by an annotation in Phase 11 (Phase 19 v1, §0.3 #6). |
| X1 | `FOUNDATION_DESIGN.md` §3 ("v0 phases absorbed", row 17) and `PHASE6_DESIGN.md` R.10 | Both say jump moves to Phase 6, and Phase 6 calls it "open as F Q7". But F Q7 is decided: no jump input, scripted jumps only (F §7.9c). | F's row and Phase 6 R.10 both point to F Q7's decision. Phase 6 drops its reserved jump stamina cost, since there is no jump input to charge. |

---

## 5. Coverage

| Phase (v0 numbering) | Design document | Open questions | Notes |
| --- | --- | --- | --- |
| 1–5 Foundation | `FOUNDATION_DESIGN.md` | 0 | Built (v0.1). v0.2 in progress. |
| 5.5 Schema v2 | `PHASE5.5_DESIGN.md` | 0 | Dissolved into the foundation |
| 6 Core stats | v6 | 0 | X1 |
| 7 Equipment and damage types | v5 | 1 | |
| 8 Items, currency, inventory | v7 | 2 | C1 |
| 9 Enemies, resistance, loot | v5 | 3 | |
| 10 Spells and abilities | v6 | 0 | G3, C2, C3 |
| 11 Runtime shell, saves, input | v2 | 0 | |
| 12 Constants, variables, flags | v8 | 0 | |
| **16 Combat encounters, non-lethal defeat** | v2 | 1 | **Built here, after Phase 12 (D209)** |
| 13 Dialogue, shops, world interaction | v4 | 0 | G3 |
| 13.5 Quests and journal | v2 | 0 | |
| 14 World clock, calendar, rest | v2 | 0 | G3 |
| 15 World map, interiors, fast travel | v1 | 2 | G5 |
| 17 Proficiencies (TEA) | v2 | 0 | Depends on C2, C3 |
| 18 Faction relations, standing, friendly fire | v2 | 0 | Closes G2 |
| 19 Audio | v2 | 0 | Resolves X2 |
| 20 NPC schedules and crowds | v2 | 0 | Seams for 20.5, 20.18, 20.20, 21–23 |
| 20.5 Companions and followers | v3 | 0 | Depends on P9-Q4 for mortal companions' packs; G8 |
| 20.18 Crime & Bounty | v2 | 0 | Seams for 20.20 and 24 |
| 20.19 Perk Trees | v2 | 0 | |
| 20.20 Crowd Scripting | v1 | 4 | Seams for 21, 22, 23 and 24 |
| 21 Traversal, mounts, vehicles | — | — | Not designed; partly absorbed by F. G4 is proposed here. |
| 22 Weather and seasons | — | — | Not designed |
| 23 Economy and trade | — | — | Not designed |
| 24 NPC crime and gang wars | — | — | Not designed; placed by D224 |
| 25–31 Localization and platform | — | — | Not designed; v0's 24–30, renumbered by D224 |
| Turn-based combat and arena staging | — | — | Later, not now (D209). Not placed. |

---

## 6. Closed

Rows move here when E answers, with the decision that closed them.

| Id | Question | Answer | Decision | Closed |
| --- | --- | --- | --- | --- |
| P17-Q1 | Choose starting proficiencies at character creation? | Yes, reusing Phase 11's allocation step | D211 | 6 Dec 2026 |
| P17-Q2 | Should unused proficiencies decay? | No | D211 | 6 Dec 2026 |
| P17-Q3 | Engine limits on trainers and skill books? | No; authored with variables | D211 | 6 Dec 2026 |
| P17-Q4 | Per-weapon bonuses when dual-wielding? | Yes, for damage: a weapon-gated `physDamage` bonus lands only on that weapon's hits | D211 | 6 Dec 2026 |
| P18-Q1 | Should Phase 13's `provoke` write a grudge? | Yes; built with Phase 13 | D213 | 6 Dec 2026 |
| P18-Q2 | Friendly fire as a player difficulty option? | No | D213 | 6 Dec 2026 |
| P18-Q3 | Faction-level friendly-fire override? | No; universal and per source only | D213 | 6 Dec 2026 |
| P18-Q4 | Crime and bounty system? | A separate phase, after Phase 20.5 in `ROADMAP.md` | D213 | 6 Dec 2026 |
| P18-Q5 | `propagateToFaction` on a standing faction drops standing into Hostile? | Yes | D213 | 6 Dec 2026 |
| P19-Q1 | Even out loudness at import? | Yes | D215 | 6 Dec 2026 |
| P19-Q2 | Intro-then-loop music? | Not now | D215 | 6 Dec 2026 |
| P19-Q3 | Whose footsteps are heard? | Everyone within a hearing range that can scale with a skill such as Perception | D215 | 6 Dec 2026 |
| P19-Q4 | Map music resumes after combat? | Yes, within 2 minutes | D215 | 6 Dec 2026 |
| P19-Q5 | Sound captions? | Yes, like Half-Life 2's closed captions | D215 | 6 Dec 2026 |
| P20-Q1 | Every scheduled NPC a resident? | No: placements for one-map NPCs, residents for lives that span maps | D217 | 6 Dec 2026 |
| P20-Q2 | Residents travel time between maps? | Not now | D217 | 6 Dec 2026 |
| P20-Q3 | Who in a crowd can be talked to? | Only marked templates are promoted; every other agent gives a one- or two-line remark | D217 | 6 Dec 2026 |
| P20-Q4 | Crowds scatter on violence? | Yes, on by default; crowd scripting is a future phase (G7) | D217 | 6 Dec 2026 |
| P20-Q5 | Sleeping NPCs in their beds? | Present, with a sleep clip | D217 | 6 Dec 2026 |
| P20-Q6 | Schedule granularity in the editor? | 30-minute steps; minutes in the data | D217 | 6 Dec 2026 |
| P20.5-Q1 | A tactical pause? | Yes, on its own key | D220 | 7 Dec 2026 |
| P20.5-Q2 | Companion kills give the protagonist EXP? | Yes, once per entity | D220 | 7 Dec 2026 |
| P20.5-Q3 | Companions train by use? | Yes, whichever character acts; not summons, pets or escorts | D220 | 7 Dec 2026 |
| P20.5-Q4 | Party harm costs standing? | Yes | D220 | 7 Dec 2026 |
| P20.5-Q5 | How companions level? | With the protagonist's level, plus authored growth | D220 | 7 Dec 2026 |
| P20.5-Q6 | Control summons and pets? | No | D220 | 7 Dec 2026 |
| P20.5-Q7 | The protagonist falls with companions standing? | Game over by default, plus a Story Mode toggle (first called Baby Mode, renamed by D221): companions fight on, and the run ends when the whole party is down | D220 | 7 Dec 2026 |
| P20.18-Q1 | Busy streets report unseen crimes? | Yes, through suspicion: unseen crimes raise a watched region's suspicion, and lingering while it is high identifies the party (E's area heat map); the ratio is authored, 0 is off | D223 | 7 Dec 2026 |
| P20.18-Q2 | Disguises now? | Yes | D223 | 7 Dec 2026 |
| P20.18-Q3 | Jail costs progress? | Yes: proficiency and level progress, each with its own setting, and exempt proficiencies; never a level | D223 | 7 Dec 2026 |
| P20.18-Q4 | Unseen theft marks goods stolen? | Yes | D223 | 7 Dec 2026 |
| P20.18-Q5 | Bounty fades by itself? | No | D223 | 7 Dec 2026 |
| P20.18-Q6 | NPC crime and gang wars? | Later (G9) | D223 | 7 Dec 2026 |
| P20.18-Q7 | Raise the star cap in play? | Yes, `set-max-stars` | D223 | 7 Dec 2026 |
| P20.19-Q1 | Who spends companions' perk points? | The player; `companionPerks: 'auto'` uses authored lists | D226 | 7 Dec 2026 |
| P20.19-Q2 | Requirements gate gaining only? | Yes; respec re-checks | D226 | 7 Dec 2026 |
| P20.19-Q3 | NWN's multiclass experience penalty? | A toggle, off by default | D226 | 7 Dec 2026 |
| P20.19-Q4 | Keep milestones beside automatic perks? | Yes | D226 | 7 Dec 2026 |
| P20.19-Q5 | A free respec button? | Not by default; `freeRespec` adds it | D226 | 7 Dec 2026 |
| P20.20-pre1 | What else belongs in Phase 20.20? | Crowd directives, commuter flows and ambient reactions, all three | D227 | 7 Dec 2026 |
| P20.20-pre2 | How much of a hostile crowd fights? | A capped mob; the rest flee | D227 | 7 Dec 2026 |
| P20.20-pre3 | How do passersby report a crime? | The author picks per law: call on the spot or run to a guard; call by default | D227 | 7 Dec 2026 |
| P20.20-pre4 | What happens to busy-street suspicion? | Keep both: passersby report what they see; suspicion covers what nobody saw | D227 | 7 Dec 2026 |

Answers from before the register started are in each phase document and in `DECISIONS_LOG.md`.
