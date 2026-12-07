# Phase 25 — Crowd Scripting · Technical Design (v2)

*Numbered by D231 (G1), in build order. In Roadmap v0 numbering, and in decision-log entries before D231, this was Phase 20.20.*

**Status:** v2 — design (no code yet); every open question answered (D229). Written on 7 Dec 2026 against *LoreEngine Foundation — Phases 1–5* (cited as **F**), the runtime on `main`, and the designs of Phases 6–24. Phase numbers follow the build order (D231).

**Depends on:**
- **F:** the pathfinder and its request budget, `canSee`, `EntityMatch`, commands, brains, map saves.
- **Phase 14:** dialogue.
- **Phase 16:** the clock and day names.
- **Phase 17:** doorways, for crowd doors.
- **Phase 13:** incapacitation.
- **Phase 19:** the relation resolver; witnessed harm to standing.
- **Phase 20:** the voice bus, captions.
- **Phase 21:** crowds, anchors, regions, remarks, promotion, scatter.
- **Phase 22:** the party; the controlled character.
- **Phase 23:** laws, calls, suspicion, the `apprehend` behavior, the disguise and wanted-state layers, the dismissal of responders.
- **Phase 24:** the modifier registry; the stable-condition rule.

All of them are built before this phase.

**Blocks:**
- **Phase 29 (NPC Crime & Faction Wars)** builds on the mob outbreak and temporary promotion.
- **Phase 26 (Traversal)** builds traffic on the lane seam (§3).

**Stage:** Stage 1, its last phase (D224) · **Effort:** Extra High · **Chunks:** three. 25A Directives, commutes and scripted promotion; 25B Mobs and witnesses; 25C Ambient reactions.

### Revision history

| | Change | Why |
| --- | --- | --- |
| v1 | First design. The crowd stays a formula: scripts change it through timed **directives** the formula reads (gather, avoid, follow, queue, density, and Phase 20's scatter). Commuters walk between regions by the hour. Scripts promote passersby as **lasting** or **temporary** NPCs. Aligned crowds turn hostile as a **capped mob**. Passersby **witness** crimes and call or run to report, as each law chooses, and suspicion stays for crimes nobody saw. **Ambient reactions** are display-only. | E, 7 Dec 2026 (§0.1) |
| v2 | E took every lean (D229). Passersby witness standing harm (§10.4). Dead passersby refill after 24 game hours by default (§8.4). Surviving fighters return to the crowd (§9.4). Talking pauses every report, entity callers included, and `cancel-report` works on all of them (§10.3). | E, 7 Dec 2026 |

---

## 0. Decisions and findings this design is built on

### 0.1 E's brief and answers (7 Dec 2026)

E: *"Conjure Phase 20.20 design. Make crowd scripting scalable and as future-proof as possible. Come back to me with qualifying questions before assuming anything."*

Phase 25's place was already set: Crowd Scripting closes Stage 1 (D224). Its core was named in D217: an agent spawning as a full NPC through a script; an aligned crowd turning hostile because its faction is hostile; crowds that report in person. Before any design, E answered four questions (D227):

| Question | E's answer | Where |
| --- | --- | --- |
| What else belongs in Phase 25? | **All three offered:** crowd directives (gather, avoid, follow, queue, clear a district), commuter flows between regions by the hour, and ambient reactions | §6, §7, §11 |
| When a crowd's faction turns hostile, how much of it fights? | **A capped mob:** the nearest aligned passersby, up to an authored number, step out as hostile NPCs; the rest flee; more step in as fighters fall, until the crowd runs dry | §9 |
| How does a passerby who sees a crime report it? | **The author picks per law:** call on the spot (Phase 23's interruptible call) or run to the nearest guard or report point. Default: call. | §10 |
| What happens to Phase 23's busy-street suspicion? | **Keep both:** a passerby who sees a crime reports it, and suspicion still covers crimes nobody saw | §10.1 |

### 0.2 Is this the right phase?

Yes. Every piece it needs exists:
- **Phase 21** built the crowd as a pure function, with promotion and scatter as seams (Phase 21 §2).
- **Phase 23** built laws, calls and watched regions, and named in-person reports as this phase's (Phase 23 §2).
- **Phase 24** built the modifier registry, which perks use to change crowd numbers.

Phase 29 needs this phase's mobs and temporary promotion.

### 0.3 Findings from source

| # | Verified | Where | Consequence |
| --- | --- | --- | --- |
| 1 | A crowd agent's position is a pure function of the spawner's seed, the agent's index and the tick. The simulation evaluates it only at promotion; the renderer evaluates it for drawn agents. Crowds cost the tick nothing and the save nothing but promoted indices and the scatter ring. | `PHASE21_DESIGN.md` §3.2, §8.3, §9 | **Everything a script does to a crowd is a record the function reads** (§4). The tick cost stays zero between events. |
| 2 | Scatter is already such a record: (tick, position, radius, duration) in a ring of 8 per map, saved with the current map, folded into the function. | Phase 21 §8.6 | Scatter becomes one kind of directive, and its ring becomes the directive log (§6). One mechanism, not two. |
| 3 | Promotion is a generic command by spawner and index: idempotent, lasting, capped at 32 per map, with the placement key `crowd:<crowdId>:<index>`. | Phase 21 §8.4 | Scripts promote through the same step. **Temporary** promotion is added for mobs, reporters and approaches (§8). The key gains a generation after a death, so a new person never inherits a corpse's saved state (§8.4). |
| 4 | A template names an archetype, which carries the faction. Templates without one cannot be promoted. | Phase 21 §8.2 | A passerby's faction **is its archetype's faction.** No faction field on templates: one owner (§5). |
| 5 | Phase 19's resolver answers `stance`, `hostile` and `ally` in O(1). Its layers: grudge, the grid (with cells owned by standing bands), and Phase 23's disguise and wanted-state layers. | `PHASE19_DESIGN.md` §4.2, §7.3; `PHASE23_DESIGN.md` §7.2, §10.1 | A mob asks the resolver whether the **faction** is hostile to a party member, skipping the grudge layer, since agents hold none (§9.1). No second hostility rule. |
| 6 | Phase 23's witnesses are entities only. Calls are interruptible, at most 16 in flight. Unseen crimes in watched regions raise suspicion. Responders are dismissed before `leaveMap()`. | Phase 23 §6.1–§6.4, §8.7 | Passersby slot in between entity witnesses and suspicion (§10.1). Temporary promotions are dismissed the same way (§8.2). |
| 7 | Phase 23 added the F behavior `apprehend`: walk to the protagonist, bark once, then start a dialogue at 2 hexes. Phase 22's `follow` is a brain behavior that keeps a follower in its party slot. It is not a way to walk up to someone, and Phase 21 has no activity that targets an entity. | Phase 23 §7.4; `PHASE22_DESIGN.md` §5.2 | Approaching the player and running to report use one generalized behavior, `approach` (§8.3). `apprehend` becomes its law preset. |
| 8 | F's pathfinder allows 8 requests per tick and 256 cells per path. | F §9.2 | Routes are built **per lane, never per agent**, at most 4 requests per tick, leaving the rest for NPCs (§6.3). |
| 9 | `EntityMatch` matches by tag, and `subject` names an event's entity. | F §4.5 | A promoted NPC can carry a tag, and `crowd-agent-promoted` names it as subject, so triggers can act on it (§8.1). |
| 10 | Remarks are display-only (L1): no event, no state, no replay change. E kept them that way (D217). | Phase 21 §8.5 | Ambient reactions follow the same rule (§11). Conditions on remarks are read by the runtime, which changes nothing. |
| 11 | Phase 19 charges standing for harm only if a member of the victim's faction witnesses it, through a search of at most 16 candidates per act. | Phase 19 §7.4 | Passersby count for that too (Q1, D229; §10.4). |

---

## 1. Goal

At the end of this phase, an author can, without code:
- **Fill a square for a speech.** The crier steps onto a stage at noon; a third of the market drifts over and gathers, cheering. When it's over, they drift back.
- **Run a bakery queue every morning.** The queue forms at the counter each morning, moves up one place at a time, and comes back correctly after a reload.
- **Show a commute.** At dawn, villagers walk from the cottages to the market, and they walk back at dusk.
- **Clear a district.** A fire empties the square around the well, and a curfew empties the docks.
- **Make a crowd follow someone.** A procession leads twelve people behind a priest.
- **Send a stranger.** A stranger steps out of the crowd, walks up to the player and starts a conversation.
- **Turn a crowd on the player.** Insult the dock gang until it turns hostile: six of its members step out of the dockside crowd and fight, more replace the fallen until the gang runs out, and the dockworkers flee.
- **Make witnesses matter.** A passerby who sees a theft shouts for the guards, or runs to the guard post, as that law chooses. The player can silence, bribe or outrun them. A theft nobody saw still makes the street suspicious.
- **Make the crowd notice.** Passersby glance at the player, step aside, and mutter about the bounty on the player's head.

All of it costs nothing per tick while nothing changes, and a 2,000-agent market still saves in a few hundred bytes (§15).

## 2. Non-goals

| Deferred | Owner |
| --- | --- |
| Agents as entities, or a simulated tier between the formula and full NPCs | Not planned (§4). Anything that needs a mind becomes an NPC. |
| Passersby holding grudges or remembering the player | Not planned. A promoted NPC can; an agent never does. |
| Crowds crossing maps as crowds | Not planned. Residents (Phase 21) cross maps. Crowd hours plus doors give the look of people coming and going. |
| Traffic: carts and vehicles on roads | Phase 26, on the lane seam (§3). |
| NPCs against NPCs: gang crowds fighting each other; pickpockets robbing passersby | Phase 29 (D224). Mobs target the party now; the shape is keyed for other targets (§9.6). |
| Agents colliding with each other or with entities | Not planned (Phase 21). Step-aside is display-only (§11.2). |
| Pathfinding per agent | Never. Routes are built per lane (§6.3). |

## 3. Considering future phases: the seams

| Phase | Needs | Seam here | That phase adds |
| --- | --- | --- | --- |
| 26 Traversal | Carts, traffic, mounted crowds | Lanes are built over a cell filter, by default every walkable cell. An agent's look and gait are only an animation set moving along a lane. | Road filters, vehicle animation sets, a `stop` directive at crossings |
| 27 Weather | People sheltering from rain; markets thinning out | Routines take `when` (§6.4). `gather` targets anchors by tag (`shelter`). Spawner density already takes `when`. | `is-raining` and the other weather conditions |
| 28 Economy | Shoppers that drive demand; queues at stalls | Queue routines at stall anchors; `crowd-directive-active` | Demand from queues |
| 29 NPC Crime & Faction Wars | Faction crowds, gangs among them, fighting each other; pickpockets; reinforcements stepping out of crowds | Outbreaks keyed by target, the party now (§9.6); temporary promotion; vacancies | Targets other than the party; response waves drawn from crowds |
| 33 Localization | Remarks and barks | All text authored | Locales |
| 39 Mobile & Touch | Fewer agents drawn | Draw caps and ambient reactions are client settings | Lower caps |
| 24 Perk Trees (built) | "Inconspicuous": passersby notice you less | The `crowd.witness-range` modifier key (§10.2) | — |

---

## 4. The central design decision: the crowd stays a formula

Phase 21 made a crowd free by making it a function, not a simulation. Every script E wants could break that: a speech pulls people off their lanes, a riot needs fighters, a witness needs eyes. **This phase keeps the formula, and adds only two things:**

1. **Directives.** Anything a script does to a crowd is a timed record in a per-map log: who it claimed, when it started, and when it ended. The formula reads the log. Positions stay exact at any tick, for the renderer and for promotion, with no per-tick stepping.
2. **Stepping out.** Anyone who needs a mind becomes a real NPC: to fight, to report, to approach the player, or because the player clicked them. Mobs, witnesses and strangers are ordinary NPCs from that moment, with ordinary brains, and they return to the crowd when their job ends.

**How a passerby is drawn.** `position(crowd, index, tick)` is evaluated in this order:

| Step | Question | § |
| --- | --- | --- |
| 1 | Has this index stepped out as an NPC, or died and not yet been replaced? Then it is absent. | §8 |
| 2 | Who is it? The template and look come from the seed, the index and its generation. | §8.4 |
| 3 | Where does it live right now? Its home lanes, its away lanes, or a route between them (commutes). | §7 |
| 4 | Is it present? Density from hours, `when`, the density variable and `density` directives. Appearing and vanishing happen only at region edges and crowd doors. | Phase 21 §8.3; §6.2 |
| 5 | Where is it on its lane? `phase + speed × tick`, folded back at the edges of `avoid` areas. | §6.2 |
| 6 | Is a directive using it? Then its position comes from that directive's route, or from its walk back to its lane after the directive ends. | §6 |
| 7 | *Client only:* glance and step-aside offsets. | §11 |

**What this rejects:**
- **Agents as lightweight entities.** A typed array of a few thousand agents needs stepping, collision rules and saves. It costs the tick something every frame, forever, to serve moments that happen a few times an hour.
- **A middle tier of "reactive agents" with a little state.** It is a second simulation with its own bugs at its borders, and still not enough of a mind for fighting or reporting. Those need a full NPC, which promotion already gives.
- **Pathfinding per agent.** A gather drawing 80 people would make 80 path requests, and they would differ between client and runtime. Routes per lane are shared by every agent on the lane and are rebuilt identically on load.

---

## 5. Templates and spawners: what is added

```ts
interface CrowdTemplate {                    // Phase 21 §8.2, extended; at most 16 per crowd (NEW cap)
  // ...animSetId, archetypeId?, remarks?, speakerName?, weight (Phase 21)
  tags?: string[];                           // NEW: 'pickpocket', 'child', 'gang', read by filters (§6.1)
  reports?: boolean;                         // NEW: may witness and report crimes (§10); default true
  mobRole?: 'fight' | 'flee';                // NEW: in an outbreak (§9); default 'fight' when it has an archetype
  reactions?: { glance: boolean; stepAside: boolean };   // NEW: §11.2; default both true
}
// Remarks gain `on` and `when` (§11.1).

interface CrowdSpawnerDef {                  // Phase 21 §8.2, extended
  // ...id, name, regionId, count, templates, hours?, when?, densityVariable?, scatterOnViolence, speed
  routines?: CrowdRoutine[];                 // NEW: standing directives by the clock (§6.4); at most 4
  commutes?: CrowdCommute[];                 // NEW: §7; at most 2
  mob?: MobDef;                              // NEW: §9
  refillHours: number | null;                // NEW: game hours before a dead passerby is replaced (§8.4); default 24; null: never
}
```

- **Faction comes from the archetype** (§0.3 #4). A template without an archetype has no faction. It never fights, reports or steps out. It flees in an outbreak and can still be scenery or carry remarks.
- **`reports` and `mobRole`** matter only for templates with an archetype; setting them on one without is a validation error.

---

## 6. Directives (25A)

### 6.1 The record and its claims

```ts
type CrowdDirective =
  | { kind: 'scatter'; at: CrowdTarget; radius: number; durationMs: number }      // Phase 21 §8.6, folded in
  | { kind: 'gather'; at: CrowdTarget; radius: number; clip?: Id<'clip'>; maxTravelMs?: number }
  | { kind: 'avoid'; area: CrowdArea }
  | { kind: 'follow'; leader: EntityMatch; spacingMs: number; maxFollowers: number }
  | { kind: 'queue'; anchorId: Id<'anchor'>; serviceMs: number; maxLength: number; loop: boolean }
  | { kind: 'density'; value: number; rampMs: number };                           // clear a district: 0

type CrowdTarget = { anchorId: Id<'anchor'> } | { anchorTag: string } | { entity: EntityMatch } | { cell: number };
type CrowdArea   = { regionId: Id<'region'> } | { at: CrowdTarget; radius: number };

interface CrowdFilter {
  templateTags?: string[];                   // any of them
  factionId?: Id<'faction'>;                 // the template archetype's faction
  share?: number;                            // 0..1, picked by a hash of the index and the directive's key; default 1
  within?: CrowdArea;                        // where they are when the directive starts
}
```

**Resolution.**
- **Targets resolve once, at the start.** An entity target means the entity's position at the start tick. An anchor tag means the nearest anchor with that tag to the crowd region's center, ties by anchor order.

**Claims: each agent follows at most one directive at a time.**
- **Who a directive claims.** When it starts, a directive claims the agents its filter matches that are present, on a lane, and not already claimed. Agents in transit on a commute route are not on a lane, so they are skipped.
- **The claim set is stored** with the record: 256 bits per crowd. A claim never depends on history the log has dropped (§14).
- **`scatter` preempts.** It claims every present agent in its radius, ending their other claims. They return to their lanes after the scatter, not to the gather they left.
- **`avoid` and `density` claim nobody.** They change lanes and presence for everyone (§6.2). Starting an `avoid` ends every claim whose route crosses its area.
- **Stepping out ends a claim** (§8).
- **Lookup.** Each crowd keeps a `claimOf` array (256 entries) naming each agent's directive, rebuilt from the log on load. The formula looks a claim up in O(1).

**Keys and lifetime.**
- **Each directive has a key, unique on its map.** Starting a key that is already active ends the old one first.
- **It ends** after `durationMs`, at `end-crowd-directive`, or at its routine's end hour.
- **Records stay in the log** until every agent they claimed is back on its lane, then they are dropped.
- **Limits.** At most 16 records per map, and at most 4 of them active follows. When the log is full, the oldest finished scatter is dropped. Failing that, the new directive is refused with a diagnostic, as is a fifth follow.

### 6.2 The kinds

| Kind | What claimed agents do | Ends | Back to the lane |
| --- | --- | --- | --- |
| **`scatter`** | Phase 21 §8.6, unchanged: they move away from the point, along their lane or off it | After `durationMs` | Phase 21's rule |
| **`gather`** | Walk to the target and stand in a slot around it, facing it, playing `clip` (cheer, listen, kneel). Slots fill a disk of `radius` over walkable cells, nearest first, in claim order. Agents more than `maxTravelMs` away (default 60 s) are not claimed. | Duration, key, routine | Walk back (§6.3) |
| **`avoid`** | Not a claim. Every lane is cut where it crosses the area, and agents walk back and forth on the part they are on, turning at the edge. Agents inside at the start walk out to the nearer edge at 1.5× speed. A lane wholly inside hides its agents at its nearest appear point. New routes treat the area as closed. | Duration, key | They carry on from where they are |
| **`follow`** | Walk to the leader's position at the start, then trail it as a column, each `spacingMs` behind the one before, along the path the leader walked (§6.3). At most `maxFollowers` (≤ 24), nearest first. | Duration, key, the leader dying, despawning or leaving the map | Linger, then return once no party member has seen them for 5 s (§6.3) |
| **`queue`** | Line up behind the anchor, opposite its facing, 0.8 hex apart, at most `maxLength` (≤ 12). The head is served for `serviceMs`, and then everyone moves up one place. With `loop`, the claimed agents take turns for as long as it runs, in a fixed order; without it, each is served once. | Duration, key, routine, or everyone served | Walk back (§6.3) |
| **`density`** | Not a claim. Multiplies the crowd's density by `value`, ramping over `rampMs`. Agents leave and arrive only at edges and doors (Phase 21 §8.3). | Duration, key | Density ramps back over `rampMs` |

**How a queue's timing is set.**
- Service slot *j* reaches the head at H_j = start + j × `serviceMs`.
- The agent serving slot *j* leaves its lane early enough to reach the back of the line (`maxLength` − 1) places before H_j. It then moves up one place every `serviceMs`, is served at the head, and walks back.
- With `loop`, slot *j* is served by the claimed agent at *j* modulo their count, in a fixed order hashed from the key.
- An agent who is absent when its turn comes (density, hours) leaves its slot empty, so the line thins at closing time on its own.

### 6.3 Routes in and out

**Into a directive** (`gather`, `queue`, `follow`): routes are built per lane, never per agent.
- **When the directive starts,** every lane of a claimed crowd with a point within reach of the target gets one **spoke**: an F path from the lane's nearest point (its **junction**) to the target. That is at most 32 path requests, at 4 per tick.
- **Claimed agents** walk along their lane to its junction, then down the spoke to their place.
- **Spokes are derived, not saved.** They are rebuilt identically on load, in the same order, inside the load fade.
- **A spoke that would cross an active `avoid` area is dropped.** That lane's agents are not claimed.
- **Movement starts once all the spokes are built,** at most 8 ticks after the start tick, so its timing is the same in every replay.

**Back to the lane** (`gather`, `queue`):
- **Path.** When its part ends, the agent walks back up its spoke to its junction.
- **Catching up.** Its lane spot has moved on while it was away. It walks along the lane at up to 1.5× its speed until it catches up with that spot, or until it passes an edge or crowd door, where it snaps to its spot out of view.
- **The catch-up is closed-form.** No phase shift is stored, and nothing about the agent is saved.

**Follow** works differently, because the leader is an entity whose path nobody can know in advance:
- **The leader's trail is recorded:** one point every 0.5 s in a ring of 128 (64 s), saved with the current map.
- **Follower *k*** walks to the trail's first point, then stands at the trail point from `D_k` earlier. `D_k` is its arrival delay, kept at least `spacingMs` behind the follower ahead of it, and at most 60 s. An agent who could not keep within 60 s is not claimed.
- **Followers keep the leader's pace.** If the leader runs, they run.
- **At the end, followers are far from their lanes**, with no path back that the formula can know. Each lingers with an idle clip. Once no party member has seen it for 5 s, the runtime records the tick it returns, and from then on it is absent until its lane spot next passes an appear point.
- **Follow directives end at `leaveMap()`,** because the leader stops being simulated.

### 6.4 Routines: directives by the clock

```ts
interface CrowdRoutine {
  key: string;                               // unique within the spawner
  directive: CrowdDirective;                 // gather, avoid, queue or density; not scatter or follow
  who?: CrowdFilter;
  hours: { from: number; to: number };       // minutes of the day (Phase 16); may wrap past midnight
  days?: string[];                           // Phase 16 day names; absent: every day
  when?: Condition[];                        // stable conditions (Phase 24 §5.4), re-checked hourly
}
```

- **Started and ended by the clock.** The crowd system starts a routine at `from` and ends it at `to`. There are no triggers to author, and routines suit the common case: a queue every morning, a crier at noon, a curfew.
- **Catch-up.** Entering a map, loading, or `skipTime` into the middle of a routine starts it as if at that day's `from` tick. Because the formula is closed-form, the queue is mid-flow and the gathered crowd is already standing there.
- **Saved once started.** A started routine keeps its claim set like any directive (§14), so a reload never re-picks who is in the queue.

### 6.5 Vocabulary

```ts
// Actions
| { type: 'start-crowd-directive'; key: string; crowds?: Id<'crowd'>[]; who?: CrowdFilter;
    directive: CrowdDirective; durationMs?: number }     // crowds absent: every crowd on the current map
| { type: 'end-crowd-directive'; key: string }
// Phase 21's `crowd-scatter` stays, as sugar for a scatter directive.

// Conditions
| { type: 'crowd-directive-active'; key: string }

// Events
| { type: 'crowd-directive-started' | 'crowd-directive-ended'; key?: string }
```

---

## 7. Commutes (25A)

```ts
interface CrowdCommute {
  regionId: Id<'region'>;                    // where they go, on the same map
  share: number;                             // of the crowd's agents; chosen by a hash, so the same people commute daily
  from: number; to: number;                  // minutes of the day they are away (Phase 16)
  spreadMin: number;                         // departures spread over this many minutes; default 60
}
```

**At map load:**
- **Away lanes.** The away region gets lanes of its own for the commuters, built like Phase 21's lanes.
- **Routes.** Each home lane gets one **route**: an F path from its point nearest the away region to the nearest away lane. Routes come back the same way.
- **Commuters.** An agent commutes if its hash falls under the commute's `share`. With two commutes, the first one an agent qualifies for wins, so they never overlap.

**During the day:**
1. **Leaving.** Each commuter leaves at its own minute in `[from, from + spreadMin)`, picked by hash. It walks its home lane to the route's start, takes the route, and joins the away lane at the route's end.
2. **Away.** It loops the away lane.
3. **Coming back** at its own minute after `to`: away lane to the route's end, the route back, then the catch-up rule (§6.3) on its home lane.

**What commutes do not change:**
- **Cost.** It is all closed-form, so commutes cost nothing per tick and save nothing.
- **Density.** The crowd's hours and `when` still apply to its commuters wherever they are.
- **Commuting between maps** needs nothing new. Give each map's crowd matching `hours` and a crowd door at the portal (Phase 21 §8.3), and people appear to leave one map and arrive on the other.

---

## 8. Scripted promotion (25A)

### 8.1 Promoting by script

```ts
| { type: 'promote-crowd';
    near: EntityMatch | { anchorId: Id<'anchor'> }; radius: number;
    crowds?: Id<'crowd'>[]; who?: CrowdFilter; count: number;      // count ≤ 8
    mode: 'lasting' | 'temporary';
    tag?: string;                                                  // added to each promoted NPC
    approach?: { dialogueId?: Id<'dialogue'>; giveUpMs?: number } }  // §8.3
| { type: 'return-to-crowd'; who: EntityMatch }

// Event
| { type: 'crowd-agent-promoted'; crowdId?: Id<'crowd'>; tag?: string }   // subject: the new NPC
```

- **Who is picked.** The nearest present agents within `radius` whose template has an archetype, matching `who`, and that have not stepped out. Up to `count`, nearest first, with ties broken by crowd order, then index.
- **How each one steps out.** As Phase 21 §8.4 does it: at the formula's exact position, with the same idempotence, and ending any claim it held. Then the `tag` is added, and `crowd-agent-promoted` is raised with the NPC as subject.
- **When nobody qualifies,** nothing happens, with a diagnostic in playtest.
- **The player's click is unchanged.** It is still Phase 21's lasting promotion.

### 8.2 Lasting and temporary

| | Lasting (Phase 21) | Temporary (NEW) |
| --- | --- | --- |
| Made by | The player's click; `promote-crowd { mode: 'lasting' }` | Mobs (§9), reporters (§10), `promote-crowd { mode: 'temporary' }` |
| Saved | In the map's delta, kept across visits | With the current map only; dismissed before `leaveMap()`, as Phase 23 dismisses responders |
| Cap | 32 per map (Phase 21) | 24 per map |
| Back to the crowd | Phase 21's rule: the oldest one that nothing holds, when the cap is passed, on load | **When its job ends** (outbreak over, report filed or cancelled, approach done) or at `return-to-crowd` |

**How a temporary NPC returns:**
- It stops fighting, the way Phase 23's disengaging responders do.
- It walks away from the party with F's `flee` behavior.
- It despawns once no party member has seen it for 5 s.
- Its index then counts as present again, and it reappears on its lane by the normal appear rule.

**Engaging it makes it lasting.** If the player talks to or trades with a temporary NPC, it becomes lasting, so a witness the player chatted with is still there next visit.

### 8.3 Approach: a stranger walks up

`approach` gives the promoted NPC an `approach` brain:
1. It walks to the protagonist.
2. Within 2 hexes it starts the dialogue (Phase 23's `start-dialogue`).
3. It gives up after `giveUpMs` (default 30,000) if it cannot reach the protagonist.

A temporary approacher returns to the crowd after the dialogue or the give-up.

**One behavior, not two.** Phase 23's `apprehend` already walks to the protagonist, barks, and starts a dialogue at 2 hexes. This phase generalizes it into an F behavior used by enforcers, strangers and runners (§10.3), and `apprehend` becomes its law preset (amendment, §21):

```ts
| { kind: 'approach'; withinHexes: number; bark?: { sound: SoundRef; subtitle?: string }; onArrive: Action[] }
// The brain swap that sets this behavior also sets its target: the protagonist, an entity, or an anchor.
```

### 8.4 Deaths, vacancies and new faces

When a promoted crowd NPC dies, lasting or temporary:
1. **Vacant.** Its index becomes vacant: absent from the crowd.
2. **Refilled.** After `refillHours` game hours (default 24; `null` never refills; `skipTime` counts), the index returns as a **new person**. Its generation goes up by one, and its template and look are re-rolled from the seed, the index and the generation.
3. **Keyed apart.** Its placement key carries the generation: `crowd:<crowdId>:<index>` for generation 0 (Phase 21's key, unchanged), `crowd:<crowdId>:<index>:<generation>` after. The new person never inherits the dead one's saved state, and the corpse follows F's rules untouched.

**Why it matters.** Without this, killing a market crowd one by one would empty it forever, or bring the dead back walking. Mobs make it a real case (§9).

**Saved:** a vacancy list and the generations per crowd, in the map's delta, at most 256 entries per crowd (§14).

---

## 9. Mobs: aligned crowds turn hostile (25B)

### 9.1 When an outbreak starts

```ts
interface MobDef {                           // CrowdSpawnerDef.mob — NEW
  maxAlive: number;                          // fighters from this crowd at once; default 6, at most 16
  pool?: number;                             // fighters per outbreak; absent: until its fighters run out
  reachHexes: number;                        // agents this close to a party member may step in; default 12
  stepInMs: number;                          // one fighter steps in per interval; default 1,500
  calmMs: number;                            // ends after this long with no hostile party member in reach; default 20,000
  others: 'flee' | 'stay';                   // the rest of the crowd; default 'flee'
}
```

**Hostility has one owner, the resolver.** Every 0.5 s, for each crowd on the current map that has `mob`:
1. **Is the faction hostile?** For each faction among its fighting templates (at most 16), ask Phase 19's resolver at faction level: is it hostile to a party member? That covers the grid, cells owned by standing bands, `set-relation`, Phase 23's wanted state, and Phase 23's disguises (a disguised party member is not mobbed by the faction it is dressed as). The grudge layer is skipped, since agents hold none. This is a new resolver entry point, `factionStance(factionId, entity)`, with the same layers and the same answers (amendment, §21).
2. **Is anyone in reach?** Only if a faction is hostile, check whether a present agent of that faction is within `reachHexes` of that party member.
3. **If both,** an outbreak starts, and `crowd-mob-started` is raised.

**Scripts make mobs by making factions hostile.** `change-standing`, `set-relation`, or a crime that raises heat are all a script needs. There is no "start mob" action, which would be a second switch that could disagree with the resolver.

### 9.2 Stepping in

- **Who steps in, and when.** Every `stepInMs`, while this crowd's fighters alive are fewer than `maxAlive` and the `pool` is not spent, one fighter steps in. It is the nearest present agent whose template's `mobRole` is `fight` and whose faction is hostile to a party member within reach. Ties are broken by index.
- **It steps out as a temporary NPC,** at its exact position, tagged `mob:<crowdId>`.
- **It fights because it is hostile,** through the resolver. No marker makes it so; its brain's acquisition does the rest.
- **Running dry.** Fallen fighters free their places, so new ones step in until the pool is spent or no aligned agent is left in reach. Dead fighters leave vacancies (§8.4), so a gang beaten tonight is thinner until the crowd refills.

### 9.3 Everyone else

With `others: 'flee'`, an outbreak starts two directives keyed `mob:<crowdId>`:
- **A scatter** at the protagonist's position, for the burst of panic.
- **An `avoid` circle** of `reachHexes` around that position, which keeps passersby out while the fight lasts. The circle is re-centered when the protagonist moves more than half the reach.

Templates with `mobRole: 'flee'`, templates without an archetype, and agents of other factions all leave with it. With `stay`, they watch.

### 9.4 When it ends

**What ends an outbreak:**
- no hostile party member has been within reach for `calmMs`;
- the factions are no longer hostile;
- the player leaves the map.

**What follows:**
- `crowd-mob-ended` is raised.
- Surviving fighters return to the crowd by the temporary rule (§8.2).
- Its directives end.
- An unspent `pool` resets for the next outbreak.

### 9.5 The rules that already apply

- **Self-defense is free.** Fighting hostile fighters costs no standing (Phase 19 §7.4) and is no crime.
- **Companions** count as party members for reach, as in Phase 23.
- **Phase 23's responders** still spawn out of sight. A gang can come from the crowd and from its spawn regions at once, and both count toward the fight.

### 9.6 The Phase 29 seam

An outbreak's target set is the party today. It is stored keyed by target, so Phase 29 can add NPC factions as targets for faction wars without reshaping the save or the step-in rules.

---

## 10. Passersby who witness (25B)

### 10.1 Where they fit: entities, then the crowd, then suspicion

For a crime by the party (Phase 23 §5.4), the witness order becomes:
1. **Entity witnesses**, Phase 23 §6.1, unchanged. A member of the law files at once; anyone else calls.
2. **NEW: passersby,** only if no entity witness filed or called (§10.2).
3. **Nobody saw it.** Inside a watched region, suspicion rises and the crime waits as a pending crime (Phase 23 §6.3, §6.4). E kept both (D227).

### 10.2 Who can see

**The search:**
- **Which crowds.** Those on the current map whose region comes within sight range of the act.
- **Which agents.** Present agents whose template `reports` and whose archetype is eligible under Phase 23 §6.1: a member of the law, one of its `reporters`, or, for theft and trespass, a member of the owning faction.
- **Excluded:** agents whose faction is hostile to the party. They fight; they don't report.
- **Range.** The archetype's sight range, multiplied by the offender's `crowd.witness-range` modifier: a Phase 24 modifier key registered by this phase, for perks such as "Inconspicuous".
- **Tests.** Nearest first, at most 8 F `canSee` tests from the agent's position to the offender, with ties broken by crowd order, then index.

**The first agent that passes reports:**
- **A member of the law** files at once, as an entity member would. It barks the law's bark and does not step out.
- **Anyone else** steps out as a temporary NPC at its exact position and reports, as its law chooses (§10.3).

### 10.3 Call or run, per law

```ts
interface LawDef {
  // ...Phase 23 §7.1
  report: {
    // ...callMs, cooldownMs, bark (Phase 23)
    crowd?: {                                // NEW
      mode: 'call' | 'run';                  // default 'call' (E)
      pointTag: string;                      // anchors to run to; default 'report-point'
      runGiveUpMs: number;                   // default 60,000
    };
  };
}
```

| Mode | What the reporter does | Counterplay |
| --- | --- | --- |
| **`call`** | Phase 23 §6.2's call where it stands: it turns away from the offender, a call icon shows, it barks, and the crime is filed after `callMs` | Silence it before the call completes |
| **`run`** | It runs to whichever is nearer in straight line, ties by index: the nearest member of the law on the map, or the nearest anchor tagged `pointTag`. It uses the `approach` behavior (§8.3). Within 1.5 hexes, it barks and files. With no target, or after `runGiveUpMs`, it calls where it stands instead. | Catch it: brains cannot sprint (Phase 22 §5.2), so a sprinting player can. Or silence it, or talk to it. |

**The rules both modes share:**
- **Phase 23's limits.** One reporter per crime. At most 16 calls and runs in flight in total. The same cooldown.
- **Silencing.** Killing or incapacitating the reporter before it files ends the report, as in Phase 23. Silencing is itself a crime that anyone else may see.
- **Talking pauses it (NEW).** While the reporter is in dialogue with the player, the call or run pauses. A bribe, a threat or a Persuade check can then run `cancel-report`. The same holds for Phase 23's entity callers, so every caller follows one rule (Q4, D229).

```ts
| { type: 'cancel-report'; who: EntityMatch }   // NEW: ends a call or run without filing; for entity callers too
```

- **Afterward.** Filed or cancelled, the reporter returns to the crowd by the temporary rule (§8.2).
- **Saved.** Calls and runs in flight are saved with the current map, as Phase 23 saves calls.

### 10.4 Standing harm (Q1, D229)

Phase 19 charges standing only when a member of the victim's faction witnesses the harm. E's call:
- **Passersby count as witnesses for this too:** agents of the victim's faction, by the same search (§10.2), after Phase 19's entity candidates.
- **They do not step out.** Standing is lost when they see the harm, as with entity witnesses. Stabbing a villager in a crowd of villagers costs standing with the villagers.

---

## 11. Ambient reactions (25C)

**Everything here is display-only (L1).** No events, no state, and replays do not change. The character reacted to is the one the player controls (Phase 22).

### 11.1 Remarks that fit the moment

```ts
remarks?: {                                  // Phase 21 §8.5, extended
  text: string; voice?: SoundRef;            // Phase 21
  on?: 'click' | 'near' | 'both';            // NEW: default 'click', Phase 21's behavior
  when?: Condition[];                        // NEW: stable conditions only (Phase 24 §5.4)
}[];
```

- **Which lines are eligible.** `when` reads bounty (Phase 12 `variable` on `bounty_<faction>`), standing bands (Phase 19), the clock, heat, and equipment conditions where Phases 7 and 8 define them.
- **When eligibility is checked.** The runtime evaluates each template's remark conditions at most once a second. It reads and changes nothing, and passes the client a list of eligible remarks. "That's the one the Watch is after!" plays only while there is a bounty.
- **Near remarks.**
  - **When.** The controlled character passes within `nearHexes` of an agent that has an eligible `near` remark.
  - **How often.** Each pass has a `nearChance` of a remark, with a cooldown per agent and a minimum interval across the whole crowd.
  - **How it shows.** The remark appears as Phase 21's 3-second bubble with its voice and caption.
  - **Randomness** comes from the client's random source.
- **Clicks** are unchanged, with the new `when` filter.

### 11.2 Glance and step aside

| Reaction | What the client draws | Limit |
| --- | --- | --- |
| **Glance** | Agents within 3 hexes face the controlled character for 1.5 s | Once per agent per 20 s |
| **Step aside** | An agent about to pass within 0.75 hex of the controlled character drifts up to 0.35 hex sideways, eased over 300 ms | While close |

**Turning them off.** Templates can turn either off with `reactions`. Players can turn both off in Options, and Phase 39 lowers them on phones.

**Promotion stays exact.** The NPC spawns at the formula's position. The client draws it starting from where the agent was drawn and blends to the entity over 150 ms, so a sidestepping passerby that gets clicked doesn't jump (amendment to Phase 21's signature test, §21).

### 11.3 Settings

```ts
interface CrowdSettings {                    // ProjectSettings.crowds — NEW
  nearHexes: number;                         // default 2.5
  nearChance: number;                        // default 0.25
  nearCooldownMs: number;                    // per agent; default 60,000
  nearGlobalMs: number;                      // across the crowd; default 8,000
}
```

---

## 12. Vocabulary summary

| Kind | Added |
| --- | --- |
| Actions | `start-crowd-directive`, `end-crowd-directive`, `promote-crowd`, `return-to-crowd`, `cancel-report` |
| Conditions | `crowd-directive-active { key }`, `crowd-mob-active { crowdId?; factionId? }` |
| Events | `crowd-directive-started`, `crowd-directive-ended`, `crowd-agent-promoted`, `crowd-mob-started`, `crowd-mob-ended` (each with `crowdId?`; mobs with `factionId?`) |
| F behavior | `approach`, which generalizes Phase 23's `apprehend` |
| Modifier key | `crowd.witness-range` (Phase 24 §7.3) |
| Kept | Phase 21's `crowd-scatter`, `promote-crowd-agent` (the click's command) |

## 13. Editor and playtest

**The crowd tool gains:**
- tags, `reports`, `mobRole` and reactions on templates;
- `on` and `when` on remarks;
- routines, commutes, a mob and `refillHours` on spawners.

**Previews.**
- **A time scrubber** over a routine's hours shows the claimed agents tinted, the spokes, the slots and the line. A commute shows its routes and away lanes.
- **Anchors tagged `report-point`** draw a small flag.

**The playtest overlay** shows:
- claims, tinted by directive;
- spokes, `avoid` areas and follow trails;
- mob reach rings, with each outbreak's fighters alive and pool left;
- the witness tests of the last crime: which agents were tested, who saw, who reported.

## 14. Save

| What | Where |
| --- | --- |
| Directive records (scripted and started routines): key, kind, parameters, ticks, claim sets | The map's delta; at most 16 |
| Follow trails; follow return ticks | The current map's full state; follows end at `leaveMap()` |
| Lasting promotions | The map's delta (Phase 21) |
| Temporary promotions, outbreaks, calls and runs in flight | The current map's full state; dismissed before `leaveMap()` |
| Vacancies and generations | The map's delta; at most 256 per crowd |
| Lanes, away lanes, routes, spokes, folds, `claimOf`, remark eligibility | Not saved: derived |

**Older saves.**
- **Phase 21's scatter ring** in an older save loads into the log as scatter records.
- **A save without the new blocks** loads with no directives, no vacancies, and routines started by the clock.
- There is no version bump.

## 15. Resource budgets

| Item | Budget |
| --- | --- |
| Crowd cost per tick with nothing changing | **0**, as in Phase 21 |
| Starting a directive | Claims: one evaluation per agent of the claimed crowds, at most 256 each. Spokes: at most 32 path requests, 4 per tick. `avoid`: one pass over at most 32 lanes × 64 points. |
| Directives | At most 16 per map; one claim per agent; the `claimOf` lookup is O(1); at most 4 `avoid` areas fold a lane |
| Drawing | Phase 21's limit of at most 512 agents and 0.5 ms per frame holds, directives and ambient reactions included |
| Commutes | Routes built at load: at most 32 per commute at 4 per tick; at most 1,024 lanes per map, home and away |
| Mob checks | Every 0.5 s per crowd with `mob`: at most 16 faction lookups; agent scans only while a faction is hostile, at most 256 evaluations |
| Fighters | At most 16 per crowd; temporary NPCs at most 24 per map, apart from Phase 23's 24 responders |
| Witness search | Per crime: at most 1,024 evaluations and 8 `canSee` tests |
| Follow trails | One point per 0.5 s; a ring of 128 per follow; at most 4 follows per map |
| Remark eligibility | At most once a second per template, at most 16 templates per crowd |
| Save | Directive records ≈ 16 × (parameters + 32 B per crowd claimed); vacancies only for the dead |

**The bench.** One scene must stay within F's 4 ms tick, with no new per-tick allocation, and draw within 0.5 ms. It holds:
- 2,000 agents across 8 crowds;
- a queue, a gather, an `avoid` and a commute all running;
- an outbreak with 16 fighters beside 24 responders;
- a crime that runs the passerby witness search.

## 16. Validation and lint

**Errors:**
- **Counts:**
  - more than 16 templates per crowd, 4 routines per spawner, or 2 commutes per spawner;
  - mob `maxAlive` > 16;
  - `promote-crowd` `count` > 8;
  - follow `maxFollowers` > 24;
  - queue `maxLength` outside 1..12, or `serviceMs` < 1,000.
- **Values:**
  - `share` outside 0..1;
  - a non-positive `radius` or `reachHexes`;
  - commute or routine minutes outside 0..1440.
- **References:**
  - a region, anchor or crowd not on the map;
  - a routine using `scatter` or `follow`.
- **Templates:**
  - `mobRole` or `reports` set on a template with no archetype;
  - a remark `when` with a condition that is not stable.
- **Keys:**
  - routine keys repeated within a spawner;
  - a key starting with the reserved `mob:`.

**Lint:**
- A `gather` or `queue` target beyond reach of every lane.
- A queue line over unwalkable cells.
- A mob on a crowd with no fighting template.
- A commute region with no walkable cells.
- A law in `run` mode whose territory has neither `report-point` anchors nor placed members.
- An `avoid` area that swallows a lane with no appear point.
- A crowd with a mob and `refillHours: null`, which can be emptied for good. A suggestion, not a warning.

## 17. Emberfall

The fixture gains:
- **The market crowd** (Phase 21's 120 agents) gets:
  - a commute from a new cottages region at dawn, back at dusk (share 0.4);
  - a queue routine at the bakery counter anchor, 8:00–12:00;
  - a gather routine at a new Town Crier anchor, 12:00–12:30, with a cheer clip;
  - a template tagged `pickpocket`, used by a test trigger that promotes one with `approach`.
- **Villagers report** with `call`. A sixth project file uses `run`, with a `report-point` anchor at the guard post.
- **The docks crowd** on the second map, in the gang's region (Phase 23): 60 agents. Half are gang templates with a mob (`maxAlive` 6, `pool` 12); half are dockworkers who flee.
- **A procession:** the crier walks a patrol at 12:30, and a follow directive trails 12 agents behind him.
- **A fire:** a trigger starts an `avoid` circle around the well.

## 18. Build order

| Chunk | Contents | Seam |
| --- | --- | --- |
| **25A Directives, commutes and scripted promotion** | Template tags; the evaluation order; claims and the directive log with scatter folded in; `gather`, `avoid`, `queue`, `density`, `follow` and trails; spokes and the walk back; routines; commutes, away lanes and routes; `promote-crowd`, lasting and temporary, `approach`, `return-to-crowd`; vacancies and generations; the vocabulary; editor previews and the overlay; tests | Crowds live by script |
| **25B Mobs and witnesses** | `factionStance` in the resolver; outbreaks, stepping in, fleeing, the return; passerby witnesses; `call` and `run`; `cancel-report`; pausing in dialogue, for every caller; passersby witnessing standing harm; `crowd.witness-range`; tests | Crowds take sides |
| **25C Ambient reactions** | Remark `on` and `when`; near remarks; glance; step aside; the promotion blend; settings and Options; tests | Crowds notice you |

Each chunk passes F §9.6's gates.

## 19. Testing

### 19.1 ★ Signature tests

1. **★ Scripts bend the crowd, still for free** (A). A replay of an Emberfall market day:
   - **Commute.** At dawn the commuters walk the routes, and at dusk they walk back.
   - **Queue.** It forms at 8:00 and moves up one place every `serviceMs`.
   - **Gather.** The crier's gather fills its slots at noon, and the crowd walks back afterward.
   - **Avoid.** The fire's `avoid` circle empties and stays empty.
   - **Exact promotion.** Every promotion lands where the agent was drawn.
   - **Saving.** A save in the middle of the queue reloads to identical positions, and the whole day reproduces the same state hash.
   - **Cost.** Crowd tick cost is 0 outside directive starts, and the save grows by the directive records only.
2. **★ The docks turn on you** (B). Standing with the gang drops to Hostile:
   - **Start.** Within 0.5 s an outbreak starts. Gang agents within 12 hexes step out one every 1.5 s, up to 6 alive, and the dockworkers flee and stay out.
   - **Replacements.** Each fighter killed is replaced until the pool of 12 is spent.
   - **Calm.** Leaving reach for 20 s ends it. The survivors walk off and vanish only once unseen, and their indices are back on their lanes.
   - **New faces.** The dead indices stay vacant for 24 game hours, then return as new people with new placement keys.
   - **Disguise.** Wearing the gang's disguise (Phase 23) prevents the outbreak.
3. **★ The witness** (B). No entity sees a theft in the market; a villager passerby does:
   - **`call`:** it steps out and calls. Killing it before `callMs` stops the report, and the killing is reported if seen.
   - **`run`:** it runs to the guard post. Catching it and choosing a dialogue line that runs `cancel-report` stops it; reaching the post files the theft.
   - **Nobody in sight:** the theft raises the market's suspicion instead.
   - **Perk:** with the `crowd.witness-range` perk at 0.5, a passerby at 0.75 of its range does not see.
  - **Standing:** stabbing a villager NPC seen only by villager passersby costs standing with the villagers, and nobody steps out.
4. **★ Nobody pays for it** (A–C). The bench (§15), and a replay with all of the above in which every ambient reaction plays and the state hash is identical with reactions on and off.

### 19.2 Behavior tests

- **Claims:**
  - one per agent; `scatter` preempts and its agents return to their lanes, not to the gather;
  - an `avoid` ends claims whose spokes cross it;
  - stepping out ends a claim;
  - restarting a key ends the old directive first.
- **The log:** records dropped only after every claimed agent is back; the 16-record cap drops the oldest finished scatter, then refuses.
- **Spokes:** built at 4 per tick; movement starts once all are built; rebuilt identically on load.
- **The walk back:** catch-up at 1.5× speed; the snap happens only at edges and doors.
- **Follow:** spacing and the 60 s limit; ending on the leader's death and at `leaveMap()`; followers return only once unseen.
- **Queue:**
  - `loop` and one-shot;
  - empty turns when an agent is absent;
  - catch-up on load in the middle of a routine.
- **Routines:**
  - `days` and `when`;
  - wrapping past midnight;
  - `skipTime` across the start.
- **Commutes:** the same agents daily; departures spread; two commutes never overlap; density still applies away.
- **Promotion:**
  - nearest first with ties;
  - the tag and the event's subject;
  - the temporary cap;
  - a temporary NPC the player talks to becomes lasting;
  - `approach` gives up.
- **Vacancies:** `refillHours` and `null`; generations survive save and load; keys after a refill.
- **Mobs:**
  - the faction-level resolver agrees with the entity resolver for non-grudge cases;
  - `stay` and `flee`;
  - `pool` absent;
  - an outbreak ends when the player leaves the map;
  - companions in reach count.
- **Witnesses:**
  - entity first, then passersby, then suspicion;
  - hostile agents never report;
  - 8 `canSee` tests at most;
  - a law member files without stepping out;
  - `run` falls back to `call`;
  - talking pauses a report;
  - `cancel-report` on an entity caller.
- **Ambient reactions:**
  - `when` gates remarks;
  - near-remark limits;
  - reactions are off per template and in Options;
  - the promotion blend.
- **Validation and lint:** one test per rule in §16.

### 19.3 Determinism, isolation, budgets

- **Replays** with every directive kind, commutes, outbreaks, reports and promotions reproduce identical state.
- **Code layout.** `crowd-directives.ts`, `crowd-commutes.ts`, `crowd-mobs.ts` and `crowd-witness.ts` live in `runtime`. The formula stays pure, and the client's use of it is checked against the runtime's at sampled ticks, as in Phase 21.
- **Ambient reactions** live in the client only. A lint check that `runtime` never imports them guards L1.
- **Budgets:** the bench variant and the zero-allocation gate (§15).

## 20. Decisions locked

- **E's answers (D227):** directives, commutes and ambient reactions are all in scope; capped mobs; report mode per law, call by default; suspicion kept for crimes nobody saw.
- **The crowd stays a formula.** Scripts write timed records it reads; anyone who needs a mind steps out as a full NPC; nothing is stepped per tick.
- **Claims:** one claim per agent, stored with the record. `scatter` preempts; `avoid` and `density` claim nobody.
- **Routes are per lane, never per agent.** Spokes and commute routes are derived and rebuilt on load. Agents walk back and catch up in closed form.
- **Promotion is lasting or temporary.** Temporary NPCs return to the crowd when their job ends, and are dismissed before `leaveMap()`. Deaths leave vacancies that refill as new people, under new placement keys.
- **Mobs follow hostility, which has one owner:** Phase 19's resolver, asked at faction level. Scripts change hostility, never the mob.
- **Witness order:** entities, then passersby, then suspicion. The report mode is per law. Talking to a reporter pauses it, and `cancel-report` ends it.
- **Ambient reactions are display-only.** The runtime only reads remark conditions.
- **One `approach` behavior** serves enforcers, strangers and runners.
- **E's answers to the design's questions (D229):**
  - Passersby witness standing harm.
  - Dead passersby refill after 24 game hours by default, per crowd, or never.
  - Surviving fighters return to the crowd once unseen.
  - Talking pauses every report, and `cancel-report` ends any of them.

## 21. Amendments this requires elsewhere

**Applied in this change** (design documents):

| Document | Change |
| --- | --- |
| `ROADMAP.md` | Phase 25 designed (v1), three chunks |
| `ROADMAP_GAP.md` | This phase's questions; coverage |
| `DECISIONS_LOG.md`, `PROGRESS.md`, `README.md` | D227, D228, D229; status row; folder index |

**Outstanding**, to apply when the code lands:

| Document | Amendment | When |
| --- | --- | --- |
| F §4.5 | The schema of §5–§11; the `approach` behavior | 25A |
| Phase 12 | The vocabulary of §12 | 25A, B |
| Phase 19 §4.2, §7.4 | `factionStance(factionId, entity)`: the resolver's layers without grudges, for a faction. Passersby as witnesses of harm (Q1, D229). | 25B |
| Phase 21 §8 | Template caps, tags and fields; spawner routines, commutes, mob and `refillHours`; the evaluation order (§4); the scatter ring becomes the directive log; temporary promotion; placement keys with generations; the signature test's "exactly where it was drawn" becomes "spawned at the formula's position, drawn blended from the agent over 150 ms" | 25A, C |
| Phase 23 §6, §7.1, §7.4, §16 | Passersby in the witness order; `report.crowd`; `cancel-report`; calls pause in dialogue; `apprehend` becomes `approach`'s law preset; the in-flight cap shared by calls and runs | 25A, B |
| Phase 24 §7.3 | The `crowd.witness-range` key | 25B |
| Phase 14 | Dialogue can run `cancel-report`; a dialogue with a reporter pauses its report | 25B |
| Phase 11 | The Options toggle for ambient reactions | 25C |

## 22. Questions answered

E answered all four on 7 Dec 2026 (D229), taking every lean. Nothing is open.

| # | Question | Answer |
| --- | --- | --- |
| Q1 | Do passersby also count as witnesses for Phase 19's standing harm? | **Yes,** by the same search, without stepping out (§10.4). |
| Q2 | How long before a dead passerby is replaced by a new face? | **24 game hours by default,** set per crowd with `refillHours`; `null` for never (§8.4). |
| Q3 | When an outbreak calms down, do surviving fighters return to the crowd? | **Yes,** once unseen (§9.4). |
| Q4 | Apply the pause-in-dialogue and `cancel-report` rule to Phase 23's entity callers too? | **Yes:** one rule for every caller (§10.3). |
