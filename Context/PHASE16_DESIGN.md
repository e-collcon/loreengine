# Phase 16 — Combat Encounters & Non-Lethal Defeat · Technical Design (v1)

**Status:** v1 — design (no code yet). Written on 3 Dec 2026 against *LoreEngine Foundation — Phases 1–5* (cited as **F**) and the runtime code on `main`. Uses Roadmap v0 numbering, like every LoreEngine phase document; `ROADMAP_v0.md` calls this phase "Combat Staging".

**Depends on:** F only.
- §5.4 tick order, §5.5 events, §5.6 the one evaluator and executor, §5.10 the save boundary.
- §6.9 the HUD, §6.10 the mixer and `change-bgm`.
- §7.4–§7.5 blocked edges in movement and pathing, §7.7 acquisition, §7.10 death and its restrictions, §7.11 brains.
- §8.6 generated forms and the trigger editor, §8.8 playtest overlays.

Nothing from Phases 6–15 is required. Roadmap v0 listed Phases 6–10 and 11 because arena staging had to reconcile damage, loot and EXP after a fight on another map. That work left this phase (§2).

**Blocks:**
- Phase 13 §7.3b and §13 G1: "in combat". The interim rule is deleted.
- Phase 13.5: "subdue without killing" objectives.
- Phase 14 §7.1: rest is refused in combat.
- Phase 15 §6.2: travel is refused in combat.
- Phase 20.5: downed companions reuse incapacitation.

**Stage:** Stage 1 · **Effort:** High. Roadmap v0 had Extra High; arena staging and turn-based staging left the phase. · **Chunks:** two. 16A Combat state and incapacitation; 16B Authored encounters.

### Revision history

| | Change | Why |
| --- | --- | --- |
| v1 | First design. Action combat in place only; incapacitation set per character; game over by default, with authored knockouts; every fight tracked, plus authored encounters. | E's four answers, 3 Dec 2026 (§0.1). |

---

## 0. Decisions and findings this design is built on

### 0.1 E's decisions (3 Dec 2026)

| Question | E's decision | What it means here |
| --- | --- | --- |
| Combat staging | **Action, in place.** The Diablo cell of Roadmap v0's grid. | No arena maps, no transitions, no result reconciliation. Turn-based and arena staging stay possible in the engine but are not built or reserved here (§2). |
| Non-lethal defeat | **Set per character.** | An `incapacitate` component, on an archetype or a single placement, turns zero health into an incapacitated state with its own events (§6). |
| When the player goes down | **Game over by default, with authorable knockouts.** | F's default trigger "player died → end-session defeat" stays. An encounter or a region can incapacitate the player instead, and wake them somewhere (§6.6). |
| Encounters | **Tracked and authored.** | Every fight is tracked automatically (§5). Authors can also name an encounter: an arena region, participants, gates that lock, music, a boss health bar, and actions on victory, defeat and retreat (§7). |

### 0.2 Is this the right phase? Yes, and it should move earlier

In Roadmap v0 numbering, Phase 16 owns combat staging, non-lethal defeat, and "the combat state machine": a real encounter that ends when every enemy that had acquired the player has left its combat state. With staging answered as "in place", what remains is exactly those last two. So this is the right phase.

The question that matters more is where it sits. Three earlier phases already depend on "in combat" and were written against an interim rule:
- Phase 13 §7.3b: destructibles cost a turn in turn-based combat.
- Phase 14 §7.1: rest is hard-blocked in combat.
- Phase 15 §6.2: travel is hard-blocked in combat.

That is a sequencing inversion: the consumers ship before the owner. Chunk 16A needs nothing but F. **Recommendation (Q1): build Phase 16 right after Phase 12, before its first consumer, so the interim rule is never built.**

A second defect surfaced on the way. The interim rule as written (Phase 13 §13 G1) applies only "when the turn-based model is selected". Phase 14 §7.1 cites it, so in an action game rest would never be blocked. Phase 15 noticed this and extended the rule to action mode; Phase 14 did not. With this phase, both read `in-combat`, and the inconsistency goes away (§18).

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
| 15 | Emberfall's boss arena is the region `arena` (the inside of a rock frame), with one gate cell at (34, 22) in the frame. Trigger `enter-arena` counts visits and shows "The Ember Warden stirs."; trigger `warden-dies` ends the session in victory; the hero's `onDeath` ends it in defeat. | `fixtures/src/emberfall.ts` 53–54, 524–579, 444 | 16B re-authors the arena as the first authored encounter (§14). |

---

## 1. Goal

At the end of this phase, the runtime knows when the player is in combat: a real start and end, raised as events and readable as a condition, with no authoring. A character can be set to be incapacitated instead of killed at zero health. It then recovers on a timer, is revived, or is finished by script, so *"subdue Alva without killing her"* is authorable and playable. An author can wrap a fight in a named encounter: an arena region whose exits close, its own music, a boss health bar, and actions on victory, defeat and retreat. Losing is still game over by default; an encounter or a region can turn the player's defeat into a knockout that wakes them somewhere.

## 2. Non-goals

| Deferred | Owner |
| --- | --- |
| Turn-based combat: the stepped clock during fights, rounds, the ATB bar, a flee command, turn costs | A turn-based combat phase that the LoreEngine `ROADMAP.md` must place (Q4). F keeps the stepped clock, and Phase 6 keeps `attackSpeed` as the ATB driver. |
| Arena staging: separate arena maps, the transition in and out, reconciling results, picking an arena by terrain | The same phase. |
| `combatModel` and `staging` per-map fields | Not reserved. A field nothing reads is the "authorable but inert" defect; the turn-based phase adds them together with their readers. |
| Hostiles acquiring whoever strikes them | Phase 18, beside neutrals turning hostile when struck (F §7.2). **Flagged:** unowned for hostiles today. §5.2 gets the combat state right without it. |
| A temporary truce or brawl: NPCs friendly before and after a fight | Phase 18 (relations). Until then a brawl spawns hostile brawler archetypes (§14.2). |
| Companions in combat, and the party's combat state | Phase 20.5. Downed companions reuse `incapacitate`. The combat state here is the player's alone. |
| A get-up clip; a separate sound cue for going down | When the art contract asks for them. The entity stands straight into idle, and going down plays `feedback.onDeath`. |
| Looting or pickpocketing an incapacitated character | Phases 8 and 9 (Q2 covers loot). |
| Seals that block sight or projectiles | Not planned. A seal is a movement barrier (§7.4). F's sight and projectile casts test cells, not edges. |
| Save and autosave rules during combat | Phase 11 (Q3). |
| EXP for incapacitating an enemy | Phase 9 (Q2). |

## 3. The central design decision: derive, don't duplicate

Everything in this phase is a new rule over state F already owns. Nothing here keeps a second copy of something another system writes.

| Need | Derived from | The one new rule |
| --- | --- | --- |
| In combat | Acquisition targets (F §7.7) and landed hits (`Combat.hit`) | The player is in combat while a hostile targets them, and for `lingerMs` after the last target or traded hit (§5) |
| Incapacitated | Death's restrictions (F §7.10, `F_DEAD`) | Zero health sets `F_DEAD` and `F_INCAPACITATED`, with no `entity-died` and no despawn (§6) |
| Gates that lock | Blocked edges (`World.link`), read by movement and pathing | While an encounter is active, `World` closes its region's boundary edges (§7.4) |
| Fight music | `change-bgm` (F §5.6, §6.10) | Start plays the encounter's track; the end brings back the map's (§7.5) |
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
- **The combat state lingers instead of changing enemy behavior.** "Hostiles acquire whoever hits them" would also close the sniping gap (§0.3 #6), but it changes how every enemy in every game behaves, and that is F §7.7's and Phase 18's call. A linger gets the combat state right and leaves behavior alone.

---

## 4. Data model

### 4.1 Authored (project)

All additions are minor, additive schema revisions (L3), behind the E-gated hot file (L4).

```ts
interface ProjectSettings {
  // ...F §4.5
  combat: {                          // NEW (16A)
    lingerMs: number;                // default 4000. How long the player stays in combat after the
                                     // last hostile target or traded hit (§5.2)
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
  incapacitate?: IncapacitateRule;   // NEW (16A). On an archetype, or on one placement through overrides
}

interface AnimationSetDef {
  // ...F §4.5
  stateClips: { idle: string; move: string; dodge: string; hurt: string; death: string;
                incapacitated?: string };   // NEW (16A). Missing: the death clip, held on its last frame
}

interface RegionDef {
  // ...F §4.5, Phase 15 `interior`
  incapacitatePlayer?: IncapacitateRule;    // NEW (16A). A knockout zone: the player is incapacitated
                                            // here instead of killed. recoverAfterMs is required (§10)
}

interface MapDef {
  // ...F §4.5
  encounters?: EncounterDef[];       // NEW (16B). At most 64 per map
}

interface EncounterDef {             // NEW (16B), §7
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

See §9. Three additions: the combat state (16A), the incapacitation state on saved entities (16A), and the encounter block (16B).

### 4.3 Runtime state and its owners

| State | Owner (only writer) | Readers |
| --- | --- | --- |
| `lastEngagedTick`, `inCombat` | `CombatTracker` (16A), session scope | `in-combat`, the view, Phases 14 and 15 refusals |
| `F_INCAPACITATED`, ticks left, rule reference, per entity | `Health` (16A) | Every `F_DEAD` reader (as a corpse), the six readers in §6.3 |
| Active encounter, participants, won list | `Encounters` (16B), map scope for the active encounter and session scope for the won list | `encounter-active`, `encounter-won`, the view |
| `World.link` | `World`, as before. The seal asks `World` to close and reopen edges (§7.4) | Movement, pathing |

---

## 5. Combat state (16A)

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
- **Targets** are E's definition from Phase 13 G1: combat lasts while any enemy that acquired the player still has them as its target. Acquisition only targets hostiles (F §7.7), so the target test needs no relation check.
- **Traded hits** close the gap in §0.3 #6. Sniping an enemy from beyond its acquisition range still counts as fighting, so rest and travel stay blocked.
- **The linger** gives the end a little hysteresis. Without it, a target lost and reacquired across a 6-tick acquisition scan would flicker combat off and on. 4 s is long enough to bridge a scan gap or a pause while kiting, and short enough that rest becomes available soon after the last enemy falls.

### 5.3 Where it runs

A new tick slot, `combat`, right after step 8 (health and deaths). The tick now reads: … 8 health · **8b combat and encounters** · 9 terrain contact · …

- Targets are set at step 3, hits land at step 6, deaths and incapacitations happen at step 8. All of them are settled by 8b.
- The encounter check (16B) runs in the same slot, right after the tracker, so an encounter's outcome sees this tick's deaths.
- Timers (11) and dispatch (12) come after, so triggers react in the same tick.

Phase 6 adds a slot after step 7 for regeneration; the two do not interact. With both phases built the tick has 14 slots. Changing the order is a design change (F §5.4), and this document is that change (§18).

### 5.4 Events and readers

- **`combat-started`** when `inCombat` turns true; **`combat-ended`** when it turns false. The subject is the player. At most one of each per tick.
- **Leaving the map ends combat at once.** `combat-ended` is raised just before `map-unloaded`, so whatever hears that event hears this one first. On the new map the player starts out of combat.
- **Loading a save** restores `lastEngagedTick` and `inCombat` and raises nothing, because nothing changed.

Readers: the `in-combat` condition; Phase 14's rest refusal; Phase 15's travel refusal; Phase 13 §7.3b's turn cost, once turn-based combat exists; and `view.inCombat()` for the HUD and the playtest readout. Encounters do **not** read it; they track their own participants (§7.3).

### 5.5 Edge cases

| Case | Result |
| --- | --- |
| A distant archer that still sees the player | In combat; it is shooting at you. Phase 13's "known edge" was about turn costs under the interim rule, and this definition makes the archer case correct rather than an exception. |
| The archer loses sight | Combat ends `forgetMs` + `lingerMs` later. |
| An enemy leashes home | `return-home` clears its target (F §7.11); combat ends `lingerMs` later. |
| Hitting a hostile training dummy with no `acquisition` | In combat for `lingerMs` after each hit. Harmless, and consistent. |
| Hitting a neutral | Not combat. Phase 18 makes it hostile first. |
| Friendly fire on an ally | Not combat. Only hits against an entity hostile to the player count. |
| A player with no faction | Neutral to everyone (F §7.7), so never acquired and never in combat. |
| The player is incapacitated | Hostiles drop the target (`F_DEAD`); combat ends `lingerMs` later unless a hit lands. |

---

## 6. Incapacitation (16A)

### 6.1 Which rule applies

`Health.step()` calls `resolveZeroHealth(i)` where it calls `die(i)` today. The first rule that applies wins:

**The player:**
1. The active encounter's `incapacitatePlayer` (16B).
2. `incapacitatePlayer` on the first region, in authored order, that contains the player's cell.
3. The player's own `incapacitate` component.
4. Otherwise, die.

**Everyone else:**
1. The active encounter's `incapacitateParticipants`, if the entity is a participant (16B).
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

What does **not** happen: no `entity-died`, no `onDeath.actions`, no `despawnAt`, no `removed` entry. Phase 9's EXP and loot, which listen for `entity-died`, do nothing (Q2).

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

**Later phases:** a reader of `F_DEAD` in Phases 6–15 follows the same rule unless its own document says otherwise. Phase 6 regeneration, for example, skips incapacitated entities because it skips dead ones.

### 6.4 Recovery

When the ticks left reach 0 in the health step:

1. Clear `F_DEAD | F_INCAPACITATED`. Health = max(1, round(max × `healthFraction`)); `hpSeen` = health, so no threshold event fires.
2. The brain re-enters its `initial` state and runs its `onEnter`. The state it fell in (attack, chase) assumed a target that is gone.
3. Run the rule's `onRecover`, with the entity as subject.
4. Raise `entity-recovered` and the presentation event `recovered`. The animator returns to idle.

Time and maps:
- Phase 14's `skipTime` advances the ticks left like any other "ticks remaining" (Phase 14 R.2). A recovery reached inside a skip happens at the end of the skip, with its event.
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

---

## 7. Authored encounters (16B)

### 7.1 What an encounter is

A named fight on one map: an arena region, the participants who must be beaten, and what changes while it runs. The type is in §4.1. Each feature is optional except the region.

### 7.2 Lifecycle

**Starting.** Only `start-encounter { encounterId }` starts an encounter. It is refused, with a diagnostic, when the encounter is not on the current map, another encounter is active, it is won and not `repeatable`, or there is no player. On start, in order:

1. Take the participants (§7.3).
2. Apply the seal, if `seal` (§7.4).
3. Raise `change-bgm` to the encounter's track, if `bgm` (§7.5).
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
2. If the encounter set music, raise `change-bgm` back to the map's `bgm` (or silence), with the same `fadeMs`.
3. Hide the boss bar.
4. If won, add the encounter to the won list.
5. Raise `encounter-ended { encounterId, outcome }`.
6. Run `onWon`, `onLost` or `onFled`, with the player as subject.

The outcome actions run after the music returns, so a `change-bgm` in `onWon` (a victory sting) wins. An outcome action may start another encounter, since the first one is already over: that is how waves chain.

**`end-encounter { outcome }`** ends the active encounter now, with the given outcome, through the same steps. It serves fights won by surviving a timer or by talking. With no active encounter it does nothing.

**Leaving the map.** An encounter cannot outlive its map. When the map unloads with an encounter active, it ends as `fled`:
- the seal goes with the map;
- the music is not changed, because the next map sets its own;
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

**`World` is the only writer of `link`.** No other code writes it today (§0.3 #8), and no designed phase plans to: Phase 13 R.5 makes a destroyed tree stop blocking by turning its collider non-solid, not by changing passability. If a later phase ever recomputes a cell's links, it must go through `World` and update the held value while the edge is sealed, instead of reopening it.

Because movement and pathing already read `link`:
- No entity walks, swims, flies, is knocked back or is click-ordered across a sealed edge.
- A path that runs through one fails, and brains retry under F's existing caps (F §9.2).
- Entities outside cannot get in.
- An entity that overlaps a sealed edge when it closes is pushed to its center's side the next time it moves: F's collision pushes away from the nearest point on a blocked edge (`movement.ts` `collide()`).

Authored moves are not stopped: `teleport`, and `scripted-jump` (§0.3 #9). Sight and projectiles pass through (§2).

**Presentation:** the renderer draws a barrier along sealed edges that face walkable ground, read from `view.sealedEdges()`. Edges terrain already blocks need no barrier. In Emberfall that is one gate cell. The barrier has one look in v1.

**Cap:** 4,096 directed edges per sealing encounter (§10). The held-aside buffer is allocated when the map opens, sized to that map's largest sealing encounter, and released with the map scope.

### 7.5 Music

- **Start:** `change-bgm` to `bgm.assetId` with `bgm.fadeMs`, through the same presentation event the action raises (L6).
- **End:** back to the map's `bgm`, or silence when the map has none.
- **The runtime does not track "the current track".** The end always restores the map's. A `change-bgm` from a trigger during the fight is overwritten at the end, and an outcome action can override that.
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
| Events | `combat-started`, `combat-ended` | 16A |
| | `entity-incapacitated { who: EntityMatch }`, `entity-recovered { who: EntityMatch }` | 16A |
| | `encounter-started { encounterId }`, `encounter-ended { encounterId; outcome?: EncounterOutcome }`. With no outcome the pattern matches any. | 16B |
| Conditions | `in-combat` (the player; no parameters) | 16A |
| | `incapacitated { who: EntityMatch }`: true when any matched entity is incapacitated | 16A |
| | `encounter-active { encounterId? }`: with no id, any encounter | 16B |
| | `encounter-won { encounterId }`: won at least once in this playthrough | 16B |
| Actions | `revive { target: EntityMatch; healthFraction: number }`, `kill { target: EntityMatch }` | 16A |
| | `start-encounter { encounterId }`, `end-encounter { outcome: EncounterOutcome }` | 16B |

`count-alive` counts incapacitated entities, because they are alive. "Every bandit beaten" is an encounter's `won`, or `count-alive` combined with `incapacitated`.

Recipes that need no new vocabulary:
- **Subdue objective** (Phase 13.5): `completeOn` a trigger on `entity-incapacitated { who: placement alva }`; `failOn` a trigger on `entity-died` for the same placement.
- **Ambush when spotted:** trigger `combat-started`, given `in-region { who: player, regionId: camp }`, then `start-encounter camp-fight`.

---

## 9. Save changes

```ts
interface SaveState {
  // ...F §5.10 and later phases
  combat: { lastEngagedTick: number; inCombat: boolean };        // NEW (16A); −1 when never engaged
  encounters: {                                                  // NEW (16B)
    won: Id<'encounter'>[];                                      // bounded by the authored encounters
    active: { id: Id<'encounter'>; startedTick: number;
              participants: EntityId[]; joinedAny: boolean } | null;
  };
}

// The health part of a saved entity's ComponentPatch (F §5.10), in full state and in lasting state alike:
interface HealthPatch {
  // ...current, dead, seen, lastHitBy, despawnAt, hurtUntil
  incapacitated?: {                  // NEW (16A); dead is false when this is present
    ticksLeft: number;               // −1: until revive or kill
    healthFraction: number;
    rule: string;                    // 'self' | 'encounter:<encounterId>' | 'region:<mapId>/<regionId>'
  };
}
```

- **Participants keep their ids** across a save, because current-map entities are restored with their saved ids (`sim.ts` `capture()` and `spawnSerialized()`).
- **Incapacitated entities on other maps** are always written into lasting state, never into `removed`, with their timers frozen.
- **On load,** the seal and the music of an active encounter are applied again.
- **A rule that no longer resolves** after a content change (its encounter or region was deleted) still recovers at the saved time with the saved fraction, skips `onRecover`, and reports a diagnostic. This is F §5.10's content-changed rule.
- **A save without these blocks** loads as not in combat, with no encounter and nobody incapacitated. No version bump.

---

## 10. Validation and lint

**Validator errors** (the project cannot be saved):
- `healthFraction` outside (0, 1].
- `incapacitatePlayer` on an encounter or a region without `recoverAfterMs`.
- An encounter id that is not unique across the project.
- `regionId` not on the encounter's map.
- More than 64 encounters on one map.
- A sealing encounter whose boundary has more than 4,096 directed edges.
- `bgm.assetId` that is not an audio asset.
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
| Combat state, its events, `in-combat` | HUD and editor read `view.inCombat()`; no combat indicator by default (Q5) |
| Zero-health resolution, incapacitation, recovery, `revive`, `kill` | Animator clip choice is runtime; `render` draws the frame. HUD dims while the player is down. |
| Encounter lifecycle, participants, outcomes, won list | Playtest readout shows the active encounter |
| The seal (`World.link`) | `render` draws the barrier from `view.sealedEdges()` |
| Music changes as presentation events | `audio` mixer crossfades and preloads |
| Boss bar target and label (`view.encounter()`) | `player` HUD draws the bar |

---

## 12. Resource budgets

| System | Per tick | Memory | Allocation |
| --- | --- | --- | --- |
| Combat tracker | One pass over the entity target array: ≤ 0.02 ms at 300 entities | A few scalars | None |
| Incapacitation | Inside the existing health pass; no extra pass | Per entity: ticks left (Int32) and rule index (Uint16), 48 KB at 8,192 entities | None |
| Encounter check | O(participants) plus one region lookup, ≤ 0.01 ms at 256 participants | Participant buffer, Int32 × 256, per map | None per tick. Start and end allocate nothing; buffers are made when the map opens. |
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
- **Settings:** `combat.lingerMs` in the project settings form.

### 13.2 Playtest

The readout gains `combat: yes/no` and the active encounter's name. The existing per-enemy target overlay (F §8.8) shows who is keeping combat alive.

### 13.3 Player HUD

- **Boss bar:** top center, label above, health fraction. HUD skin per D203.
- **Player incapacitated:** the screen dims over about 0.6 s with the label "Knocked out", and brightens when the player stands.
- **No combat indicator** by default (Q5).

---

## 14. Emberfall

### 14.1 The arena, re-authored

- **New encounter `warden-fight`:**
  - region `arena`; participants: placement `warden`; `seal: true`, which closes the one gate cell at (34, 22);
  - boss bar on the warden with label "Ember Warden";
  - `onWon: end-session victory`.
- **No music in the fixture,** since Emberfall has one track; the music path is tested with a test-local asset reference.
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
| **16A Combat state and incapacitation** | The `combat` tick slot and `CombatTracker`; `noteHit` in `Combat.hit`; `F_INCAPACITATED`, `resolveZeroHealth`, recovery, the six opt-outs; `revive`, `kill`; the 16A vocabulary; `ProjectSettings.combat`, `ComponentData.incapacitate`, `stateClips.incapacitated`, `RegionDef.incapacitatePlayer`; the save additions; the HUD dim; the playtest readout; reader-manifest rows; tests. | Useful on its own. Rest and travel refusals, and subdue quests, need only this. |
| **16B Authored encounters** | `MapDef.encounters`; the `Encounters` system in the combat slot; the seal in `World`; music and preload; boss bar in the view and HUD; the 16B vocabulary; the encounter rules in `resolveZeroHealth`; the save block; the editor's Encounters list, template trigger and overlay; lint; Emberfall re-authored; tests. | Builds on 16A's slot and incapacitation. Nothing earlier depends on it. |

Each chunk passes F §9.6's gates: types, builds, boundaries, its own tests, every earlier test, replay determinism, leak gates and benches.

---

## 16. Testing

### 16.1 ★ Signature tests

1. **★ Combat starts and ends** (16A). An enemy acquires the player: `combat-started` exactly once. It leashes home: `combat-ended` exactly `lingerMs` later. An archer that keeps sight keeps combat; one that loses sight ends it after `forgetMs` + `lingerMs`. Sniping a hostile from beyond its acquisition range is in combat for `lingerMs` after each hit. Leaving the map ends combat at once, with `combat-ended` raised before `map-unloaded`.
2. **★ Subdue Alva** (16A). At zero health an entity with `incapacitate`:
   - raises `entity-incapacitated`, with no `entity-died` and no despawn;
   - keeps `alive` true and is counted by `count-alive`;
   - can be talked to and cannot be attacked.

   Then save, load, leave the map and come back: still incapacitated with the same ticks left. It recovers on time at `healthFraction`, in its brain's initial state, raising `entity-recovered`. `kill` on it raises `entity-died` exactly once.
3. **★ Knockout or game over** (16A and 16B). The same fight twice:
   - Without `incapacitatePlayer`: `entity-died`, then the starter trigger ends the session in defeat.
   - With it: the encounter is lost, `onLost` runs, and the player wakes `recoverAfterMs` later where `onRecover` teleported them. The session continues.
4. **★ The seal holds** (16B). 10,000 seeded random moves, dodges, heavy knockbacks, click orders to points outside, and a flying entity: no entity crosses a sealed edge while the encounter is active. After it ends, `World.link` is byte-identical to its state before the start. The same holds across 100 start and end cycles.

### 16.2 Behavior tests

- **Corpse parity:** a table-driven test over every `F_DEAD` reader not in §6.3. In each, an incapacitated entity behaves exactly like a dead one: movement, solidity, attack start, contact, dodge, jumps, acquisition, sight, terrain contact, brains, click-to-attack, HUD bars. A grep step fails if a new `F_DEAD` reader appears in `runtime/src` without a row.
- **Rule order:** each row of §6.1 beats the rows below it, for the player and for others.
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
| `ProjectSettings.combat.lingerMs` | `runtime/combat-state` | `16A.combat.linger` |
| `ComponentData.incapacitate.*` | `runtime/health` | `16A.health.incapacitate`, `16A.health.recover` |
| `AnimationSetDef.stateClips.incapacitated` | `runtime/animator` | `16A.animator.incapacitated` |
| `RegionDef.incapacitatePlayer` | `runtime/health` | `16A.health.knockout-zone` |
| `MapDef.encounters`, `EncounterDef.id name regionId participants repeatable` | `runtime/encounters` | `16B.encounter.lifecycle` |
| `EncounterDef.seal` | `runtime/world` | `16B.encounter.seal` |
| `EncounterDef.bgm` | `runtime/encounters`, `audio/preload` | `16B.encounter.music` |
| `EncounterDef.bossBar` | `runtime/view`, `player/hud` | `16B.encounter.boss-bar` |
| `EncounterDef.incapacitateParticipants`, `incapacitatePlayer` | `runtime/health` | `16B.health.encounter-rules` |
| `EncounterDef.onStart onWon onLost onFled` | `runtime/encounters` | `16B.encounter.actions` |

### 16.6 Non-regression

Every earlier test passes unchanged, except Emberfall's victory test, which now reaches victory through `warden-fight`'s `onWon` (§14.1). That change is logged in `DECISIONS_LOG.md` when 16B is built.

---

## 17. Decisions locked

- Combat is action, in place. No arena maps, transitions or reconciliation; no turn-based fields reserved.
- The player is in combat while any entity's acquisition target is the player, and for `lingerMs` (default 4,000) after the last such tick or the last hit traded with a hostile.
- The combat state is the player's alone. It has its own tick slot right after health and deaths.
- Non-lethal defeat is a per-character `incapacitate` component. Encounters and regions can override it, and the narrowest scope wins.
- Incapacitation sets `F_DEAD | F_INCAPACITATED`. Every `F_DEAD` reader treats it as a corpse except the six in §6.3.
- Incapacitated entities are alive for `alive` and `count-alive`. They take no damage and no healing, can be interacted with, and are never attacked.
- Recovery restores `healthFraction` of max, resets the brain to its initial state, runs `onRecover`, and raises `entity-recovered`. `revive` does the same without `onRecover`. `kill` bypasses every rule.
- Game over is the default. A knockout comes only from an encounter's or a region's `incapacitatePlayer`, which must have a recovery time.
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
| Phase 6 | R.9 | "The ATB itself belongs to the turn-based combat mode, which Phase 16 schedules" | It belongs to the turn-based combat phase, which the LoreEngine roadmap must place. Phase 16 v1 is action only. |
| Phase 13 | R.6 | "The interim 'in combat' rule reads F's acquisition targets" | "In combat" is Phase 16's `in-combat`. |
| Phase 13 | §7.3b | The interim definition: "turn-based selected and at least one hostile has acquired the player" | "In combat" is Phase 16's `in-combat` (§5). The turn-based row waits for the turn-based phase. |
| Phase 13 | §13 G1 | "Interim call accepted, flagged for Phase 16", with the distant-archer edge | Resolved by Phase 16 v1. The interim rule is deleted, not maintained. |
| Phase 13.5 | §R.5, §2 bullet, §9 bullet | Non-lethal defeat "owned by Phase 16"; subdue "expressible only as a `maintain` objective" | Phase 16 v1 adds `entity-incapacitated`, `incapacitated`, `revive` and `kill`. A subdue objective completes on `entity-incapacitated` and fails on `entity-died`. |
| Phase 14 | R.2 | `skipTime` advances "active effects, cooldowns, timers, respawn, restock" | Also incapacitation recovery (Phase 16 §6.4). |
| Phase 14 | §7.1 | "Uses Phase 13 §13's interim combat definition until Phase 16 replaces it" | Reads Phase 16's `in-combat`. Notes that the interim rule never applied in action mode. |
| Phase 15 | §1 table, §6.2, §7, §15 | Interim rule "extended to action mode"; "`in-combat` stays unowned until Phase 16"; "Phase 16 replaces the travel combat block" | Reads Phase 16's `in-combat`. The amendment row is marked done. |
| `V0.2_PLAN.md` | "In parallel" | "the first question for that doc is which of its four cells E wants" | Answered on 3 Dec: action, in place. Design v1 written. |
| `DECISIONS_LOG.md` | New entry D208 | — | E's four answers. |
| `PROGRESS.md` | Status table | — | A row for this design. |

**Outstanding**, to apply when the code lands or when E answers:

| Document | Amendment | When |
| --- | --- | --- |
| F §5.4 | Add the `combat` slot after step 8; the tick lists Phase 6's and Phase 16's added slots. | With 16A. F describes shipped code; editing it earlier would make it wrong about v0.2. |
| F §4.5, §5.10 | The schema and save additions in §4 and §9; the comment "later phases add blocks" gains Phase 16. | With 16A and 16B |
| F §7.10 | "At zero" gains: unless an incapacitate rule applies (Phase 16). Note the corpse rule. | With 16A |
| F §6.10 | The map preload set includes its encounters' tracks. | With 16B |
| F §9.2 | Caps: 64 encounters per map, 256 participants, 4,096 sealed edges. | With 16B |
| `entities.ts` comment on `F_DEAD` | "health reached zero" becomes "out of play: dead or incapacitated". | With 16A |
| Phase 9 R.4 and R.6 | EXP and loot on incapacitation | When E answers Q2 |
| Phase 10 | Projectile hits must reach `Combat.hit()`, or call the tracker's `noteHit`, so ranged fights count (L6). | With 16A, or with Phase 10 if it is built later |
| Phase 11 | Saving and autosaving during combat | When E answers Q3 |
| Phase 18 | Hostiles acquiring whoever strikes them (unowned in F). Temporary hostility for brawls. | Phase 18's design |
| Phase 20.5 | Downed companions use `incapacitate`. A party's combat state extends §5. | Phase 20.5's design |
| `ART_CONTRACT.md` | Optional `incapacitated` clip (falls back to the death clip held). A get-up clip only when asked. | With 16A; not now, to keep Lexie's current brief stable |
| LoreEngine `ROADMAP.md` (owed) | Phase 16 retitled "Combat Encounters & Non-Lethal Defeat"; Effort High; two chunks; depends on F only; placed before Phase 13 (Q1). A new phase for turn-based combat and arena staging (Q4). | When the roadmap is written |
| `ROADMAP_v0.md` | Nothing. It is frozen. | — |

## 19. Open questions

| # | Question | My lean |
| --- | --- | --- |
| Q1 | Move Phase 16 ahead of Phase 13? | **Yes, the whole phase, right after Phase 12.** 16A has three consumers in Phases 13–15, and each was written against a stand-in that would be built and then torn out. 16B is small and self-contained, and splitting one phase across the roadmap costs more context than it saves. |
| Q2 | Does incapacitating an enemy give EXP and loot? | **EXP yes, once; loot no.** Award EXP on the first of `entity-incapacitated` or `entity-died` whose `lastHitBy` is the player, never twice. Otherwise non-lethal play is punished for being merciful. Loot stays on death, since a subdued bandit has not dropped anything; looting the unconscious is Phase 8 and 9 work if a game wants it. |
| Q3 | Saving during combat | **Manual saves allowed; autosave waits for `combat-ended`.** Everything in combat serializes (§9), so manual saves are safe. An autosave in the middle of a losing fight can trap a player with three rolling slots. Phase 11 owns the rule. |
| Q4 | Where do turn-based combat and arena staging go? | **One later phase in the LoreEngine roadmap, after Phase 20.5, unscheduled until a game needs it.** F keeps the stepped clock, so the engine does not close the door. Nothing is reserved now. |
| Q5 | A combat indicator in the HUD? | **No, by default.** Diablo shows none, and the boss bar and music already mark authored fights. `view.inCombat()` is there for a game that wants one. |
