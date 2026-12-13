# LoreEngine — Roadmap Gaps & Open Questions

**Status:** v24, 7 Dec 2026. Covers the foundation (Phases 1–5) and every phase with a design document: 5.5 and 6–25. Phase numbers follow the build order (D231); `ROADMAP.md` §6 maps the Roadmap v0 numbers that older entries use.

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
| v20 | P20.20-Q1 to Q4 closed (D229). | E, 7 Dec 2026 |
| v21 | Gaps settled (D230). G3 closed: turn-based parts removed, with `_v0` copies. G4 placed in Phase 21; G5 closed by lockable doors in Phase 15 v2, which also answers P15-Q1; G8 placed in Phase 23. G1 is last. | E, 7 Dec 2026 |
| v22 | G1 closed (D231): every phase renumbered to a whole number in build order, 1–36, with question ids following their phase (P16-Q6 is now P13-Q6). Rows above this one use the old numbers; `ROADMAP.md` §6 maps them. | E, 7 Dec 2026 |
| v23 | Phase 29 renamed NPC Crime & Faction Wars (D232). | E, 7 Dec 2026 |
| v24 | Stage 2 reviewed (D233). Six gaps registered and placed at once: G10 stealth (Phase 30), G11 crafting (Phase 31), G12 cutscenes (Phase 32), G13 achievements and statistics (Phase 34), G14 difficulty and G15 accessibility (Phase 11, owed at its reconciliation). Stage 3 is now 33–39. | E, 7 Dec 2026 |

### How to keep it current

1. **A new or revised phase design** adds its open questions and gaps here in the same change.
2. **When E answers,** record the ruling in the phase document and in `DECISIONS_LOG.md` (a D-number), then move the row to §6 Closed with that D-number.
3. **Keep each document's own numbering** in the id (`P9-Q2` is Phase 9's Q2), so references never drift.
4. **Implementation-time questions** stay under **Needs E** in `DECISIONS_LOG.md`. This register lists any of them still open. Today there are none: N1–N10 all have E's rulings.

---

## 1. At a glance

| | Count |
| --- | --- |
| Phase questions waiting on E | 8 |
| Release and art questions waiting on E | 4 |
| Unowned gaps | 0 |
| Checks owed before a build | 3 |
| Cross-document inconsistencies | 1 |

**V3** gates the v0.2 release and waits on E's QA results. **ART-1 to ART-3** gate Lexie's next art batch. Nothing else blocks current work.

---

## 2. Open questions, by phase

### Foundation, Phases 1–5 (built as v0.1)

None. All sixteen questions are decided (`FOUNDATION_DESIGN.md` §12), and N1–N10 have E's rulings.

### Phase 5.5 — Schema v2 Consolidation

None. The phase dissolved into the foundation.

### Phase 6 — Core Stat System (v7)

None. See inconsistency X1 (jump).

### Phase 7 — Equipment, Damage Types & Immunity (v5)

| Id | Question | Lean | Source |
| --- | --- | --- | --- |
| P7-Q1 | Weapon-versus-armor-class matchups: a damage-type × armor-class matrix, so a mace beats plate? | **Skip.** `armorPen` and typed damage already cover the fantasy. The matrix can drop in later if playtests show it thin; nothing forecloses it. | `PHASE7_DESIGN.md` §13 |

### Phase 8 — Items, Currency & Inventory (v8)

Both were written before the foundation rewrite. Confirm they still apply at Phase 8's reconciliation before build.

| Id | Question | Lean | Source |
| --- | --- | --- | --- |
| P8-Q2 | Starting wallet and inventory: set in Phase 11's character creation, or authored on the player now? | **Author it on the player now;** Phase 11's creation flow overrides it. | `PHASE8_DESIGN.md` §11 |
| P8-Q3 | Item icons: procedural placeholders, or wait for real art? | **Procedural placeholders now.** The database cannot be tested without something to look at, and real art swaps in later. | `PHASE8_DESIGN.md` §11 |

### Phase 9 — Enemy Database, Resistance & Loot (v6)

| Id | Question | Lean | Source |
| --- | --- | --- | --- |
| P9-Q1 | Can a monster have both a flat elemental resistance and an intrinsic percentage resistance to the same damage type? | **Yes, allow both.** They compose in the order of Phase 9 §6. | `PHASE9_DESIGN.md` §12 |
| P9-Q2 | Attack selection: is "random among ready attacks" enough for now, with smarter priorities explicitly deferred? | **Yes.** Defer prioritization until enemies feel samey in playtests. | `PHASE9_DESIGN.md` §12 |
| P9-Q4 | Does an NPC's carried `inventory` and `wallet` (Phase 8 R.1) drop on death, beside the rolled `loot` table? | **Yes, except what it has equipped.** Otherwise a quest item an NPC carries can be taken while it is unconscious (D209) but vanishes if it is killed, which can soft-lock a quest. | Raised by Phase 13 v2 §18; added to `PHASE9_DESIGN.md` §12 |

### Phase 10 — Spells, Abilities & Delivery (v7)

None. Its turn-based parts were removed (G3, D230).

### Phase 11 — Runtime Shell, Save State & Input (v2)

None. It owes the difficulty and accessibility settings (G14, G15, D233), to be specified at its reconciliation before build.

### Phase 12 — Gameplay Constants, Variables & Flags (v9)

None.

### Phase 13 — Combat Encounters & Non-Lethal Defeat (v2)

Built right after Phase 12 (D209).

| Id | Question | Lean | Source |
| --- | --- | --- | --- |
| P13-Q6 | Should players also get a combat-music mute beside the volume sliders in Phase 11's Options? | **Not now.** The author's toggle covers the design. Add the option when a playtester asks. | `PHASE13_DESIGN.md` §19 |

### Phase 14 — Dialogue, Shops & World Interaction (v5)

None. Its gap G1 (in combat) was resolved by Phase 13.

### Phase 15 — Quests & Journal (v2)

None. Its "authorable but not yet playable" list is owned: escorts by Phase 22, subdue objectives by Phase 13, favor-driven hostility by Phase 19.

### Phase 16 — World Clock, Calendar & Rest (v3)

None. Its turn-based time setting was removed (G3, D230).

### Phase 17 — World Map, Interiors & Fast Travel (v2)

| Id | Question | Lean | Source |
| --- | --- | --- | --- |
| P17-Q3 | Fast travel from anywhere outdoors, Skyrim style, as a project setting? | **No.** It conflicts with "only from travel points". Revisit if a game asks for it. | `PHASE17_DESIGN.md` §14 |

### Phase 18 — Proficiencies: Skills That Grow by Use (v2)

None. All four answered (D211); see §6.

### Phase 19 — Faction Relations, Standing & Friendly Fire (v2)

None. All five answered (D213); see §6.

### Phase 20 — Audio (v2)

None. All five answered (D215); see §6.

### Phase 21 — NPC Schedules & Crowds (v2)

None. All six answered (D217); see §6.

### Phase 22 — Companions & Followers (v3)

None. All seven answered (D220); see §6. A mortal companion's pack on death follows **P9-Q4**, still open (Phase 22 §7.1).

### Phase 23 — Crime & Bounty (v2)

None. All seven answered (D223); see §6.

### Phase 24 — Perk Trees (v2)

None. All five answered (D226); see §6.

### Phase 25 — Crowd Scripting (v2)

None. E answered four questions before the design (D227) and all four of the design's (D229); see §6.

### Phases 26–39

No LoreEngine design documents yet, so no questions are registered. Phases 30–32 are new (D233), and Stage 2's main forks have E's direction (`ROADMAP.md` §5). Phase 20 §2.2 lists the audio each will need, Phase 21 §2 the routines, Phase 22 §2 the follower seams, Phase 23 §3 the crime seams, Phase 24 §3 the perk seams, and Phase 25 §3 the crowd seams. Each phase adds its own when it is designed (§5 lists them).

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
| ~~G1~~ | ~~**Integer renumbering of the roadmap is pending.**~~ **Closed (D231):** every phase is a whole number in build order, Phase 1 to Phase 36. Combat Encounters is 13, Crowd Scripting 25, Stage 2 26–29, Stage 3 30–36. `ROADMAP.md` §6 maps the old numbers. D233 has since added Phases 30–32, so Stage 3 is now 33–39. | F Q10; D213 | Done | — |
| ~~G2~~ | ~~**Hostiles do not acquire whoever hits them.**~~ **Closed** by Phase 19 §4.4: a victim with no target retaliates at once, and a struck neutral gains a grudge. | `PHASE13_DESIGN.md` §2 | Phase 19 | — |
| ~~G3~~ | ~~**Turn-based parts of other phases.**~~ **Closed (D230):** removed from Phases 6, 8, 9, 10, 12, 14 and 16, each keeping its earlier text in a frozen `PHASEn_DESIGN_v0.md` for the turn-based phase. F's stepped mode and `turns` duration stay, since F is built and the editor's pause-and-step uses stepped mode. | D209; `PHASE13_DESIGN.md` §18 | Done | — |
| ~~G4~~ | ~~**Jump links in pathfinding.**~~ **Closed:** placed in Phase 26, Traversal (D230). | F §7.9c | `ROADMAP.md` §5 | — |
| ~~G5~~ | ~~**Entity occluders.**~~ **Closed (D230):** E wants lockable doors, so they are in Phase 17 v2 (§2.6, chunk 17D). A closed door is a per-cell overlay that movement, A\* and `castSegment` read, so it needs no entity collider; the same component makes gates and portcullises. | `PHASE17_DESIGN.md` §2.6, §14 Q1 | Phase 17 | — |
| ~~G6~~ | ~~**A perk-tree phase.**~~ **Closed:** Perk Trees are placed before Phase 26, as the last phase of Stage 1 (D216). | `PHASE18_DESIGN.md` §2 | `ROADMAP.md` §2 | — |
| ~~G7~~ | ~~**A crowd scripting phase.**~~ **Closed:** placed as Phase 25, Crowd Scripting, the last of Stage 1 (D224). | `PHASE21_DESIGN.md` §2 | `ROADMAP.md` §2 | — |
| ~~G8~~ | ~~**Hirelings.**~~ **Closed:** placed in Phase 28, Economy & Trade, as a new follower kind on Phase 22's party (D230). | `PHASE22_DESIGN.md` §2 | `ROADMAP.md` §5 | — |
| ~~G9~~ | ~~**NPC crime and gang wars.**~~ **Closed:** placed as Phase 29, now NPC Crime & Faction Wars (D224, D232). | `PHASE23_DESIGN.md` §2 | `ROADMAP.md` §5 | — |
| ~~G10~~ | ~~**Stealth.**~~ **Closed:** placed as Phase 30, Stealth (D233): sneaking, detection by light and noise, pickpocketing, a lockpicking minigame. | `PHASE17_DESIGN.md` §2.6, `PHASE19_DESIGN.md` §2, `PHASE23_DESIGN.md` §2 | `ROADMAP.md` §5 | — |
| ~~G11~~ | ~~**Crafting.**~~ **Closed:** placed as Phase 31, Crafting (D233). | `PHASE8_DESIGN.md` (crafting not built) | `ROADMAP.md` §5 | — |
| ~~G12~~ | ~~**Cutscenes.**~~ **Closed:** placed as Phase 32, Cutscenes, the last of Stage 2 (D233). | Stage 2 review | `ROADMAP.md` §5 | — |
| ~~G13~~ | ~~**Achievements and statistics.**~~ **Closed:** placed in Phase 34, Accounts & Identity (D233). | `PHASE11_DESIGN.md` §2 | `ROADMAP.md` §5 | — |
| ~~G14~~ | ~~**Difficulty settings.**~~ **Placed (D233):** not a phase. Phase 11 owns the setting, chosen at a new game and in Options, and saved; Phase 7's hit step and Phase 9's enemies read it. Phase 22's Story Mode stays its own toggle. | Stage 2 review | Phase 11 | **At Phase 11's reconciliation, before build** |
| ~~G15~~ | ~~**Accessibility beyond captions.**~~ **Placed (D233):** not a phase. Phase 11's Options own it, beside Phase 20's captions. | Stage 2 review | Phase 11 | **At Phase 11's reconciliation, before build** |

### 4.2 Checks owed before a build

| Id | Check | Owner | When |
| --- | --- | --- | --- |
| C1 | Does an equipped item also stay in the inventory? If so, Phase 8's `take-item` must skip the equipped copy, so unconscious looting stays "non-equipped only" (D209). | Phase 8 | At Phase 8's reconciliation |
| C2 | Phase 10's `school` is "reserved" with no reader in Phase 10's own build, which fails the reader manifest. Proposed: the Skill Database groups and filters by school. | Phase 10 | At Phase 10's build |
| C3 | Phase 10's `damage` effect must apply hits through Phase 7's apply step (one pipeline, L6), carrying the hit's source. Phase 18's training depends on it. | Phases 7 and 10 | At Phase 10's build |

### 4.3 Cross-document inconsistencies

| Id | Where | Disagreement | Proposed fix |
| --- | --- | --- | --- |
| ~~X2~~ | `PHASE11_DESIGN.md` §9 and F `PlayerPrefs` | Phase 11 listed `volumes: { master, music, sfx }` as "reserved, no-op"; F's are `{ master, music, effects }` and live. | **Resolved** by an annotation in Phase 11 (Phase 20 v1, §0.3 #6). |
| X1 | `FOUNDATION_DESIGN.md` §3 ("v0 phases absorbed", row 17) and `PHASE6_DESIGN.md` R.10 | Both say jump moves to Phase 6, and Phase 6 calls it "open as F Q7". But F Q7 is decided: no jump input, scripted jumps only (F §7.9c). | F's row and Phase 6 R.10 both point to F Q7's decision. Phase 6 drops its reserved jump stamina cost, since there is no jump input to charge. |

---

## 5. Coverage

| Phase | Design document | Open questions | Notes |
| --- | --- | --- | --- |
| 1–5 Foundation | `FOUNDATION_DESIGN.md` | 0 | Built (v0.1). v0.2 in progress. |
| 5.5 Schema v2 | `PHASE5.5_DESIGN.md` | 0 | Dissolved into the foundation |
| 6 Core stats | v7 | 0 | X1 |
| 7 Equipment and damage types | v5 | 1 | |
| 8 Items, currency, inventory | v8 | 2 | C1 |
| 9 Enemies, resistance, loot | v6 | 3 | |
| 10 Spells and abilities | v7 | 0 | C2, C3 |
| 11 Runtime shell, saves, input | v2 | 0 | Owes difficulty and accessibility (G14, G15) |
| 12 Constants, variables, flags | v9 | 0 | |
| 13 Combat encounters, non-lethal defeat | v2 | 1 | Built before Phase 14, its first consumer (D209) |
| 14 Dialogue, shops, world interaction | v5 | 0 | |
| 15 Quests and journal | v2 | 0 | |
| 16 World clock, calendar, rest | v3 | 0 | |
| 17 World map, interiors, fast travel | v2 | 1 | Lockable doors (D230) |
| 18 Proficiencies (TEA) | v2 | 0 | Depends on C2, C3 |
| 19 Faction relations, standing, friendly fire | v2 | 0 | Closes G2 |
| 20 Audio | v2 | 0 | Resolves X2 |
| 21 NPC schedules and crowds | v2 | 0 | Seams for 22, 23, 25, 26–28 |
| 22 Companions and followers | v3 | 0 | Depends on P9-Q4 for mortal companions' packs |
| 23 Crime & Bounty | v2 | 0 | Seams for 25 and 29 |
| 24 Perk Trees | v2 | 0 | |
| 25 Crowd Scripting | v2 | 0 | Seams for 26, 27, 28 and 29 |
| 26 Traversal, mounts, vehicles | — | — | Not designed; designed next (D233). Partly absorbed by F. Jump links (G4) placed here (D230). Owned and summoned mounts on one model (D233) |
| 27 Weather and seasons | — | — | Not designed. Weather as a pure function of time (D233) |
| 28 Economy and trade | — | — | Not designed; hirelings (G8) placed here (D230). Profit only from carrying goods between regions (D233) |
| 29 NPC crime and faction wars | — | — | Not designed; placed by D224, renamed by D232. Territories change hands, no off-screen simulation (D233) |
| 30 Stealth | — | — | Not designed; new (G10, D233) |
| 31 Crafting | — | — | Not designed; new (G11, D233) |
| 32 Cutscenes | — | — | Not designed; new (G12, D233) |
| 33–39 Localization and platform | — | — | Not designed; achievements and statistics in 34 (G13). 30–36 from D231 until D233, 25–31 before D231, 24–30 in Roadmap v0 |
| Turn-based combat and arena staging | — | — | Later, not now (D209). Not placed. |

---

## 6. Closed

Rows move here when E answers, with the decision that closed them.

| Id | Question | Answer | Decision | Closed |
| --- | --- | --- | --- | --- |
| P17-Q1 | Doors that open and close? | Yes: lockable doors, gates and portcullises, in Phase 17 v2 (§2.6, chunk 17D) | D230 | 7 Dec 2026 |
| P18-Q1 | Choose starting proficiencies at character creation? | Yes, reusing Phase 11's allocation step | D211 | 6 Dec 2026 |
| P18-Q2 | Should unused proficiencies decay? | No | D211 | 6 Dec 2026 |
| P18-Q3 | Engine limits on trainers and skill books? | No; authored with variables | D211 | 6 Dec 2026 |
| P18-Q4 | Per-weapon bonuses when dual-wielding? | Yes, for damage: a weapon-gated `physDamage` bonus lands only on that weapon's hits | D211 | 6 Dec 2026 |
| P19-Q1 | Should Phase 14's `provoke` write a grudge? | Yes; built with Phase 14 | D213 | 6 Dec 2026 |
| P19-Q2 | Friendly fire as a player difficulty option? | No | D213 | 6 Dec 2026 |
| P19-Q3 | Faction-level friendly-fire override? | No; universal and per source only | D213 | 6 Dec 2026 |
| P19-Q4 | Crime and bounty system? | A separate phase, after Phase 22 in `ROADMAP.md` | D213 | 6 Dec 2026 |
| P19-Q5 | `propagateToFaction` on a standing faction drops standing into Hostile? | Yes | D213 | 6 Dec 2026 |
| P20-Q1 | Even out loudness at import? | Yes | D215 | 6 Dec 2026 |
| P20-Q2 | Intro-then-loop music? | Not now | D215 | 6 Dec 2026 |
| P20-Q3 | Whose footsteps are heard? | Everyone within a hearing range that can scale with a skill such as Perception | D215 | 6 Dec 2026 |
| P20-Q4 | Map music resumes after combat? | Yes, within 2 minutes | D215 | 6 Dec 2026 |
| P20-Q5 | Sound captions? | Yes, like Half-Life 2's closed captions | D215 | 6 Dec 2026 |
| P21-Q1 | Every scheduled NPC a resident? | No: placements for one-map NPCs, residents for lives that span maps | D217 | 6 Dec 2026 |
| P21-Q2 | Residents travel time between maps? | Not now | D217 | 6 Dec 2026 |
| P21-Q3 | Who in a crowd can be talked to? | Only marked templates are promoted; every other agent gives a one- or two-line remark | D217 | 6 Dec 2026 |
| P21-Q4 | Crowds scatter on violence? | Yes, on by default; crowd scripting is a future phase (G7) | D217 | 6 Dec 2026 |
| P21-Q5 | Sleeping NPCs in their beds? | Present, with a sleep clip | D217 | 6 Dec 2026 |
| P21-Q6 | Schedule granularity in the editor? | 30-minute steps; minutes in the data | D217 | 6 Dec 2026 |
| P22-Q1 | A tactical pause? | Yes, on its own key | D220 | 7 Dec 2026 |
| P22-Q2 | Companion kills give the protagonist EXP? | Yes, once per entity | D220 | 7 Dec 2026 |
| P22-Q3 | Companions train by use? | Yes, whichever character acts; not summons, pets or escorts | D220 | 7 Dec 2026 |
| P22-Q4 | Party harm costs standing? | Yes | D220 | 7 Dec 2026 |
| P22-Q5 | How companions level? | With the protagonist's level, plus authored growth | D220 | 7 Dec 2026 |
| P22-Q6 | Control summons and pets? | No | D220 | 7 Dec 2026 |
| P22-Q7 | The protagonist falls with companions standing? | Game over by default, plus a Story Mode toggle (first called Baby Mode, renamed by D221): companions fight on, and the run ends when the whole party is down | D220 | 7 Dec 2026 |
| P23-Q1 | Busy streets report unseen crimes? | Yes, through suspicion: unseen crimes raise a watched region's suspicion, and lingering while it is high identifies the party (E's area heat map); the ratio is authored, 0 is off | D223 | 7 Dec 2026 |
| P23-Q2 | Disguises now? | Yes | D223 | 7 Dec 2026 |
| P23-Q3 | Jail costs progress? | Yes: proficiency and level progress, each with its own setting, and exempt proficiencies; never a level | D223 | 7 Dec 2026 |
| P23-Q4 | Unseen theft marks goods stolen? | Yes | D223 | 7 Dec 2026 |
| P23-Q5 | Bounty fades by itself? | No | D223 | 7 Dec 2026 |
| P23-Q6 | NPC crime and gang wars? | Later (G9) | D223 | 7 Dec 2026 |
| P23-Q7 | Raise the star cap in play? | Yes, `set-max-stars` | D223 | 7 Dec 2026 |
| P24-Q1 | Who spends companions' perk points? | The player; `companionPerks: 'auto'` uses authored lists | D226 | 7 Dec 2026 |
| P24-Q2 | Requirements gate gaining only? | Yes; respec re-checks | D226 | 7 Dec 2026 |
| P24-Q3 | NWN's multiclass experience penalty? | A toggle, off by default | D226 | 7 Dec 2026 |
| P24-Q4 | Keep milestones beside automatic perks? | Yes | D226 | 7 Dec 2026 |
| P24-Q5 | A free respec button? | Not by default; `freeRespec` adds it | D226 | 7 Dec 2026 |
| P25-pre1 | What else belongs in Phase 25? | Crowd directives, commuter flows and ambient reactions, all three | D227 | 7 Dec 2026 |
| P25-pre2 | How much of a hostile crowd fights? | A capped mob; the rest flee | D227 | 7 Dec 2026 |
| P25-pre3 | How do passersby report a crime? | The author picks per law: call on the spot or run to a guard; call by default | D227 | 7 Dec 2026 |
| P25-pre4 | What happens to busy-street suspicion? | Keep both: passersby report what they see; suspicion covers what nobody saw | D227 | 7 Dec 2026 |
| P25-Q1 | Passersby witness standing harm? | Yes, without stepping out | D229 | 7 Dec 2026 |
| P25-Q2 | When is a dead passerby replaced? | After 24 game hours by default, per crowd; or never | D229 | 7 Dec 2026 |
| P25-Q3 | Surviving fighters return to the crowd? | Yes, once unseen | D229 | 7 Dec 2026 |
| P25-Q4 | Pause-in-dialogue and `cancel-report` for Phase 23's entity callers too? | Yes | D229 | 7 Dec 2026 |

Answers from before the register started are in each phase document and in `DECISIONS_LOG.md`.
