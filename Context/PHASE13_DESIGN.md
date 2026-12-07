# Phase 13 — Combat Encounters & Non-Lethal Defeat · Technical Design (v2)

*Numbered by D231 (G1), in build order. In Roadmap v0 numbering, and in decision-log entries before D231, this was Phase 16.*

**Status:** v2 — design (no code yet). Every open question answered (D209). Written on 3 Dec 2026, revised 6 Dec 2026, against *LoreEngine Foundation — Phases 1–5* (cited as **F**) and the runtime code on `main`. Phase numbers follow the build order (D231); `ROADMAP_v0.md` calls this phase "Combat Staging" and numbers it 16.

**Depends on:** F only.
- §5.4 tick order, §5.5 events, §5.6 the one evaluator and executor, §5.10 the save boundary.
- §6.9 the HUD, §6.10 the mixer and `change-bgm`.
- §7.4–§7.5 blocked edges in movement and pathing, §7.7 acquisition, §7.10 death and its restrictions, §7.11 brains.
- §8.6 generated forms and the trigger editor, §8.8 playtest overlays.

Nothing from Phases 6–12 and 14–17 is required. Roadmap v0 listed Phases 6–10 and 11 because arena staging had to reconcile damage, loot and EXP after a fight on another map. That work left this phase (§2).

**Blocks:**
- Phase 14 §7.3b and §13 G1: "in combat". The interim rule is deleted.
- Phase 15: "subdue without killing" objectives.
- Phase 16 §7.1: rest is refused in combat.
- Phase 17 §6.2: travel is refused in combat.
- Phase 22: downed companions reuse incapacitation.

**Placement:** built right after Phase 12, before Phase 14, its first consumer (D209). D231 numbered it 13, its place in the build order.

**Stage:** Stage 1 · **Effort:** High. Roadmap v0 had Extra High; arena staging and turn-based staging left the phase. · **Chunks:** two. 13A Combat state and incapacitation; 13B Authored encounters.

### Revision history

| | Change | Why |
| --- | --- | --- |
| v1 | First design. Action combat in place only; incapacitation set per character; game over by default, with authored knockouts; every fight tracked, plus authored encounters. | E's four answers, 3 Dec 2026 (§0.1). |
| v2 | Q1–Q5 answered. Placed after Phase 12. EXP once on incapacitation or death; loot on death; unconscious NPCs looted only by script, non-equipped items only (§6.7). Manual saves in combat, autosaves wait (Phase 11). Turn-based combat later, not now. Combat music while in combat, with an author toggle (§5.6), replacing a combat indicator. | E's answers, 6 Dec 2026 (§0.1). |

---

## 0. Decisions and findings this design is built on

### 0.1 E's decisions (3 Dec 2026)

| Question | E's decision | What it means here |
| --- | --- | --- |
| Combat staging | **Action, in place.** The Diablo cell of Roadmap v0's grid. | No arena maps, no transitions, no result reconciliation. Turn-based and arena staging stay possible in the engine but are not built or reserved here (§2). |
| Non-lethal defeat | **Set per character.** | An `incapacitate` component, on an archetype or a single placement, turns zero health into an incapacitated state with its own events (§6). |
| When the player goes down | **Game over by default, with authorable knockouts.** | F's default trigger "player died → end-session defeat" stays. An encounter or a region can incapacitate the player instead, and wake them somewhere (§6.6). |
| Encounters | **Tracked and authored.** | Every fight is tracked automatically (§5). Authors can also name an encounter: an arena region, participants, gates that lock, music, a boss health bar, and actions on victory, defeat and retreat (§7). |

Follow-up answers, 6 Dec 2026 (v1's open questions):

| Question | E's decision | What it means here |
| --- | --- | --- |
| Q1 Placement | **Build Phase 13 before Phase 14.** | Built right after Phase 12. The interim combat rule is never built. |
| Q2 EXP and loot | **EXP only. Loot on the dead body. Looting an unconscious NPC is a scripted exception, non-equipped items only. Implement only the cheaper options.** | EXP once per entity, on incapacitation or death. Loot rolls on death only. Unconscious looting uses Phase 8's existing item and currency actions in a trigger; no new action, no loot screen (§6.7). |
| Q3 Saving in combat | **Manual saves allowed; autosave waits for the fight to end.** | Amends Phase 11 §7.1 (§18). |
| Q4 Turn-based and arenas | **Later, not now. LoreEngine focuses on action RPG.** | No phase is placed for them. The turn-based parts of other phase documents were removed by the G3 cleanup and kept in `_v0` copies (§18, D230). |
| Q5 Combat indicator | **No icon. Play combat music while combat is active, and let it be toggled on and off.** | A combat track in project settings, with a per-map override; off when unset (§5.6). |

### 0.2 Is this the right phase? Yes, and it should move earlier

In Roadmap v0 numbering, Phase 16 owns combat staging, non-lethal defeat, and "the combat state machine": a real encounter that ends when every enemy that had acquired the player has left its combat state. With staging answered as "in place", what remains is exactly those last two. So this is the right phase.

The question that mattered more was where it sits. Three earlier phases already depend on "in combat" and were written against an interim rule:
- Phase 14 §7.3b: destructibles cost a turn in turn-based combat.
- Phase 16 §7.1: rest is hard-blocked in combat.
- Phase 17 §6.2: travel is hard-blocked in combat.

That is a sequencing inversion: the consumers ship before the owner. Chunk 13A needs nothing but F. **Decided (D209): Phase 13 is built right after Phase 12, before its first consumer, so the interim rule is never built.**

A second defect surfaced on the way. The interim rule as written (Phase 14 §13 G1) applies only "when the turn-based model is selected". Phase 16 §7.1 cites it, so in an action game rest would never be blocked. Phase 17 noticed this and extended the rule to action mode; Phase 16 did not. With this phase, both read `in-combat`, and the inconsistency goes away (§18).

### 0.3 Findings from source

Verified in the code on `main` and the fixtures on this branch.

| # | Verified | Where | Consequence for this design |
| --- | --- | --- | --- |
| 1 | `die()` sets `F_DEAD`; cancels attack, dodge, path and orders; clears the target; raises `entity-died` and the presentation `death`; plays `feedback.onDeath`; sets `despawnAt`; runs `onDeath.actions`. | `runtime/src/health.ts` 77–102 | Incapacitation reuses the restriction half of this function, and none of the death half. |
| 2 | `modify()` ignores entities with `F_DEAD`. | `health.ts` 30–33 | An incapacitated entity takes no damage and no healing, with no new code. Healing does not wake it; `revive` does (§6.5). |
| 3 | `F_DEAD` is read in brains, combat, movement, orders, sight, jumps, animator, health, the session and the view: about 25 sites. | `grep F_DEAD runtime/src` | Central decision (§3.1): incapacitation sets `F_DEAD` plus a second flag, so every one of those readers treats it as a corpse by default. |
| 4 | The `alive` and `count-alive` conditions use `entities.isActive()`; acquisition reads `F_DEAD` directly. | `conditions.ts` 95–105, `entities.ts` 252–255, `brains.ts` 142, 171 | `isActive()` can count incapacitated entities as alive without changing who acquisition will target. |
| 5 | Leaving a map puts every `F_DEAD` entity on the `removed` list. | `sim.ts` 757–760 | Must exempt incapacitated entities, or a subdued NPC vanishes when the player walks out. |
| 6 | Acquisition drops a target that dies or becomes untargetable, and forgets one unseen for `forgetMs`. Nothing acquires an attacker on being hit. | `brains.ts` 137–151 | A player sniping from beyond an enemy's acquisition range would never be "in combat" by targets alone. §5.2 adds a short linger after any traded hit. |
| 7 | Every melee hit lands in `Combat.hit()`, which writes `lastHitBy` and raises `attack-hit`. | `combat.ts` 402–410 | The one place to note a traded hit for the combat state (L6). Phase 10's projectile hits must reach the same place (§18). |
| 8 | `World.link` (per cell and direction, the movement modes that may cross) is computed once in the `World` constructor and never written again. Movement collision and pathing both read `link & mask`. | `world.ts` 114, 166–177; `movement.ts` 183, 239; `pathing.ts` 54, 240 | Closing a region's boundary edges in `link` stops walking, swimming, flying, knockback and click orders with no change to movement or pathing. The seal is the first runtime writer of `link`, so `World` must own the write (§7.4). |
| 9 | Airborne entities skip collision while a scripted jump carries them. | `movement.ts` 54–58 | A `scripted-jump` crosses a seal, as it crosses any wall. It is authored, so that is the author's call. |
| 10 | `leaveMap()` raises `map-unloaded` and then disposes the map scope. A cross-map `teleport` is deferred to the end of the tick. | `sim.ts` 747–773, 1042–1061 | An encounter cannot run its map's actions during a map change (§7.2, "Leaving the map"). |
| 11 | On map load the mixer preloads the map's music and the sounds its archetypes reference. A sound that is not decoded yet is skipped, never awaited. | F §6.10 | Encounter music must join the preload set, or the first fight starts in silence (§7.5). |
| 12 | The HUD draws the player's health and bars over damaged entities, skipping dead ones. | `player/src/hud.ts` 37–43 | Incapacitated entities lose their bars for free. The boss bar is new HUD work (§7.6). |
| 13 | A non-looping clip holds its last frame. | `animator.ts` 79–82 | An animation set without an `incapacitated` clip can show the death clip, held. |
| 14 | Every authored leaf field must have a reader and a test id in the reader manifest, or `readers.test.ts` fails. | `schema/src/readers.ts` | Every field this phase adds is listed with its reader and test (§16.5). |
| 15 | Emberfall's boss arena is the region `arena` (the inside of a rock frame), with one gate cell at (34, 22) in the frame. Trigger `enter-arena` counts visits and shows "The Ember Warden stirs."; trigger `warden-dies` ends the session in victory; the hero's `onDeath` ends it in defeat. | `fixtures/src/emberfall.ts` 53–54, 524–579, 444 | 13B re-authors the arena as the first authored encounter (§14). |

---

## 1. Goal

At the end of this phase, the runtime knows when the player is in combat: a real start and end, raised as events and readable as a condition, with no authoring. A character can be set to be incapacitated instead of killed at zero health. It then recovers on a timer, is revived, or is finished by script, so *"subdue Alva without killing her"* is authorable and playable. An author can wrap a fight in a named encounter: an arena region whose exits close, its own music, a boss health bar, and actions on victory, defeat and retreat. Losing is still game over by default; an encounter or a region can turn the player's defeat into a knockout that wakes them somewhere.

## 2. Non-goals

| Deferred | Owner |
| --- | --- |
| Turn-based combat: the stepped clock during fights, rounds, the ATB bar, a flee command, turn costs | **Later, not now (D209).** LoreEngine focuses on action RPG, so no phase is placed. F keeps the stepped clock, so the door stays open. |
| Arena staging: separate arena maps, the transition in and out, reconciling results, picking an arena by terrain | The same: later, not now. |
| `combatModel` and `staging` per-map fields | Not reserved. A field nothing reads is the "authorable but inert" defect; the turn-based phase adds them together with their readers. |
| Hostiles acquiring whoever strikes them | Phase 19, beside neutrals turning hostile when struck (F §7.2). **Flagged:** unowned for hostiles today. §5.2 gets the combat state right without it. |
| A temporary truce or brawl: NPCs friendly before and after a fight | Phase 19 (relations). Until then a brawl spawns hostile brawler archetypes (§14.2). |
| Companions in combat, and the party's combat state | Phase 22. Downed companions reuse `incapacitate`. The combat state here is the player's alone. |
| A get-up clip; a separate sound cue for going down | When the art contract asks for them. The entity stands straight into idle, and going down plays `feedback.onDeath`. |
| A loot screen for unconscious characters, a "take everything" action, pickpocketing, taking equipped items | Not built (D209: cheaper options only). Unconscious looting is scripted with Phase 8's actions (§6.7). |
| A player-facing option to mute combat music | Phase 11's Options, if a playtest asks for it (Q6). |
| A visual combat indicator | Not built (D209). Combat music is the signal (§5.6). |
| Seals that block sight or projectiles | Not planned. A seal is a movement barrier (§7.4). F's sight and projectile casts test cells, not edges. |

## 3. The central design decision: derive, don't duplicate

Everything in this phase is a new rule over state F already owns. Nothing here keeps a second copy of something another system writes.

| Need | Derived from | The one new rule |
| --- | --- | --- |
| In combat | Acquisition targets (F §7.7) and landed hits (`Combat.hit`) | The player is in combat while a hostile targets them, and for `lingerMs` after the last target or traded hit (§5) |
| Incapacitated | Death's restrictions (F §7.10, `F_DEAD`) | Zero health sets `F_DEAD` and `F_INCAPACITATED`, with no `entity-died` and no despawn (§6) |
| Gates that lock | Blocked edges (`World.link`), read by movement and pathing | While an encounter is active, `World` closes its region's boundary edges (§7.4) |
| Music | `change-bgm` (F §5.6, §6.10) | Combat and encounters each switch the track on their start and end; one owner picks which layer plays (§5.6) |
| Boss bar | The HUD's health bars (F §6.9) | The HUD draws one named bar from the runtime view (§7.6) |

### 3.1 Incapacitated is death that has not been committed

An incapacitated entity sets **both** `F_DEAD` and a new flag, `F_INCAPACITATED`. Every existing reader of `F_DEAD` treats it as a corpse: it does not move, attack, dodge or jump; it is not solid, not hit, not targeted and not acquired; it blocks no sight; its brain does not think; health changes ignore it. Only the six readers in §6.3 check the second flag and behave differently.

The alternatives lose:
- **A separate flag that every reader checks.** About 25 `F_DEAD` sites would each need a second check. A missed site is an incapacitated enemy that can still swing or still be shoved around. That fails open, and silently.
- **An "incapacitated" status effect** with every restriction plus `invulnerable` and `untargetable` (F §7.10). Closer, but effects do not stop brains, do not make an entity non-solid, and do not change its animation. Worse, `remove-effect` or an expired duration would wake it, so the state would have two writers.

The flag pair fails closed: a reader nobody thought about treats the entity as dead, which is nearly always right. A test enforces the opt-out list (§16.2).

This widens what `F_DEAD` means, from "dead" to "out of play: dead or incapacitated". The flag is runtime state, not schema, so nothing is versioned. The comment at `entities.ts` 29 changes with it, and §18 records the meaning change for every later phase that reads the flag.

### 3.2 Two smaller choices that follow the same rule

- **Encounters start only by an action.** The common start, "the player walks in", is F's `region-entered` trigger running `start-encounter`. An action also covers an ambush (`combat-started` with `in-region`), a dialogue line ("Draw your sword!"), and a timer. A `start` field with modes would duplicate triggers. The editor creates the trigger along with a new encounter (§13.1), so the common case is still one click.
- **The combat state lingers instead of changing enemy behavior.** "Hostiles acquire whoever hits them" would also close the sniping gap (§0.3 #6), but it changes how every enemy in every game behaves, and that is F §7.7's and Phase 19's call. A linger gets the combat state right and leaves behavior alone.

---

## 4. Data model

### 4.1 Authored (project)

All additions are minor, additive schema revisions (L3), behind the E-gated hot file (L4).

```ts
interface ProjectSettings {
  // ...F §4.5
  combat: {                          // NEW (13A)
    lingerMs: number;                // default 4000. How long the player stays in combat after the
                                     // last hostile target or traded hit (§5.2)
    music: { assetId: Id<'asset'>; fadeMs: number } | null;   // the combat track; null: off (§5.6)
  };
}

/** What happens instead of death at zero health. One type, used in four places (§6.1). */
interface IncapacitateRule {
  recoverAfterMs: number | null;     // null: incapacitated until `revive` or `kill`
  healthFraction: number;            // health on recovery, as a fraction of max; 0 < f <= 1
  onRecover?: Action[];              // run in the tick the timer ends, with the entity as subject.
                                     // Not run by `revive` (§6.5)
}

interface ComponentData {
  // ...F §4.5
  incapacitate?: IncapacitateRule;   // NEW (13A). On an archetype, or on one placement through overrides
}

interface AnimationSetDef {
  // ...F §4.5
  stateClips: { idle: string; move: string; dodge: string; hurt: string; death: string;
                incapacitated?: string };   // NEW (13A). Missing: the death clip, held on its last frame
}

interface RegionDef {
  // ...F §4.5, Phase 17 `interior`
  incapacitatePlayer?: IncapacitateRule;    // NEW (13A). A knockout zone: the player is incapacitated
                                            // here instead of killed. recoverAfterMs is required (§10)
}

interface MapDef {
  // ...F §4.5
  combatMusic?: { assetId: Id<'asset'>; fadeMs: number } | null;  // NEW (13A). Absent: the project's
                                     // combat track. null: no combat music on this map. Set: this map's track
  encounters?: EncounterDef[];       // NEW (13B). At most 64 per map
}

interface EncounterDef {             // NEW (13B), §7
  id: Id<'encounter'>;               // unique across the project
  name: string;                      // the editor's list and the playtest readout
  regionId: Id<'region'>;            // the arena, on the same map
  participants: EntityMatch | null;  // who must be beaten (§7.3). null: no automatic win, for
                                     // fights won by surviving or talking
  seal: boolean;                     // close the region's boundary to every mover while active (§7.4)
  bgm?: { assetId: Id<'asset'>; fadeMs: number };  // played at the start; the map's bgm returns at the end
  bossBar?: { who: EntityMatch; label?: string };  // the first standing participant it matches;
                                                   // label defaults to that entity's archetype name
  incapacitateParticipants?: IncapacitateRule;     // participants are incapacitated instead of dying
                                                   // while the encounter is active
  incapacitatePlayer?: IncapacitateRule;           // a knockout: losing this fight is not game over.
                                                   // recoverAfterMs is required (§10)
  repeatable: boolean;               // default false: once won, start-encounter does nothing
  onStart?: Action[];
  onWon?: Action[];
  onLost?: Action[];
  onFled?: Action[];                 // not run when the player leaves the map (§7.2)
}

type EncounterOutcome = 'won' | 'lost' | 'fled';
```

`Id<'encounter'>` is a new id brand.

### 4.2 Played (save)

See §9. Three additions: the combat state (13A), the incapacitation state on saved entities (13A), and the encounter block (13B).

### 4.3 Runtime state and its owners

| State | Owner (only writer) | Readers |
| --- | --- | --- |
| `lastEngagedTick`, `inCombat` | `CombatTracker` (13A), session scope | `in-combat`, the view, Phases 16 and 17 refusals |
| `F_INCAPACITATED`, ticks left, rule reference, per entity | `Health` (13A) | Every `F_DEAD` reader (as a corpse), the six readers in §6.3 |
| Active encounter, participants, won list | `Encounters` (13B), map scope for the active encounter and session scope for the won list | `encounter-active`, `encounter-won`, the view |
| `World.link` | `World`, as before. The seal asks `World` to close and reopen edges (§7.4) | Movement, pathing |
| Music layer: map, combat or encounter | `Music` (13A), session scope. The only source of automatic `change-bgm` (§5.6) | The audio mixer, through presentation events |
| Whether an entity has given EXP | Phase 9's progression code (one bit per entity, §6.7) | Phase 9's EXP award |

---

## 5. Combat state (13A)

### 5.1 Owner

A `CombatTracker` in `runtime` (`combat-state.ts`), session-scoped. It is the only writer of `lastEngagedTick` and `inCombat`. `Combat.hit()` calls `tracker.noteHit(attacker, victim)`; that is the only way in from outside.

### 5.2 The rule

```
engaged on tick t  ⇔  some entity's acquisition target is the player
                       or a hit landed on tick t between the player and an entity hostile to the player,
                          in either direction
lastEngagedTick    =  the last tick on which the player was engaged (−1 if never)
inCombat on tick t ⇔  lastEngagedTick ≥ 0 and t − lastEngagedTick < lingerTicks
lingerTicks        =  max(1, msToTicks(settings.combat.lingerMs))
```

Why each part:
- **Targets** are E's definition from Phase 14 G1: combat lasts while any enemy that acquired the player still has them as its target. Acquisition only targets hostiles (F §7.7), so the target test needs no relation check.
- **Traded hits** close the gap in §0.3 #6. Sniping an enemy from beyond its acquisition range still counts as fighting, so rest and travel stay blocked.
- **The linger** gives the end a little hysteresis. Without it, a target lost and reacquired across a 6-tick acquisition scan would flicker combat off and on. 4 s is long enough to bridge a scan gap or a pause while kiting, and short enough that rest becomes available soon after the last enemy falls.

### 5.3 Where it runs

A new tick slot, `combat`, right after step 8 (health and deaths). The tick now reads: … 8 health · **8b combat and encounters** · 9 terrain contact · …

- Targets are set at step 3, hits land at step 6, deaths and incapacitations happen at step 8. All of them are settled by 8b.
- The encounter check (13B) runs in the same slot, right after the tracker, so an encounter's outcome sees this tick's deaths.
- Timers (11) and dispatch (12) come after, so triggers react in the same tick.

Phase 6 adds a slot after step 7 for regeneration; the two do not interact. With both phases built the tick has 14 slots. Changing the order is a design change (F §5.4), and this document is that change (§18).

### 5.4 Events and readers

- **`combat-started`** when `inCombat` turns true; **`combat-ended`** when it turns false. The subject is the player. At most one of each per tick.
- **Leaving the map ends combat at once.** `combat-ended` is raised just before `map-unloaded`, so whatever hears that event hears this one first. On the new map the player starts out of combat.
- **Loading a save** restores `lastEngagedTick` and `inCombat` and raises nothing, because nothing changed.

Readers: the `in-combat` condition; Phase 16's rest refusal; Phase 17's travel refusal; Phase 11's autosave, which waits for `combat-ended` (§18); combat music (§5.6); and `view.inCombat()` for the playtest readout. Encounters do **not** read it; they track their own participants (§7.3).

### 5.5 Edge cases

| Case | Result |
| --- | --- |
| A distant archer that still sees the player | In combat; it is shooting at you. Phase 14's "known edge" was about turn costs under the interim rule, and this definition makes the archer case correct rather than an exception. |
| The archer loses sight | Combat ends `forgetMs` + `lingerMs` later. |
| An enemy leashes home | `return-home` clears its target (F §7.11); combat ends `lingerMs` later. |
| Hitting a hostile training dummy with no `acquisition` | In combat for `lingerMs` after each hit. Harmless, and consistent. |
| Hitting a neutral | Not combat. Phase 19 makes it hostile first. |
| Friendly fire on an ally | Not combat. Only hits against an entity hostile to the player count. |
| A player with no faction | Neutral to everyone (F §7.7), so never acquired and never in combat. |
| The player is incapacitated | Hostiles drop the target (`F_DEAD`); combat ends `lingerMs` later unless a hit lands. |

### 5.6 Combat music

E's call (D209): no combat icon; music is the signal. While the player is in combat, the combat track plays.

**Which track.** The map's `combatMusic` when the map sets it, otherwise `settings.combat.music`. `null` at either level is off: the project toggle turns combat music off everywhere, and the map toggle turns it off on one map, such as a town where the map's own music should carry on.

**One owner, three layers.** A small `Music` system in `runtime` (`music.ts`) is the only source of automatic `change-bgm` events. It keeps one value, the layer now playing: `map`, `combat` or `encounter`. Switches happen only on these transitions:

| Transition | If | Plays | Layer becomes |
| --- | --- | --- | --- |
| `combat-started` | the layer is `map` and combat music is on for this map | the combat track, with its `fadeMs` | `combat` |
| `combat-ended` | the layer is `combat` | the map's `bgm`, or silence, with the combat track's `fadeMs` | `map` |
| An encounter with `bgm` starts (13B) | always | the encounter's track | `encounter` |
| That encounter ends | the layer is `encounter` | the map's `bgm`, or silence | `map` |
| The player changes map | always | nothing; F plays the new map's track on load | `map` |

Two consequences, both deliberate:
- **An encounter's track outranks combat music.** A fight that starts while a boss track plays keeps the boss track.
- **After a boss falls, the map's track returns at once,** even though combat lingers for `lingerMs`. Combat music waits for the next `combat-started`. Otherwise the player would hear boss music, then four seconds of combat music, then the map's track.

**Authored `change-bgm` still works.** A trigger's `change-bgm` plays at once and holds until the next transition in the table, which then picks the track by its own rule. The runtime does not try to remember what a trigger chose.

*(Phase 20 v1, 6 Dec 2026: the `map` layer's track becomes a **base track**: the music of the region holding the listener, or the map's, with a night version between dusk and dawn. Region changes, dusk and dawn are new transitions of this same table, and a base track interrupted by combat or an encounter resumes where it stopped within 2 minutes. `Music` stays the only owner. See `PHASE20_DESIGN.md` §7.4.)*

**Save and load.** The layer is saved with the combat state (§9). On load, a `combat` or `encounter` layer raises its track again after `map-loaded`.

**Preload.** A map's preload set gains the combat track it would use (amendment to F §6.10, §18), so the first fight of a visit does not start in silence.

**Cost.** One byte of state; work only on the transitions above.

---

## 6. Incapacitation (13A)

### 6.1 Which rule applies

`Health.step()` calls `resolveZeroHealth(i)` where it calls `die(i)` today. The first rule that applies wins:

**The player:**
1. The active encounter's `incapacitatePlayer` (13B).
2. `incapacitatePlayer` on the first region, in authored order, that contains the player's cell.
3. The player's own `incapacitate` component.
4. Otherwise, die.

**Everyone else:**
1. The active encounter's `incapacitateParticipants`, if the entity is a participant (13B).
2. Its own `incapacitate` component.
3. Otherwise, die.

The narrowest scope wins: a fight or a place overrides the character. A tavern brawl makes everyone in it non-lethal, including characters who would die anywhere else.

### 6.2 Going down

In step 8, in the same tick health reaches zero:

1. Every restriction `die()` applies: attack, dodge, path and orders cancelled; target cleared.
2. Set `F_DEAD | F_INCAPACITATED`. Health stays 0.
3. Record the ticks left (`msToTicks(recoverAfterMs)`, or −1 for none), the rule's `healthFraction`, and which rule it was (§9).
4. Raise `entity-incapacitated` with the entity as subject and `lastHitBy` as other (when still alive), and the presentation event `incapacitated`.
5. Play `feedback.onDeath`.

What does **not** happen: no `entity-died`, no `onDeath.actions`, no `despawnAt`, no `removed` entry. Phase 9 awards EXP here when the player downed it, once per entity; loot waits for death (§6.7).

### 6.3 The corpse rule and its opt-outs

**Every reader of `F_DEAD` treats an incapacitated entity as a corpse, except these six.**

| Reader | Dead | Incapacitated | Where |
| --- | --- | --- | --- |
| Health step | Despawns at `despawnAt` | Counts down to recovery; never despawns | `health.ts` `step()` |
| `alive`, `count-alive` | False; not counted | **True; counted.** It is alive. | `entities.isActive()` |
| Animator | `stateClips.death` | `stateClips.incapacitated`, else the death clip held | `animator.ts` 45 |
| Interact and click | Ignored | An incapacitated entity with `interactable` can be used, so the player can talk to a subdued Alva. It is never offered as an attack. | `orders.ts` 58, 141 |
| Map unload | Joins `removed` | Kept as lasting state, its timer frozen | `sim.ts` `leaveMap()` |
| Save capture and restore | `health.dead` | The `incapacitated` block (§9) | `sim.ts` `capture()`, `applyPatch()` |

Inherited without change: not solid, no movement, no attacks, dodges or jumps, never hit, dropped as a target and never acquired, blocks no sight, no terrain contact, no brain, health changes ignored, no health bar.

Effects keep their clocks on an incapacitated entity, exactly as they do on a corpse today; health payloads do nothing.

**Later phases:** a reader of `F_DEAD` in Phases 6–12 and 14–17 follows the same rule unless its own document says otherwise. Phase 6 regeneration, for example, skips incapacitated entities because it skips dead ones.

### 6.4 Recovery

When the ticks left reach 0 in the health step:

1. Clear `F_DEAD | F_INCAPACITATED`. Health = max(1, round(max × `healthFraction`)); `hpSeen` = health, so no threshold event fires.
2. The brain re-enters its `initial` state and runs its `onEnter`. The state it fell in (attack, chase) assumed a target that is gone.
3. Run the rule's `onRecover`, with the entity as subject.
4. Raise `entity-recovered` and the presentation event `recovered`. The animator returns to idle.

Time and maps:
- Phase 16's `skipTime` advances the ticks left like any other "ticks remaining" (Phase 16 R.2). A recovery reached inside a skip happens at the end of the skip, with its event.
- On a map the player has left, nothing simulates (F §5.10), so the timer is frozen with the rest of that map, as its health is.

### 6.5 `revive` and `kill`

- **`revive { target, healthFraction }`.** Each matched incapacitated entity stands now, exactly as §6.4 but without `onRecover`: that list belongs to the rule's timer, and a script that revives can run its own actions beside it. Standing and dead targets are left alone. Raises `entity-recovered`.
- **`kill { target }`.** Each matched living entity, standing or incapacitated, dies now through `die()`: `entity-died`, `onDeath`, despawn, `removed`. No incapacitation rule applies; `kill` means kill. The killer is `lastHitBy`. This serves "Finish her" in a dialogue, and scripted deaths that today need `modify-health -9999`.

### 6.6 Knockouts

"Knockout" is a word for prose only: the player incapacitated by an encounter's or a region's rule. There is no separate type or event.

- **Game over stays the default.** F's starter trigger "player died → end-session defeat" does not fire on a knockout, because nothing died.
- **Rules that can knock the player out must recover.** `incapacitatePlayer` on an encounter or a region requires `recoverAfterMs`, so a knockout can never soft-lock the game (§10). An `incapacitate` component on the player's own archetype with no recovery is a warning, since a trigger may revive them.
- **While the player is down:** input is ignored (`F_DEAD`), hostiles drop the target, and the HUD dims the screen (§13.3).
- **Waking somewhere:** the rule's `onRecover` runs in the tick the player stands, with the player as subject. *Lose the brawl, wake in the street, purse lighter:* `teleport` to the tavern door, Phase 8's `take-currency`, a `show-message`.
- **A player who stands up beside the enemies** may be acquired again at once. An author who wants a grace period applies an i-frame effect in `onRecover`.

### 6.7 EXP and loot (D209)

**EXP: once per entity, on the first of incapacitation or death.**
- Phase 9 awards an entity's EXP when it is incapacitated or dies with the player as `lastHitBy` (Phase 9 R.4), whichever comes first.
- One bit per entity, `expAwarded`, owned by Phase 9's progression code and saved with the entity, stops a second award. Without it a player could knock an enemy down, let it recover, and knock it down again for EXP.
- A `kill` on an entity that has already given EXP gives none.

Sparing an enemy therefore earns the same EXP as killing it. Mercy is never the worse choice.

**Loot: on the dead body only.** Phase 9's `loot` table rolls on `entity-died`, as Phase 9 R.6 says. Incapacitation rolls nothing.

**Looting an unconscious NPC: by script, non-equipped items only.** This is the exception, not the norm, and it is built the cheapest way: with no new engine code.
- The author gives the NPC `interactable` and writes a trigger: when `interacted` with it, given `incapacitated { who: subject }`, run Phase 8's `take-item` and `take-currency` on the NPC and `give-item` and `give-currency` on the player.
- The items are the ones the author names, from the NPC's `inventory` and `wallet` (Phase 8 R.1). Its `loadout` (Phase 7) is a separate component that these actions do not touch.
- **Not yet verified:** whether an equipped item also stays in the inventory. If it does, Phase 8's `take-item` must skip the copy the loadout has equipped, so "non-equipped only" holds (§18).
- A trigger with `once`, or a variable, stops a second take.
- Overflow follows Phase 8's `give-item` rule.

Two options are deliberately not built, and are the next-cheapest if a game needs them:
- A "take everything" action that moves an NPC's whole inventory and wallet to the player.
- A loot screen.

---

## 7. Authored encounters (13B)

### 7.1 What an encounter is

A named fight on one map: an arena region, the participants who must be beaten, and what changes while it runs. The type is in §4.1. Each feature is optional except the region.

### 7.2 Lifecycle

**Starting.** Only `start-encounter { encounterId }` starts an encounter. It is refused, with a diagnostic, when the encounter is not on the current map, another encounter is active, it is won and not `repeatable`, or there is no player. On start, in order:

1. Take the participants (§7.3).
2. Apply the seal, if `seal` (§7.4).
3. Switch the music to the encounter's track, if `bgm` (§5.6, §7.5).
4. Show the boss bar, if `bossBar` (§7.6).
5. Raise `encounter-started { encounterId }`.
6. Run `onStart`, with the player as subject.

At most one encounter is active at a time. Two overlapping fights would need a rule for whose music plays and whose seal wins, and no game in the reference set needs it.

**Resolving.** Each tick in the combat slot, after the tracker, the first that holds:

1. **Lost:** the player is dead or incapacitated.
2. **Won:** `participants` is not null, at least one participant has joined, and every participant is dead, incapacitated or gone.
3. **Fled:** the player's cell is outside the region, and no participant has the player as its target.

When the player and the last enemy fall in the same tick, the fight is lost: the player cannot win while down.

**Ending**, with any outcome, in order:

1. Release the seal.
2. If the encounter set music, switch back to the map's `bgm` (or silence), with the same `fadeMs` (§5.6).
3. Hide the boss bar.
4. If won, add the encounter to the won list.
5. Raise `encounter-ended { encounterId, outcome }`.
6. Run `onWon`, `onLost` or `onFled`, with the player as subject.

The outcome actions run after the music returns, so a `change-bgm` in `onWon` (a victory sting) wins. An outcome action may start another encounter, since the first one is already over: that is how waves chain.

**`end-encounter { outcome }`** ends the active encounter now, with the given outcome, through the same steps. It serves fights won by surviving a timer or by talking. With no active encounter it does nothing.

**Leaving the map.** An encounter cannot outlive its map. When the map unloads with an encounter active, it ends as `fled`:
- the seal goes with the map;
- the music is not changed, because the next map sets its own and the layer resets (§5.6);
- `encounter-ended` is raised just before `map-unloaded`;
- **`onFled` does not run**, because the map's state is being written and disposed (§0.3 #10).

An author who needs consequences for teleporting out mid-fight uses a global trigger on `encounter-ended`. The editor says so beside `onFled`.

### 7.3 Participants

- **Who joins:** entities that match `participants` and are standing (alive, not dead, not incapacitated) in the region's cells when the encounter starts. Also any entity spawned while it is active that matches and lands in the region, such as adds a boss summons or the next wave. Walking in later does not join; membership is fixed and deterministic.
- **Never the player.**
- **Once joined, always a participant.** Leaving the region does not remove one; it must still be beaten.
- **Beaten** means dead, incapacitated or gone (despawned). A participant that recovers counts as standing again, so with `incapacitateParticipants` the player must have them all down at once.
- **Cap:** 256 participants. Matches beyond the cap do not join, with a diagnostic.
- **`participants: null`** has no automatic win. The encounter ends by `end-encounter`, by loss, or by fleeing. Use it for "survive 60 seconds" or "hold the gate until the bell".

### 7.4 The seal

**The boundary** is every directed edge between a region cell and a neighbor outside the region, in both directions.

**While the encounter is active,** `World` clears every movement mode bit (walk, swim, fly) on those edges and holds the original bits aside. **At the end** it writes them back, byte for byte.

**`World` is the only writer of `link`.** No other code writes it today (§0.3 #8), and no designed phase plans to: Phase 14 R.5 makes a destroyed tree stop blocking by turning its collider non-solid, not by changing passability. If a later phase ever recomputes a cell's links, it must go through `World` and update the held value while the edge is sealed, instead of reopening it.

Because movement and pathing already read `link`:
- No entity walks, swims, flies, is knocked back or is click-ordered across a sealed edge.
- A path that runs through one fails, and brains retry under F's existing caps (F §9.2).
- Entities outside cannot get in.
- An entity that overlaps a sealed edge when it closes is pushed to its center's side the next time it moves: F's collision pushes away from the nearest point on a blocked edge (`movement.ts` `collide()`).

Authored moves are not stopped: `teleport`, and `scripted-jump` (§0.3 #9). Sight and projectiles pass through (§2).

**Presentation:** the renderer draws a barrier along sealed edges that face walkable ground, read from `view.sealedEdges()`. Edges terrain already blocks need no barrier. In Emberfall that is one gate cell. The barrier has one look in v1.

**Cap:** 4,096 directed edges per sealing encounter (§10). The held-aside buffer is allocated when the map opens, sized to that map's largest sealing encounter, and released with the map scope.

### 7.5 Music

The encounter's track is the `encounter` layer of §5.6's music rule.
- **Start:** the encounter's track with `bgm.fadeMs`, through the same presentation event `change-bgm` raises (L6). It outranks combat music.
- **End:** the map's `bgm`, or silence when the map has none. Combat music, if the fight is still lingering, waits for the next `combat-started`.
- **Outcome actions run after the switch,** so a `change-bgm` in `onWon` (a victory sting) wins.
- **Preload:** the map's preload set gains its encounters' tracks (amendment to F §6.10, §18). Without it the first fight would start silent, because an undecoded sound is skipped.
- **Loading a save** with an encounter active raises its track again after `map-loaded`.

### 7.6 Boss bar

- **What it shows:** the first standing participant that `bossBar.who` matches, in entity-index order. When it falls, the bar moves to the next one, which covers a boss whose second form is a new spawn. With none left the bar hides.
- **Label:** `bossBar.label`, or that entity's archetype name.
- **Where:** a wide bar at the top center of the HUD, in the HUD's existing skin (D203).
- **No double bar:** while an entity has the boss bar, its small health bar over its head is hidden.
- **The view** exposes `view.encounter()`: `{ name, bossIndex, label } | null`. Health comes from the entity view, as for every other bar.

---

## 8. Vocabulary added by this phase

The owner of a feature adds its vocabulary (Phase 12 §R). All entries use the `type` discriminant. F §8.6's generated forms make each one authorable, and the form test fails if one is missed.

| Kind | Added | Chunk |
| --- | --- | --- |
| Events | `combat-started`, `combat-ended` | 13A |
| | `entity-incapacitated { who: EntityMatch }`, `entity-recovered { who: EntityMatch }` | 13A |
| | `encounter-started { encounterId }`, `encounter-ended { encounterId; outcome?: EncounterOutcome }`. With no outcome the pattern matches any. | 13B |
| Conditions | `in-combat` (the player; no parameters) | 13A |
| | `incapacitated { who: EntityMatch }`: true when any matched entity is incapacitated | 13A |
| | `encounter-active { encounterId? }`: with no id, any encounter | 13B |
| | `encounter-won { encounterId }`: won at least once in this playthrough | 13B |
| Actions | `revive { target: EntityMatch; healthFraction: number }`, `kill { target: EntityMatch }` | 13A |
| | `start-encounter { encounterId }`, `end-encounter { outcome: EncounterOutcome }` | 13B |

`count-alive` counts incapacitated entities, because they are alive. "Every bandit beaten" is an encounter's `won`, or `count-alive` combined with `incapacitated`.

Recipes that need no new vocabulary:
- **Subdue objective** (Phase 15): `completeOn` a trigger on `entity-incapacitated { who: placement alva }`; `failOn` a trigger on `entity-died` for the same placement.
- **Ambush when spotted:** trigger `combat-started`, given `in-region { who: player, regionId: camp }`, then `start-encounter camp-fight`.

---

## 9. Save changes

```ts
interface SaveState {
  // ...F §5.10 and later phases
  combat: { lastEngagedTick: number; inCombat: boolean;          // NEW (13A); −1 when never engaged
            musicLayer: 'map' | 'combat' | 'encounter' };         // §5.6
  encounters: {                                                  // NEW (13B)
    won: Id<'encounter'>[];                                      // bounded by the authored encounters
    active: { id: Id<'encounter'>; startedTick: number;
              participants: EntityId[]; joinedAny: boolean } | null;
  };
}

// The health part of a saved entity's ComponentPatch (F §5.10), in full state and in lasting state alike:
interface HealthPatch {
  // ...current, dead, seen, lastHitBy, despawnAt, hurtUntil
  incapacitated?: {                  // NEW (13A); dead is false when this is present
    ticksLeft: number;               // −1: until revive or kill
    healthFraction: number;
    rule: string;                    // 'self' | 'encounter:<encounterId>' | 'region:<mapId>/<regionId>'
  };
}
```

- **Participants keep their ids** across a save, because current-map entities are restored with their saved ids (`sim.ts` `capture()` and `spawnSerialized()`).
- **Incapacitated entities on other maps** are always written into lasting state, never into `removed`, with their timers frozen.
- **`expAwarded`** (§6.7) is Phase 9's bit and travels in Phase 9's part of the saved entity.
- **On load,** the seal and the music of an active encounter are applied again.
- **A rule that no longer resolves** after a content change (its encounter or region was deleted) still recovers at the saved time with the saved fraction, skips `onRecover`, and reports a diagnostic. This is F §5.10's content-changed rule.
- **A save without these blocks** loads as not in combat, on the `map` music layer, with no encounter and nobody incapacitated. No version bump.

---

## 10. Validation and lint

**Validator errors** (the project cannot be saved):
- `healthFraction` outside (0, 1].
- `incapacitatePlayer` on an encounter or a region without `recoverAfterMs`.
- An encounter id that is not unique across the project.
- `regionId` not on the encounter's map.
- More than 64 encounters on one map.
- A sealing encounter whose boundary has more than 4,096 directed edges.
- A music `assetId` (the combat track in settings or on a map, or an encounter's `bgm`) that is not an audio asset.
- `start-encounter` in a map trigger that names an encounter not on that map. Elsewhere (global triggers, archetype actions) the check happens at run time and reports a diagnostic.

**Lint warnings** (shown in the editor, click to focus):
- `participants` is not null but matches no placement inside the region, and `onStart` spawns nothing.
- The player's archetype has `incapacitate` with no `recoverAfterMs`.
- A sealing encounter's region holds no cell the player can stand on.
- An encounter that nothing starts: no `start-encounter` names it anywhere.

---

## 11. Provider split

LoreEngine's runtime is headless; the renderer, HUD and mixer are clients that read the view and presentation events (F §7.13).

| Shared rule (runtime) | Client implementation |
| --- | --- |
| Combat state, its events, `in-combat` | The playtest readout reads `view.inCombat()`. No combat indicator in the HUD; combat music is the signal (D209). |
| Zero-health resolution, incapacitation, recovery, `revive`, `kill` | Animator clip choice is runtime; `render` draws the frame. HUD dims while the player is down. |
| Encounter lifecycle, participants, outcomes, won list | Playtest readout shows the active encounter |
| The seal (`World.link`) | `render` draws the barrier from `view.sealedEdges()` |
| The music layer and its switches (§5.6), as presentation events | `audio` mixer crossfades and preloads |
| Boss bar target and label (`view.encounter()`) | `player` HUD draws the bar |

---

## 12. Resource budgets

| System | Per tick | Memory | Allocation |
| --- | --- | --- | --- |
| Combat tracker | One pass over the entity target array: ≤ 0.02 ms at 300 entities | A few scalars | None |
| Incapacitation | Inside the existing health pass; no extra pass | Per entity: ticks left (Int32) and rule index (Uint16), 48 KB at 8,192 entities | None |
| Encounter check | O(participants) plus one region lookup, ≤ 0.01 ms at 256 participants | Participant buffer, Int32 × 256, per map | None per tick. Start and end allocate nothing; buffers are made when the map opens. |
| Music layer | Zero per tick; work only on combat and encounter transitions | One byte | None |
| EXP once | One bit test on incapacitation or death (Phase 9's code) | One bit per entity | None |
| Seal | Zero per tick. Start and end: O(boundary edges) | Held-aside buffer, ≤ 4,096 × 5 bytes, per map that has a sealing encounter | None after map open |

**Caps:** 64 encounters per map; 256 participants per encounter; 4,096 sealed directed edges per encounter; one active encounter.

**Lifetimes:**
- The tracker and the won list belong to the session.
- The active encounter, its participant buffer and its seal buffer belong to the map scope. Unloading the map ends the encounter and releases them.

**The F tick budget** (4 ms on the 300-entity bench, F §9.1) gains under 0.05 ms. The bench gets a variant with one active sealing encounter and 60 participants, and the zero-allocation gate (F §9.4) runs on it.

---

## 13. UI

### 13.1 Editor

- **Incapacitate** appears as a component section in the archetype editor and in placement overrides, from the generated forms: recover after (ms, or "never"), health fraction, on recover.
- **Region inspector:** a "Knockout zone" toggle that edits `incapacitatePlayer`.
- **Map panel, Encounters list,** beside Regions and Triggers. Each encounter is a form:
  - name, region picker, participants match (or "none: no automatic win");
  - seal toggle, music picker with fade, boss bar match and label;
  - non-lethal rules for participants and for the player;
  - `repeatable`;
  - the four action lists. The `onFled` hint says it does not run when the player leaves the map.
- **New encounter** creates the encounter and a map trigger "player enters *region* → `start-encounter`", selected so the author sees it. It is an ordinary trigger, editable or removable.
- **Canvas overlay:** selecting an encounter highlights its region and draws the edges a seal would close, dashed, in the blocked-edge overlay's color.
- **Settings:** `combat.lingerMs` and a **Combat music** toggle with a track picker and fade in the project settings form. The map inspector gets the same toggle as an override: "Project default", "Off on this map", or a track of its own.

### 13.2 Playtest

The readout gains `combat: yes/no` and the active encounter's name. The existing per-enemy target overlay (F §8.8) shows who is keeping combat alive.

### 13.3 Player HUD

- **Boss bar:** top center, label above, health fraction. HUD skin per D203.
- **Player incapacitated:** the screen dims over about 0.6 s with the label "Knocked out", and brightens when the player stands.
- **No combat indicator** (D209). Combat music is the signal.

---

## 14. Emberfall

### 14.1 The arena, re-authored

- **New encounter `warden-fight`:**
  - region `arena`; participants: placement `warden`; `seal: true`, which closes the one gate cell at (34, 22);
  - boss bar on the warden with label "Ember Warden";
  - `onWon: end-session victory`.
- **No encounter or combat music in the fixture,** since Emberfall has one track. Both music paths are tested with test-local asset references.
- **`enter-arena`** gains `start-encounter warden-fight` after its message.
- **`warden-dies`** is removed; `onWon` replaces it.
- **The player-facing result is unchanged:** killing the warden still ends the session in victory. The existing victory test now passes through the encounter.

### 14.2 Test fixtures beside Emberfall

Not in the shipped fixture, to keep it small:
- **"Subdue":** an NPC placement with `incapacitate { recoverAfterMs: 20000, healthFraction: 0.3 }` and `interactable`.
- **"Brawl":** a sealed encounter whose participants are spawned brawlers, with `incapacitateParticipants` and `incapacitatePlayer`; `onRecover` teleports the player to a door.
- **"Knockout zone":** a region with `incapacitatePlayer`.

---

## 15. Build order

| Chunk | Contents | Seam |
| --- | --- | --- |
| **13A Combat state and incapacitation** | The `combat` tick slot and `CombatTracker`; `noteHit` in `Combat.hit`; `F_INCAPACITATED`, `resolveZeroHealth`, recovery, the six opt-outs; `revive`, `kill`; the `Music` layer and combat music; the 13A vocabulary; `ProjectSettings.combat`, `MapDef.combatMusic`, `ComponentData.incapacitate`, `stateClips.incapacitated`, `RegionDef.incapacitatePlayer`; the save additions; the HUD dim; the playtest readout; reader-manifest rows; tests. **Edits to systems built before it:** Phase 9's EXP award also hears `entity-incapacitated` and keeps `expAwarded`; Phase 10's projectile hits note the exchange; Phase 11's autosave waits for `combat-ended`. | Useful on its own. Rest and travel refusals, subdue quests and combat music need only this. |
| **13B Authored encounters** | `MapDef.encounters`; the `Encounters` system in the combat slot; the seal in `World`; music and preload; boss bar in the view and HUD; the 13B vocabulary; the encounter rules in `resolveZeroHealth`; the save block; the editor's Encounters list, template trigger and overlay; lint; Emberfall re-authored; tests. | Builds on 13A's slot and incapacitation. Nothing earlier depends on it. |

Phase 13 is built after Phases 6–12 (D209), which is why 13A reaches into Phases 9, 10 and 11. Each of those edits is small and is listed in §18.

Each chunk passes F §9.6's gates: types, builds, boundaries, its own tests, every earlier test, replay determinism, leak gates and benches.

---

## 16. Testing

### 16.1 ★ Signature tests

1. **★ Combat starts and ends** (13A). An enemy acquires the player: `combat-started` exactly once. It leashes home: `combat-ended` exactly `lingerMs` later. An archer that keeps sight keeps combat; one that loses sight ends it after `forgetMs` + `lingerMs`. Sniping a hostile from beyond its acquisition range is in combat for `lingerMs` after each hit. Leaving the map ends combat at once, with `combat-ended` raised before `map-unloaded`.
2. **★ Subdue Alva** (13A). At zero health an entity with `incapacitate`:
   - raises `entity-incapacitated`, with no `entity-died` and no despawn;
   - keeps `alive` true and is counted by `count-alive`;
   - can be talked to and cannot be attacked.

   Then save, load, leave the map and come back: still incapacitated with the same ticks left. It recovers on time at `healthFraction`, in its brain's initial state, raising `entity-recovered`. `kill` on it raises `entity-died` exactly once.
3. **★ Knockout or game over** (13A and 13B). The same fight twice:
   - Without `incapacitatePlayer`: `entity-died`, then the starter trigger ends the session in defeat.
   - With it: the encounter is lost, `onLost` runs, and the player wakes `recoverAfterMs` later where `onRecover` teleported them. The session continues.
4. **★ The seal holds** (13B). 10,000 seeded random moves, dodges, heavy knockbacks, click orders to points outside, and a flying entity: no entity crosses a sealed edge while the encounter is active. After it ends, `World.link` is byte-identical to its state before the start. The same holds across 100 start and end cycles.

### 16.2 Behavior tests

- **Corpse parity:** a table-driven test over every `F_DEAD` reader not in §6.3. In each, an incapacitated entity behaves exactly like a dead one: movement, solidity, attack start, contact, dodge, jumps, acquisition, sight, terrain contact, brains, click-to-attack, HUD bars. A grep step fails if a new `F_DEAD` reader appears in `runtime/src` without a row.
- **Rule order:** each row of §6.1 beats the rows below it, for the player and for others.
- **Combat music,** one test per row of §5.6's table: the combat track starts on `combat-started` and the map's returns on `combat-ended`; a map set to off plays nothing new; an encounter's track outranks it; after an encounter ends mid-linger the map's track plays and combat music waits for the next start; a trigger's `change-bgm` holds until the next transition; the layer survives save and load.
- **EXP once:** knock an enemy down, let it recover, knock it down again, then `kill` it: EXP is awarded exactly once. An enemy downed by an ally or a trap gives none.
- **Scripted looting:** the §6.7 recipe moves the named items and currency from an incapacitated NPC to the player, works only while it is incapacitated, and leaves its loadout unchanged.
- **Autosave waits:** a level-up autosave requested in combat is written at `combat-ended`, once; a manual save and a quicksave in combat are written at once.
- **`revive`:** stands an incapacitated entity without `onRecover`; does nothing to standing or dead ones.
- **`kill`:** ignores every rule.
- **`skipTime`:** across a recovery, the entity stands at the end of the skip, with its event.
- **Encounters, one test per row:**
  - each refusal of `start-encounter`;
  - outcome order (lost before won before fled);
  - participants who join by spawning, and walkers who do not;
  - won requires all participants down at once;
  - `participants: null` never wins on its own;
  - `end-encounter`;
  - a repeatable encounter starts again; a won one does not;
  - leaving the map: `fled`, no `onFled`, the event raised.
- **Music:** `change-bgm` raised at start, the map's track at end, an `onWon` `change-bgm` wins, the preload set includes encounter tracks, the track is raised again on load.
- **Boss bar:** follows the first standing match, moves on when it falls, hides when none is left; its entity has no overhead bar.
- **Save:** every new block round-trips; a deleted rule after a content change recovers without `onRecover`, with a diagnostic; a save without the blocks loads clean.
- **Validation and lint:** one test per rule in §10.

### 16.3 Isolation

`combat-state.ts` and `encounters.ts` live in `runtime` and import no `render`, `player`, `editor` or `audio` code. Covered by the package boundary test.

### 16.4 Leak and budget gates

- F's map gate (100 load and unload cycles) runs with an encounter active at each unload.
- The tick bench gets the encounter variant (§12).
- The zero-allocation gate covers the tracker and the encounter check.

### 16.5 Reader manifest

| Field | Reader | Test id |
| --- | --- | --- |
| `ProjectSettings.combat.lingerMs` | `runtime/combat-state` | `13A.combat.linger` |
| `ProjectSettings.combat.music`, `MapDef.combatMusic` | `runtime/music`, `audio/preload` | `13A.music.combat` |
| `ComponentData.incapacitate.*` | `runtime/health` | `13A.health.incapacitate`, `13A.health.recover` |
| `AnimationSetDef.stateClips.incapacitated` | `runtime/animator` | `13A.animator.incapacitated` |
| `RegionDef.incapacitatePlayer` | `runtime/health` | `13A.health.knockout-zone` |
| `MapDef.encounters`, `EncounterDef.id name regionId participants repeatable` | `runtime/encounters` | `13B.encounter.lifecycle` |
| `EncounterDef.seal` | `runtime/world` | `13B.encounter.seal` |
| `EncounterDef.bgm` | `runtime/encounters`, `audio/preload` | `13B.encounter.music` |
| `EncounterDef.bossBar` | `runtime/view`, `player/hud` | `13B.encounter.boss-bar` |
| `EncounterDef.incapacitateParticipants`, `incapacitatePlayer` | `runtime/health` | `13B.health.encounter-rules` |
| `EncounterDef.onStart onWon onLost onFled` | `runtime/encounters` | `13B.encounter.actions` |

### 16.6 Non-regression

Every earlier test passes unchanged, except Emberfall's victory test, which now reaches victory through `warden-fight`'s `onWon` (§14.1). That change is logged in `DECISIONS_LOG.md` when 13B is built.

---

## 17. Decisions locked

- Phase 13 is built right after Phase 12, before Phase 14.
- Combat is action, in place. No arena maps, transitions or reconciliation; no turn-based fields reserved. Turn-based combat and arena staging are later, not now: LoreEngine focuses on action RPG.
- The player is in combat while any entity's acquisition target is the player, and for `lingerMs` (default 4,000) after the last such tick or the last hit traded with a hostile.
- The combat state is the player's alone. It has its own tick slot right after health and deaths.
- Non-lethal defeat is a per-character `incapacitate` component. Encounters and regions can override it, and the narrowest scope wins.
- Incapacitation sets `F_DEAD | F_INCAPACITATED`. Every `F_DEAD` reader treats it as a corpse except the six in §6.3.
- Incapacitated entities are alive for `alive` and `count-alive`. They take no damage and no healing, can be interacted with, and are never attacked.
- Recovery restores `healthFraction` of max, resets the brain to its initial state, runs `onRecover`, and raises `entity-recovered`. `revive` does the same without `onRecover`. `kill` bypasses every rule.
- Game over is the default. A knockout comes only from an encounter's or a region's `incapacitatePlayer`, which must have a recovery time.
- EXP is awarded once per entity, on the first of incapacitation or death by the player. Loot rolls on death only.
- Unconscious NPCs are looted only by script, with Phase 8's item and currency actions, non-equipped items only. No new action, no loot screen.
- Manual saves and quicksaves are allowed in combat; an autosave waits for `combat-ended`.
- No combat indicator. While in combat the combat track plays, from project settings with a per-map override; null at either level is off. One `Music` owner switches between the map, combat and encounter layers, and an encounter's track outranks combat music.
- Encounters start only through `start-encounter`. One is active at a time. Outcomes are lost, then won, then fled.
- Participants are fixed at the start, plus matching spawns inside the region; never the player.
- An encounter cannot outlive its map. Leaving the map ends it as fled, without running `onFled`.
- The seal closes every movement mode on the region's boundary edges through `World`, the only writer of `link`, and restores them exactly. It does not block sight, projectiles, teleports or scripted jumps.
- Encounter music restores the map's track at the end, before the outcome actions run.
- The boss bar follows the first standing participant its match finds.

## 18. Amendments this requires elsewhere

**Applied in this change** (design documents only; none of this code exists yet):

| Document | Section | Was | Now |
| --- | --- | --- | --- |
| Phase 6 | R.9 | "The ATB itself belongs to the turn-based combat mode, which Phase 16 schedules" | It belongs to the turn-based combat phase, which the LoreEngine roadmap must place. Phase 13 v1 is action only. |
| Phase 14 | R.6 | "The interim 'in combat' rule reads F's acquisition targets" | "In combat" is Phase 13's `in-combat`. |
| Phase 14 | §7.3b | The interim definition: "turn-based selected and at least one hostile has acquired the player" | "In combat" is Phase 13's `in-combat` (§5). The turn-based row waits for the turn-based phase. |
| Phase 14 | §13 G1 | "Interim call accepted, flagged for Phase 16", with the distant-archer edge | Resolved by Phase 13 v1. The interim rule is deleted, not maintained. |
| Phase 15 | §R.5, §2 bullet, §9 bullet | Non-lethal defeat "owned by Phase 16"; subdue "expressible only as a `maintain` objective" | Phase 13 v1 adds `entity-incapacitated`, `incapacitated`, `revive` and `kill`. A subdue objective completes on `entity-incapacitated` and fails on `entity-died`. |
| Phase 9 | R.4 (v2) | "On `entity-died`, EXP is awarded only when `lastHitBy` is the player" | Once per entity, on the first of `entity-incapacitated` or `entity-died` by the player; loot still on death only (D209). |
| Phase 11 | §7.1 (v2) | Autosave "written on map transition and on level-up" | An autosave requested in combat waits for `combat-ended`; manual saves and quicksaves are allowed in combat (D209). |
| Phase 16 | R.2 | `skipTime` advances "active effects, cooldowns, timers, respawn, restock" | Also incapacitation recovery (Phase 13 §6.4). |
| Phase 16 | §7.1 | "Uses Phase 13 §13's interim combat definition until Phase 16 replaces it" | Reads Phase 13's `in-combat`. Notes that the interim rule never applied in action mode. |
| Phase 17 | §1 table, §6.2, §7, §15 | Interim rule "extended to action mode"; "`in-combat` stays unowned until Phase 16"; "Phase 16 replaces the travel combat block" | Reads Phase 13's `in-combat`. The amendment row is marked done. |
| `V0.2_PLAN.md` | "In parallel" | "the first question for that doc is which of its four cells E wants" | Answered on 3 Dec: action, in place. Design v1 written. |
| `DECISIONS_LOG.md` | New entries D208 (v1) and D209 (v2) | — | E's answers of 3 and 6 Dec. |
| `PROGRESS.md` | Status table | — | A row for this design, updated for v2. |

**Outstanding**, to apply when the code lands or when E answers:

| Document | Amendment | When |
| --- | --- | --- |
| F §5.4 | Add the `combat` slot after step 8; the tick lists Phase 6's and Phase 13's added slots. | With 13A. F describes shipped code; editing it earlier would make it wrong about v0.2. |
| F §4.5, §5.10 | The schema and save additions in §4 and §9; the comment "later phases add blocks" gains Phase 13. | With 13A and 13B |
| F §7.10 | "At zero" gains: unless an incapacitate rule applies (Phase 13). Note the corpse rule. | With 13A |
| F §6.10 | The map preload set includes its combat track (13A) and its encounters' tracks (13B). | With 13A and 13B |
| F §9.2 | Caps: 64 encounters per map, 256 participants, 4,096 sealed edges. | With 13B |
| `entities.ts` comment on `F_DEAD` | "health reached zero" becomes "out of play: dead or incapacitated". | With 13A |
| Phase 8 R.1 | **Check:** if equipping leaves an item in the inventory, `take-item` must skip the equipped copy, so unconscious looting stays "non-equipped only" (§6.7). | At Phase 8's build |
| Phase 8 R.1 and Phase 9 R.6 | **Unowned, flagged:** Phase 8 says NPCs "carry loot" in `inventory` and `wallet`; Phase 9 drops only the rolled `loot` table on death. Whether an NPC's carried inventory also drops on death is decided nowhere. Phase 9's to answer. | Phase 9's build |
| Phase 10 | Projectile hits must reach `Combat.hit()`, or call the tracker's `noteHit`, so ranged fights count (L6). | With 13A (Phase 10 is built first) |
| Turn-based parts of other phases | Phase 6 §5.3 (ATB), Phase 8 and 9 `autoCollect` rationale, Phase 10 (`msPerTurn`, `actionPointCost`, `*Turns`, analytic projectiles), Phase 12 `turnNumber`, Phase 14 §6.2b and §7.3b turn costs, Phase 16 R.3 `turnBasedCombat`. With turn-based combat later, not now (D209), building them would add fields nothing reads. **Removed from those documents by the G3 cleanup (D230)**; each keeps its earlier text in a `_v0` copy, and they return with the turn-based phase. | Done, 7 Dec 2026 |
| Phase 19 | Hostiles acquiring whoever strikes them (unowned in F). Temporary hostility for brawls. | Phase 19's design |
| Phase 22 | Downed companions use `incapacitate`. A party's combat state extends §5. | Phase 22's design |
| `ART_CONTRACT.md` | Optional `incapacitated` clip (falls back to the death clip held). A get-up clip only when asked. | With 13A; not now, to keep Lexie's current brief stable |
| LoreEngine `ROADMAP.md` (owed) | Phase 13 retitled "Combat Encounters & Non-Lethal Defeat"; Effort High; two chunks; depends on F only; placed after Phase 12, before Phase 14 (D209). Turn-based combat and arena staging listed as later, unplaced. | When the roadmap is written |
| `ROADMAP_v0.md` | Nothing. It is frozen. | — |

## 19. Questions

All of v1's questions are answered (D209, §0.1).

| # | Question | Answer |
| --- | --- | --- |
| Q1 | Move Phase 13 ahead of Phase 14? | **Yes,** right after Phase 12. |
| Q2 | EXP and loot on incapacitation? | **EXP once; loot on the dead body; unconscious looting by script, non-equipped items only, cheapest build** (§6.7). |
| Q3 | Saving during combat? | **Manual saves yes; autosave waits for the fight to end.** |
| Q4 | Turn-based combat and arena staging? | **Later, not now.** LoreEngine focuses on action RPG. |
| Q5 | A combat indicator? | **No icon. Combat music while in combat, with a toggle** (§5.6). |

One new question, from Q5:

| # | Question | My lean |
| --- | --- | --- |
| Q6 | Should players also get an option to mute combat music, beside the volume sliders in Phase 11's Options? | **Not now.** The author's toggle covers the design choice. A player option is one more row in Options, so add it when a playtester asks. |
