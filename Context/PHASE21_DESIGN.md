# Phase 21 — NPC Schedules & Crowds · Technical Design (v2)

*Numbered by D231 (G1), in build order. In Roadmap v0 numbering, and in decision-log entries before D231, this was Phase 20.*

**Status:** v2 — design (no code yet). Every open question answered (D217). Written on 6 Dec 2026 against *LoreEngine Foundation — Phases 1–5* (cited as **F**) and the designs of Phases 6–20. Phase numbers follow the build order (D231).

**Depends on:**
- **F:** brains and their `home` (§7.11), pathing and its caps (§7.5, §9.2), regions, persistent entities and the map switch (§6.5), commands, the save boundary (§5.10).
- **Phase 14:** dialogue and shops' `openConditions`.
- **Phase 16:** the clock, its boundary events and time conditions, `skipTime`.
- **Phase 17:** portals and interiors.
- **Phase 13:** combat state and incapacitation.
- **Phase 19:** relations.
- **Phase 20:** emitters and the `crowd` ambience layer.

All of them are built before this phase.

**Blocks:**
- Phase 22 (companions are residents that follow).
- Phase 23, Crime & Bounty (guards on patrol routines).
- Phase 26 (carts and caravans as residents).
- Phase 27 (weather changes routines and thins crowds).
- Phase 28 (merchants at their stalls).

**Stage:** Stage 1 · **Effort:** Extra High · **Chunks:** two. 21A Schedules; 21B Crowds.

### Revision history

| | Change | Why |
| --- | --- | --- |
| v2 | Q1–Q6 accepted as leaned. Crowd agents that cannot be promoted still answer a click with a one- or two-line passing remark (§8.5). Crowd scripting, such as promoting by script or faction crowds turning hostile, is a future phase; Phase 20 keeps the seam (§2). | E's answers, 6 Dec 2026 (§0.3) |
| v1 | First design. Anchors, shared schedules with per-NPC roles, an `activity` brain behavior, catch-up placement, quest overrides, cross-map residents. Crowds as a pure function of time with no simulation cost, promotion to real NPCs, and scatter. Seams for every later phase (§2). | E, 6 Dec 2026: "a scalable framework for NPC schedules and crowds considering future phases" |

---

## 0. Findings this design is built on

### 0.1 Is this the right phase?

Yes. Roadmap v0's Phase 20 is "NPC Schedules & Crowds": 20A daily schedules, 20B crowds that are "cheap by construction" and can be promoted into real NPCs. Phase 16 called it "the behavior extension Phase 14 was the prerequisite for". As E asked, Perk Trees (now Phase 24) go in `ROADMAP.md` as the last phase of Stage 1, after Crime & Bounty (Phase 23) and before Phase 26 (§16).

### 0.2 Findings from source

| # | Verified | Where | Consequence |
| --- | --- | --- | --- |
| 1 | Brains have a `home` (`homeX`, `homeY`) set where an entity spawns. `wander` circles home, `return-home` paths there, and leashing measures from it. Behaviors: idle, wander, patrol, chase, return-home, attack, flee. | F §4.5, §7.11; `runtime/src/brains.ts` 73, 199–254 | A schedule needs no movement code: it **moves the NPC's home** to the activity's anchor and adds one behavior that goes there and performs (§5). Combat, leash and return all work relative to the current activity. |
| 2 | Pathing allows 8 requests per tick, 4,096 A* expansions, and 256 cells per path, truncated to the nearest reachable cell. | F §9.2 | Departures at a busy hour are staggered (§5.4). A long walk re-requests from where its last path ended. |
| 3 | Other maps keep only what lasts; their entities return to their placed positions on re-entry. Only the current map simulates. Persistent entities cross maps with the player. | F §5.10, §6.5 | Scheduled NPCs are placed where their schedule says *now*, not where they were authored ("catch-up", §5.5). An NPC whose life spans maps needs an identity outside any one map: a **resident** (§6). |
| 4 | Portals are two-ended placements with a `portal` component. | `PHASE17_DESIGN.md` §3 | A resident leaving for another map walks to a portal that leads there (§6.3). |
| 5 | The clock gives `game-hour-changed`, `game-day-changed`, `dawn`, `dusk`; the conditions `game-time-between`, `game-day-name-is`, `game-season-is`, `is-night`; and `skipTime` jumps time in bulk. | `PHASE16_DESIGN.md` §5, §6, R.2 | Schedule blocks use clock minutes and day names. A `skipTime` triggers catch-up. |
| 6 | Dialogue advances time by default (`TimeRules`), so the world keeps running while the player talks. | `PHASE16_DESIGN.md` R.3, §3 | An NPC in conversation must hold its place, or it walks off mid-sentence (§5.6). |
| 7 | Shops carry `openConditions`. | `PHASE14_DESIGN.md` §5.3 | A shop open only while its merchant stands at the counter is one new condition, `activity-is` (§5.7). |
| 8 | Phase 20's ambience owner has a `crowd` layer whose intensity Phase 21 sets; activities can toggle emitters. | `PHASE20_DESIGN.md` §7.1, §7.2 | §8.7, §5.2 |
| 9 | Live entities are capped at 8,192; the tick bench is 300 entities within 4 ms. | F §9.1, §9.2 | Crowds cannot be entities (§3). |

### 0.3 E's decisions (6 Dec 2026, v1's open questions)

| Question | E's decision | What it means here |
| --- | --- | --- |
| Q1 Every scheduled NPC a resident? | **No (lean).** | Placements for one-map NPCs; residents for lives that span maps. |
| Q2 Travel time between maps | **Not now (lean).** | Residents arrive at the block's start. |
| Q3 Who in a crowd can be talked to | **Only marked templates are promoted (lean), and every other agent still gives a one- or two-line remark when clicked, with no further interaction.** | §8.5 |
| Q4 Scatter on violence | **Yes, on by default (lean). Crowd scripting comes in a future phase, not now:** a crowd agent spawning as a full NPC through a script, an aligned crowd turning hostile because it belongs to a hostile faction, and so on. | Recorded in `ROADMAP.md` as later work; seam in §2. |
| Q5 Sleeping NPCs | **Present in bed with a sleep clip (lean).** | §5.1 `perform.clip` |
| Q6 Editor granularity | **30-minute steps; minutes in the data (lean).** | §7 |

---

## 1. Goal

At the end of this phase, a town lives by the clock:
- The smith works the forge from 8 to 18, eats at the tavern, and sleeps in his own bed.
- Guards walk their beats.
- The baker who lives in the town but sells at the market on another map goes there each morning and is found there.
- A market square fills with a few hundred passersby who cost the simulation nothing, scatter when swords come out, and can be stopped and talked to.
- Sleeping eight hours, or traveling across the world, leaves everyone where they should be when the screen fades back in.

Every later phase that needs NPCs to keep routines, follow, patrol, react to weather or tend a stall finds the mechanism here (§2).

## 2. Considering future phases: the seams

| Phase | What it needs from NPC routines or crowds | Seam built here | That phase adds |
| --- | --- | --- | --- |
| 22 Companions | A follower who crosses maps, waits, rejoins | Residents (§6) and activity overrides (§5.6). A companion is a resident whose override is "follow the player". | The `follow` activity target and party rules |
| 23 Crime & Bounty | Guards on patrol; guards sent to the scene; a jail | Activities with `perform.patrol` (§5.1); overrides to send a guard; anchors for cells | Crime detection, bounties, arrests |
| 24 Perk Trees | — | — | — |
| 26 Traversal | Cart drivers and caravans between towns; mounted patrols | Residents move between maps on a schedule (§6.3) | Travel time en route, mounts |
| 27 Weather | Townsfolk head indoors in rain; markets thin out | Schedule blocks take conditions and priorities (§5.1); crowd spawners take conditions and a density factor (§8.2) | `is-raining` and the other weather conditions |
| 28 Economy | Merchants who must be at their stall to trade; supply caravans | `activity-is` for shop `openConditions` (§5.7); residents | Supply and prices |
| 33 Localization | Names and barks | All text stays in authored fields | Locales |
| 39 Mobile | Fewer agents drawn | Crowd draw caps are client settings (§10) | Lower caps |
| **25 Crowd Scripting** (D217, D224) | Scripts that promote agents (an agent becoming a full NPC on interaction by script); faction-aligned crowds that turn hostile together; other crowd-driven events | The promotion command is generic: any caller can promote an agent by spawner and index, and the agent's position is exact at any tick (§8.4). Templates name an archetype, which carries its faction. | A faction on templates, script actions to promote by area or filter, and triggers on crowd interactions |
| 20 Audio (built) | The forge only rings while the smith works; market walla | Activity `onStart` and `onEnd` toggle emitters; the client sets the `crowd` layer from nearby agents (§8.7) | — |
| 19 Relations (built) | A provoked baker stops baking and fights | The brain leaves its routine on acquisition and returns to the *current* activity afterward (§5.3) | — |
| 15 Quests (built) | "Meet me at the gate at noon"; an NPC who waits for you | Activity overrides with an end condition (§5.6) | — |

## 3. The central design decision

**Schedules steer what already moves; crowds are a function, not a simulation.**

### 3.1 Schedules move an NPC's home

A schedule never moves an NPC itself. At each block it moves the NPC's **home** to the block's anchor and records the activity. One new brain behavior, `activity`, walks home and performs there. Everything else already works relative to home:
- leash and `return-home`;
- `wander`, which now wanders around the forge rather than around where the smith was placed;
- returning after a fight.

**The alternative loses:** a second movement system for scheduled NPCs, with its own pathing and its own combat interruptions. That is two pipelines for "walk somewhere and stay" (L6).

### 3.2 Crowd agents are a function of time

A crowd agent has no state. Its position is a pure function of the spawner's seed, its index and the game tick:

```
position(spawner, index, tick) = lane(spawner, index).at(phase(index) + speed(index) × tick, scatters)
```

- **The simulation** never steps agents. It evaluates the function only when an agent is promoted (§8.4).
- **The renderer** evaluates it for the agents on screen.
- **Nothing is saved** but a few promoted indices and recent scatters.

Two thousand agents cost the tick nothing and the save nothing. This is Roadmap v0's "a crowd agent is not an entity", taken one step further: not even an array that is stepped.

**The alternative loses:** agents as lightweight entities in a typed array still need a per-tick step, collision rules, and save deltas or a reset rule. A pure function has none of those, and promotion stays exact.

---

## 4. Anchors

```ts
interface AnchorDef {                      // MapDef.anchors — NEW, at most 1,024 per map
  id: Id<'anchor'>;
  name: string;                            // 'Forge', 'Bed (Smith)', 'Tavern seat 3'
  cell: number;
  facing: number;                          // radians; the NPC faces this way while performing
  tags: string[];                          // 'bed', 'tavern-seat', 'market-stall', 'guard-post'
  capacity: number;                        // NPCs at once; default 1
}
```

- **What an anchor is.** Map data, not an entity: a named, tagged spot where somebody can be.
- **The editor** places anchors like regions and draws them as small markers with a facing tick.
- **Reservation.** Anchors are reserved by the NPCs using them; reservation is derived from current activities, never saved (§5.5).

## 5. Schedules (21A)

### 5.1 Data

```ts
interface ScheduleDef {                    // Project.schedules — NEW, at most 512
  id: Id<'schedule'>;
  name: string;                            // 'Smith', 'Farmer', 'Night guard'
  blocks: ScheduleBlock[];                 // at most 24
}

interface ScheduleBlock {
  fromMinute: number; toMinute: number;    // minutes of the day, 0..1440; wraps past midnight
  days?: number[];                         // day-name indices (Phase 16); absent = every day
  when?: Condition[];                      // any condition: Phase 27's is-raining, a quest variable…
  priority: number;                        // the highest matching block wins; ties go to the earlier block
  activity: ActivityDef;
}

interface ActivityDef {
  at:                                      // where
    | { role: string }                     //   this NPC's own anchor for the role: its bed, its stall
    | { anchorId: Id<'anchor'>; mapId?: Id<'map'> }
    | { anchorTag: string; regionId?: Id<'region'>; mapId?: Id<'map'> };   // any free anchor with the tag
  perform: {                               // what, once there
    clip?: string;                         //   a looping clip from the NPC's animation set: 'hammer', 'sleep'
    wander?: number;                       //   hexes around the anchor; absent = stand at it
    patrol?: Id<'region'>;                 //   or walk a patrol region (F's patrol behavior)
  };
  onStart?: Action[];                      // e.g. set-sound-emitter on the forge
  onEnd?: Action[];
}

interface ComponentData {
  // ...
  schedule?: {                             // NEW, on an archetype, a placement or a resident
    scheduleId: Id<'schedule'>;
    roles?: Record<string, Id<'anchor'>>;  // 'bed' → this NPC's bed, 'work' → its forge
  };
}
```

**One schedule, many NPCs.** Every farmer shares the Farmer schedule. Each farmer's placement sets its own `roles`, such as its own bed, so a village of thirty needs a handful of schedules, not thirty.

### 5.2 The `activity` behavior

F's brain behavior union gains `{ kind: 'activity' }`:
1. If the NPC is away from home (the current anchor), it paths there, re-requesting when a path ends short (§0.2 #2).
2. Once there, it faces the anchor's `facing` and performs:
   - **`clip`:** the animator loops the clip in place of `idle`;
   - **`wander`:** F's wander around home, with that radius;
   - **`patrol`:** F's patrol of that region.
3. With no schedule, `activity` is `idle` at home.

**A routine brain** is one state using `activity`, with transitions out on `has-target` (fight or flee) and back when the target is gone. The editor offers it as a template.

**Owners:**
- The schedule system owns the **current activity** and writes `home`.
- The brain owns its **state**, as in F.
- Nothing else writes either.

### 5.3 Interruptions

| Interruption | Rule |
| --- | --- |
| Combat | The brain leaves `activity` on `has-target`, as authored. Afterward `return-home` and `activity` go to the **current** activity's anchor, which may have changed during the fight. |
| Incapacitated (Phase 13) | Not scheduled while down. On recovery the brain starts again at its initial state (Phase 13 §6.4), which is the routine. |
| Grudge or provocation (Phase 19) | As combat. A pacified NPC goes back to its routine. |
| Dialogue | The NPC holds (§5.6). |
| Encounter participant (Phase 13) | Encounter actions and brains decide; a block change while the encounter is active applies when it ends. |

### 5.4 When blocks change

**Due checks only.** Each scheduled entity keeps `nextCheckMinute`, the next minute any of its blocks starts or ends. A `schedules` tick slot just before brains (F step 3) processes only the entities that are due, from a small heap. Blocks with `when` conditions are also re-checked on every `game-hour-changed`, for scheduled entities on the current map only.

**Choosing a block:** the highest-priority block whose minutes, days and conditions all match. With none, the NPC keeps its previous activity.

**Resolving the anchor:**
- `role` uses the NPC's own anchor for that role.
- `anchorTag` takes the nearest free matching anchor by straight distance, ties by anchor index (L5).
- Neither found means a diagnostic, and the NPC stays.

**On a change:** run the old activity's `onEnd`; set home, activity and clip; run the new activity's `onStart`.

**Staggered departures.** NPCs whose block changes on the same minute start walking up to 2 seconds apart, by entity index. Thirty villagers at 8:00 never ask the pathfinder for thirty paths in one tick, and they look less like clockwork.

### 5.5 Catch-up: everyone where they should be

**When:**
- a map loads (entering it, or loading a save);
- `skipTime` ends (Phase 16's rest and wait, Phase 17's travel);
- on request, through the `refresh-schedules` action.

**What happens to every scheduled NPC on the map:**
1. Its current block is resolved.
2. It is **placed at the anchor**: at a free cell within its wander radius when it has one, facing the anchor, already performing.
3. No walking, no `onStart` actions; a placed NPC is simply there.

Reservations are recomputed in entity order (L5), so the result is the same on every run.

**Why placement and not simulation.** Simulating an unloaded town's day costs pathing for every NPC and contradicts F's rule that only the current map runs. What a player sees on arrival is the one thing that matters, and placement gets it right.

**Exceptions:** placements authored without a schedule keep F's rule of returning to their placed position. Saved positions on the *current* map (F's full state) are restored as saved, and catch-up then applies only to entities whose block changed since.

### 5.6 Holding and overriding

**Dialogue hold.** While an NPC is in conversation with the player, it stands, faces the player, and its block changes wait. Phase 14's runner sets the hold for the speaking entity and clears it when the dialogue ends (amendment, §18).

**Overrides:**

```ts
| { type: 'set-activity'; target: EntityMatch; activity: ActivityDef | null; until?: Condition[] }   // NEW
```

- An override beats every schedule block until it is cleared (`null`) or its `until` conditions all hold. They are checked on each `game-hour-changed` and on `variable-changed`.
- An override is saved with the entity, or with the resident.
- It serves "wait at the gate until the player arrives", "go to the temple after the quest", and Phase 23 (Crime & Bounty) sending a guard.
- It is checked like a block (§5.4): its anchor is reserved, its `onStart` and `onEnd` run.

### 5.7 Vocabulary

| Kind | Added |
| --- | --- |
| Behavior | `activity` |
| Condition | `activity-is { who: EntityMatch; anchorTag?: string; role?: string; anchorId?: Id<'anchor'> }`: true while a matched NPC's current activity is at such an anchor **and it has arrived**. A shop's `openConditions` uses it: the bakery opens while the baker is at the counter. |
| Event | `activity-started { who: EntityMatch }`, `activity-ended { who: EntityMatch }` |
| Action | `set-activity`; `refresh-schedules { mapId? }` |

## 6. Residents: NPCs whose life spans maps (21A)

### 6.1 Placement or resident

| Kind | Where it lives | Use for |
| --- | --- | --- |
| **Placement with `schedule`** | One map. Every anchor it uses must be on that map (validator). | Most villagers |
| **Resident** | The project. It appears on whichever map its current activity is on. | The baker who sells in the market town; a guard who patrols two districts on two maps; later, companions and caravans |

```ts
interface ResidentDef {                    // Project.residents — NEW, at most 2,048
  id: Id<'resident'>;
  name: string;
  archetypeId: Id<'archetype'>;
  overrides?: Partial<ComponentData>;      // including its schedule and roles; anchors name their map
}
```

### 6.2 Where a resident is

A resident's map is its current activity's anchor map, or its override's. When the player loads that map:
- if the resident is alive, it is spawned there and caught up (§5.5);
- its entity carries the resident's id, so its saved state follows it.

A resident on another map is not an entity at all; it costs nothing.

### 6.3 Leaving for another map, in front of the player

When a block change sends a visible resident to another map:
1. It walks to the nearest portal that leads toward that map. The way is the next hop in the portal graph, computed once per session with a breadth-first search over portals.
2. It despawns as it reaches the portal, and its state is written to the resident block.
3. If no portal leads there, it walks out of the player's sight and despawns.

**Arrival is at the block's start.** There is no time spent between maps; Phase 26 may add travel time for caravans (Q2).

### 6.4 Save

```ts
SaveState.residents: Record<Id<'resident'>, {
  dead?: true;
  patch?: ComponentPatch;                  // health, grudge, inventory changes… F's shape
  override?: { activity: ActivityDef; until?: Condition[] };
}>
```

- **On the current map,** a resident is captured like any entity, then folded back into this block when the map unloads.
- **A dead resident** stays dead everywhere, and its anchors free up.
- **Positions** are never saved off the current map; they come from the schedule.

## 7. The editor and playtest (21A)

- **Anchor tool:** place, tag, set facing and capacity; anchors draw as markers.
- **Schedules database:** a 24-hour bar per block that is dragged to resize. Blocks are listed by priority, with day chips and a conditions badge.
- **NPC inspector:** schedule picker, a role table (role → anchor, picked on the map), and a "where at…" scrubber that shows where this NPC would be at any time.
- **Residents database:** archetype, overrides, schedule, and a "where now" readout naming its current map and anchor.
- **Playtest:**
  - a schedule overlay drawing a line from each NPC to its current anchor;
  - a time control to jump the clock and watch catch-up;
  - a resident list with current maps.
- **Lint:**
  - a schedule on an entity whose brain has no `activity` state;
  - a role used by a schedule with no anchor on the NPC;
  - a tag that matches no anchor;
  - two NPCs sharing a `role` anchor of capacity 1;
  - an anchor no schedule uses.

---

## 8. Crowds (21B)

### 8.1 What a crowd is

Passersby on a map: drawn, animated, walking believable routes, scattering when violence breaks out, and promotable to a real NPC when the player engages one. They are never entities and never saved (§3.2).

### 8.2 Data

```ts
interface CrowdSpawnerDef {                // MapDef.crowds — NEW, at most 16 per map
  id: Id<'crowd'>;
  name: string;
  regionId: Id<'region'>;                  // where they walk
  count: number;                           // at full density; at most 256
  templates: {                             // who they are
    animSetId: Id<'animset'>;              //   how they look and move
    archetypeId?: Id<'archetype'>;         //   if set, an agent of this template can be promoted (§8.4)
    remarks?: {                            //   if not promoted: what a click gets (§8.5), at most 16
      text: string;                        //     one or two short lines
      voice?: SoundRef;                    //     optional, on Phase 20's voice bus
    }[];
    speakerName?: string;                  //   for captions; default 'Passerby'
    weight: number;
  }[];
  hours?: { from: number; to: number; ramp: number };   // Phase 16 hours; density ramps over `ramp` minutes
  when?: Condition[];                      // re-checked hourly; false → density 0 (Phase 27: rain)
  densityVariable?: Id<'variable'>;        // optional 0..1 multiplier: a festival, a plague
  scatterOnViolence: boolean;              // default true (§8.6)
  speed: [number, number];                 // hexes per second, a range
}
```

### 8.3 Lanes and the position function

**At map load,** each spawner builds `ceil(count / 8)` **lanes**: closed loops through the region's walkable cells. Each lane runs through 4 to 8 random waypoints joined by F's pathfinder and smoothed, seeded by the spawner's id, so the same map always yields the same lanes. Lanes hold at most 64 points each and are dropped with the map.

**Each agent** gets a lane, a phase along it and a speed, all from its index and the spawner seed. Its position at tick t is the lane point at `phase + speed × t`, interpolated. Facing follows the lane, and the walk clip's frame follows distance traveled.

**Density.** An agent with index `i` is present when `i < count × density(t)`, where density combines `hours` with its ramp, `when`, and `densityVariable`. Agents appear and vanish only where the lane leaves the region's edge or passes through a doorway anchor tagged `crowd-door`, never in the middle of the square. The function shifts the agent's phase so the change happens at the nearest such point.

The function lives in `runtime` as pure code. The renderer imports and calls it (L1 allows clients to import runtime code; never the reverse).

### 8.4 Promotion: stopping someone in the crowd

1. The player clicks or interacts with an agent whose template has an `archetypeId`. The client's hit test finds the agent by evaluating the function for drawn agents.
2. The client sends a command, `promote-crowd-agent { crowdId, index }` (F commands, step 1).
3. The runtime evaluates the same function at that tick and spawns the archetype there, with a stable placement key `crowd:<crowdId>:<index>`. The agent index is marked promoted, and the agent disappears from the crowd.
4. The interaction that started it proceeds against the new NPC: dialogue, a shop, an attack.

**Rules:**
- **Idempotent.** The same agent always becomes the same NPC: a second command for an already promoted index does nothing.
- **Lasting.** A promoted NPC is an ordinary spawned entity and follows F's map rules, including surviving in the map's save.
- **Cap:** at most 32 promoted per map. Past that, when the map next loads, the oldest promoted NPC that no quest objective or `set-activity` holds returns to the crowd.
- **Templates without an `archetypeId`** are never promoted; a click on one gets a passing remark (§8.5).

### 8.5 Passing remarks (E, Q3)

An agent whose template has no `archetypeId` still answers a click, briefly:
- **What appears:** one of its template's `remarks`, in a speech bubble above the agent for 3 seconds. The bubble follows the agent, which keeps walking. "Fine weather for it." "Mind your purse in the square."
- **Voice and captions.** A remark's `voice` plays positionally on Phase 20's voice bus. Its text also goes to the caption box as "Passerby: text" when captions are on.
- **Choice of line:** a random line from the client's random source, never the same twice in a row for that agent.
- **Nothing more:** no dialogue window, no promotion, no event in the simulation. Remarks are presentation only (L1), so they cost nothing and change no replay.
- **The player is not moved.** A single click on an agent shows its remark and gives no move order. Holding the button to move ignores agents, so a crowd never eats movement clicks.
- **A template with neither** an archetype nor remarks is pure scenery and cannot be clicked.

### 8.6 Scatter

```ts
| { type: 'crowd-scatter'; at: EntityMatch; radius: number; durationMs: number }   // NEW action
```

- **What scatters agents:**
  - the action;
  - automatically, any `attack-hit` inside a spawner region with `scatterOnViolence`;
  - a death there.
- **The record.** A scatter is stored as (tick, position, radius, duration) in a ring of 8 per map.
- **What agents do.** Agents within the radius at that tick move away from the point along their lane or off it, then rejoin their lane after the duration. All of it is part of the position function.
- **Saving.** The ring is saved with the current map so a promotion after loading lands exactly where the agent was drawn. A scatter older than its duration is dropped.

### 8.7 What crowds feed

- **Audio (Phase 20).** The client counts agents drawn within 12 hexes of the listener and sets the ambience `crowd` layer's intensity to that count ÷ 30, at most 1.
- **Witnesses (Phases 19 and 23).** Agents are not entities and witness nothing. Phase 23 (Crime & Bounty) may decide that crowd density near an act counts (§2).
- **Interiors (Phase 17).** A spawner inside an interior region is drawn with the cutaway like any entity.

## 9. Save

| What | Where |
| --- | --- |
| Activity overrides; dialogue holds are not saved | The entity's state; the resident block |
| Residents | `SaveState.residents` (§6.4) |
| Promoted crowd indices | The map's delta: `crowdPromoted: Record<Id<'crowd'>, number[]>` |
| Scatter ring | The current map's full state |
| Schedules' current blocks, reservations, positions off the current map | Not saved: derived |

A save without these loads with every NPC caught up and no promotions. No version bump.

## 10. Resource budgets

| Item | Budget |
| --- | --- |
| Schedule checks | O(due entities) per tick from a heap; conditional re-checks hourly for ≤ 256 scheduled entities on the map. Target ≤ 0.05 ms per tick at 256. |
| Departures | Spread over 2 s; at most F's 8 path requests per tick |
| Catch-up | ≤ 5 ms for 256 NPCs on map load, inside Phase 17's load fade |
| Residents | 2,048 per project; only those on the current map are entities |
| Anchors | 1,024 per map |
| Crowd lanes | Built at map load: ≤ 16 spawners × 32 lanes × 8 path requests, spread over the load. ≤ 64 points per lane. |
| Crowd drawing | ≤ 512 agents drawn, nearest the camera first; ≤ 0.5 ms per frame to evaluate and batch. Client settings; Phase 39 lowers them. |
| Crowd simulation | **0** per tick. Promotion is one evaluation. |
| Memory | Lanes ≈ 16 × 32 × 64 points; promoted lists ≤ 32 per map; scatter ring 8 |

A bench variant has 256 scheduled NPCs at an 8:00 boundary and 2,000 agents across 8 spawners. It must stay within F's 4 ms tick and add no per-tick allocation.

## 11. Validation and lint

**Errors:**
- A block with `fromMinute` or `toMinute` outside 0..1440, or more than 24 blocks.
- A `role` not in the NPC's `roles` while its schedule uses it.
- An `anchorId` not on its map.
- A placement's schedule naming an anchor on another map (use a resident).
- An anchor `capacity` < 1.
- Caps: 512 schedules, 1,024 anchors per map, 2,048 residents, 16 crowds per map, 256 agents per crowd.
- A crowd with no templates or a zero total weight.
- More than 16 remarks on a template, or an empty remark.
- `speed` min > max.
- `set-activity` with an `until` and a `null` activity.

**Lint:** the warnings of §7, plus:
- a crowd region with no walkable cells or too few for its lanes;
- a crowd with neither an edge nor a `crowd-door` anchor where agents can appear.

## 12. Emberfall

- **Anchors:** a forge, beds, tavern seats, a market stall, two guard posts.
- **Placements:** a smith with the Smith schedule and roles, and three farmers sharing the Farmer schedule with their own beds.
- **A night guard** patrolling a region.
- **A resident baker** with a stall on a second test map, reached by a portal, and a bakery shop open only while `activity-is` holds.
- **Weather stand-in:** a "rain" variable gating a block that sends farmers indoors, standing in for Phase 27.
- **A market crowd:** 120 agents in two templates, with a door anchor and `hours` 7–19. One template is promotable; the other has three remarks, one of them voiced.

## 13. Build order

| Chunk | Contents | Seam |
| --- | --- | --- |
| **21A Schedules** | Anchors; `ScheduleDef`; the `schedule` component and roles; the `activity` behavior; the `schedules` slot with due checks and staggering; catch-up; dialogue hold; `set-activity`, `refresh-schedules`, `activity-is`, the activity events; residents, the portal graph, the resident save; the editor tools and overlay; lint; tests | Useful alone: a living town and cross-map residents |
| **21B Crowds** | `CrowdSpawnerDef`; lanes; the position function; density and doors; drawing and hit testing; promotion; passing remarks; scatter; the `crowd` audio layer; the crowd tool and overlay; tests | Independent of 21A apart from shared editor tools; either can be built first |

Each chunk passes F §9.6's gates.

## 14. Testing

### 14.1 ★ Signature tests

1. **★ A day in the village** (21A). An Emberfall replay at 60× speed:
   - at each hour every scheduled NPC is at the anchor its schedule names, within its wander radius, performing its clip;
   - the forge emitter is on from 8 to 18;
   - the bakery opens only while the baker is at the counter.

   Sleeping 8 hours places everyone correctly when the fade ends, with no walking. The whole day replays to the identical state hash.
2. **★ The baker's commute** (21A). At 6:00 the visible baker walks to the portal and despawns. The player follows and finds him at his stall on the market map. Killed there, he is dead on both maps and his stall anchor frees up. Save and load in the middle of it all keeps every fact.
3. **★ Crowds cost nothing** (21B).
   - 2,000 agents across 8 spawners add zero tick time and zero bytes to the save.
   - Drawing stays within 0.5 ms.
   - The same tick draws the same agents in the same places on every run.
   - Promoting an agent spawns the NPC exactly where it was drawn; promoting it again does nothing; after save and load it is the same NPC.
   - Clicking a non-promotable agent shows one of its remarks above it for 3 s, never the same twice in a row; the agent keeps walking, the player does not move, and the state hash is unchanged.
4. **★ Life goes on** (21A, 21B).
   - A provoked farmer fights, is pacified, and walks to his *current* anchor, not the one from before the fight.
   - A farmer in conversation holds his place across an 18:00 boundary and leaves when the dialogue ends.
   - A quest's `set-activity` keeps a guard at the gate until its `until` holds.
   - A sword fight in the market scatters agents within the radius, and they rejoin their lanes afterward.

### 14.2 Behavior tests

- **Blocks:** priority and ties; days; `when` re-checked hourly; wrapping past midnight; no block keeps the previous activity.
- **Anchors:** role, id and tag resolution; nearest free by distance and index; capacity; reservation recomputed identically after load.
- **Staggering:** 30 departures on one minute never exceed 8 path requests per tick.
- **Long walks:** a 400-cell walk arrives by re-requesting.
- **Catch-up:** on map load, after `skipTime`, after `refresh-schedules`; saved positions on the current map are kept.
- **Residents:** spawn only on their map; the next-hop portal from the portal graph; no portal means walking out of sight; overrides saved per resident.
- **Remarks:** captions when on; a voiced remark plays on the voice bus; a template with neither archetype nor remarks is not clickable; held-button movement ignores agents.
- **Crowds:** density from hours, `when` and the variable; agents appear and vanish only at edges or doors; promoted-cap demotion; templates without an archetype cannot be clicked; the scatter ring is saved and expires.
- **Validation and lint:** one test per rule in §11, including at most 16 remarks per template and none empty.

### 14.3 Determinism, isolation, budgets

- Replays with schedules and crowds reproduce identical state.
- `schedules.ts`, `residents.ts` and `crowds.ts` live in `runtime`. The crowd position function is pure, and the renderer's use of it is checked against the runtime's at sampled ticks.
- The bench variant and zero-allocation gate (§10).

## 15. Decisions locked

- Schedules move an NPC's home and record its activity; one `activity` behavior walks there and performs. The brain owns state; the schedule owns the activity.
- Schedules are shared and use roles for per-NPC anchors. Blocks have minutes, days, conditions and priority.
- Blocks are checked only when due, departures are staggered, and long walks re-request.
- Unloaded maps are not simulated. Catch-up places NPCs at their anchors on load, after a time skip, and on request.
- Dialogue holds an NPC. Quests and later phases override with `set-activity`.
- Residents are project-level NPCs that appear on their current activity's map and leave through portals; their state is saved per resident.
- Crowd agents are a pure function of seed, index, tick and recent scatters. They are drawn by the client, never stepped or saved. Promotion is a command, idempotent and stable.
- Crowds thin by hours, conditions and a variable, appear only at edges or doors, scatter on violence, and drive Phase 20's `crowd` layer.
- Agents that cannot be promoted answer a click with a one- or two-line remark, presentation only.
- Crowd scripting (promotion by script, faction crowds turning hostile) is Phase 25 (D224); nothing is reserved for it.

## 16. Amendments this requires elsewhere

**Applied in this change** (design documents):

| Document | Section | Change |
| --- | --- | --- |
| `ROADMAP.md` | Phase 21 row; Perk Trees | Phase 21 designed (v1). **Perk Trees placed before Phase 26**, the last of Stage 1, after Crime & Bounty (E, 6 Dec 2026). |
| `ROADMAP_GAP.md` | Phase 21; G6 | This phase's questions; G6 closed: perk trees are placed. |
| `ROADMAP.md` | §4 later work (v2) | **Crowd scripting** added as later, unplaced work (D217). |
| `ROADMAP_GAP.md` | Phase 21; G7 (v2) | P21-Q1 to Q6 closed (D217); G7, the crowd scripting phase, unplaced. |
| `DECISIONS_LOG.md`, `PROGRESS.md`, `README.md` | — | D216 (v1) and D217 (v2); status row; folder index. |

**Outstanding**, to apply when the code lands:

| Document | Amendment | When |
| --- | --- | --- |
| F §4.5 | `AnchorDef`, `ScheduleDef`, `ResidentDef`, `CrowdSpawnerDef`; the `schedule` component; the `activity` behavior; the vocabulary of §5.7 and §8.6 | 21A, 21B |
| F §5.4 | The `schedules` slot just before brains | With 21A |
| F §5.10 | Scheduled entities are placed by catch-up on re-entry, not at their placed positions; the resident block; promoted crowd lists | With 21A, 21B |
| F §7.12 | The animator loops an activity's `clip` in place of `idle` | With 21A |
| F commands | `promote-crowd-agent` | With 21B |
| Phase 14 | The dialogue runner sets and clears the speaking NPC's hold | With 21A |
| Phase 16 | `skipTime` ends with catch-up | With 21A |
| Phases 22, 23, 26, 27 and 28 | The seams of §2 | Their designs |

## 17. Questions

All of v1's questions are answered (D217, §0.3).

| # | Question | Answer |
| --- | --- | --- |
| Q1 | Every scheduled NPC a resident? | **No:** placements for one-map NPCs, residents for lives that span maps. |
| Q2 | Travel time between maps? | **Not now.** |
| Q3 | Who in a crowd can be talked to? | **Only marked templates are promoted; every other agent gives a one- or two-line remark** (§8.5). |
| Q4 | Scatter on violence? | **Yes, on by default.** Crowd scripting is Phase 25 (§2, D224). |
| Q5 | Sleeping NPCs? | **Present in bed with a sleep clip.** |
| Q6 | Editor granularity? | **30-minute steps;** minutes in the data. |

Nothing outstanding for E in this document.
