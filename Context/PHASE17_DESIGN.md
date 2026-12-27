# Phase 17 — World Map, Interiors & Fast Travel · Technical Design (v2)

*Numbered by D231 (G1), in build order. In Roadmap v0 numbering, and in decision-log entries before D231, this was Phase 15.*

**Status:** v2 — design (no code yet). v1 written on 17 Nov 2026 against *LoreEngine Foundation — Phases 1–5* (cited as **F**); v2 on 7 Dec 2026 adds lockable doors (§2.6, D230).
**Depends on:**
- Foundation Phases 1–5 (F): map lifecycle and cross-map teleport (§6.5), regions and region events, the tint seam, height-aware picking, `castSegment`.
- Phase 8: wallet, `take-currency`; items and inventories, for keys.
- Phase 11 v2: menu, save.
- Phase 12 v8: authoring vocabulary and `explain()`.
- Phase 16 v2: `skipTime`, hour boundaries, the interruption model.

**Blocks:**
- Phase 26: vehicles. The cart driver calls this phase's `fast-travel`.
- Phase 27: weather, which respects `interior`.

**Stage:** Stage 1 · **Effort:** High. This was Extra High in Roadmap v0; it dropped a level because Roadmap v0's 15A (cross-map teleport) moved into F §6.5. Doors (chunk 17D) bring back about one chunk.
**Chunks:** four. 17A Interiors and portals, 17B Area map and minimap, 17C World map and fast travel, 17D Doors and locks.

### Revision history

| | Change | Why |
| --- | --- | --- |
| v2 | **Lockable doors** (§2.6, chunk 15D): doors, gates and portcullises that open, close and lock, with keys and faction access. A closed door is a per-cell overlay that F's movement, pathfinding and sight check, so there are no entity colliders. NPCs open doors they may open; crowds never do. Q1 answered. | E, 7 Dec 2026: "I want lockable doors" (gap G5, D230) |
| v1 | First design: seamless interiors, portals, area map and minimap, world map and fast travel. | E, 16–17 Nov 2026 |

---

## 0. Decisions this design is built on

| Question | E's decision (16–17 Nov) |
|---|---|
| Cross-map teleport (old 17A) | Already in the foundation (F §6.5). This phase only adds the player-facing pieces. |
| World map form | An authored **node graph** of locations, drawn over a painted image. |
| Local navigation | An **auto-drawn area map and minimap**, built from the terrain layers, revealed as the player explores. |
| Fast travel | **Only from travel points.** It costs money and game time, and is never allowed in combat. |
| Discovery | On entering a region, plus a scripted `discover-location` action (a bought map, a told rumor). |
| **Going indoors** | **Seamless.** Ground floors share the street's map: walk through the door, the roof and front walls fade, and the street stays visible around the building. No loading screen. |
| Upper floors, cellars, dungeons | Separate maps joined by two-ended portals, with a ~0.3 s fade. |
| **Doors** (7 Dec, D230) | **Lockable doors, in this phase.** Doors open and close, and lock with keys or faction access (§2.6). |

**Why seamless interiors are cheap here.** The engine already has every hard part: regions with enter and exit events, terrain that blocks sight and movement, and a mesh renderer. An interior is a region with a flag; walls are raised terrain cells; the cutaway is a fade on the camera-facing wall cells and the roof sprites. The new renderer work is a per-vertex alpha and tint attribute on the terrain meshes, about half a chunk. Multi-story buildings inside one map would be expensive, since every system would have to understand stacked floors at the same (q, r). So upper floors stay separate maps.

---

## 1. What the foundation already gives this phase

| Need | F provides | This phase adds |
|---|---|---|
| Change maps | §6.5 load, unload, persistent entities carried across, `map-loaded` / `map-unloaded` | Portals, fade, map-switch budget |
| Know where the player is | `RegionDef`, `region-entered` / `region-exited` | The `interior` flag and what it changes |
| Walls | Terrain with `blocksSight`, impassable `passable`, cliff levels | Nothing. A wall is a raised cell of wall terrain. |
| Look | Row-strip meshes, depth order, silhouette, `setWorldTint` | Cutaway fade, per-cell tint mask, area map renderer |
| Time | Phase 16's `skipTime`, hour boundaries, interruption | Travel's own hour events |
| Money | Phase 8's wallet and `take-currency` | Route prices |
| Being in combat | Phase 13's `in-combat` (`PHASE13_DESIGN.md` §5; it replaced the interim rule from Phase 14 §13 G1) | Hard block on travel |
| Doors | Per-cell passability, sight and projectile arrays that movement, A\* and `castSegment` read live (`runtime/src/world.ts`); `interactable` and `interacted` | A per-cell overlay for closed doors, read by the same three (§2.6) |

---

## 2. Interiors on the same map (17A)

### 2.1 How a building is built

- **Floor:** ordinary terrain cells at the street's level (or a step up).
- **Walls:** cells of a wall terrain raised `wallHeight` levels above the floor. Typically two levels.
  - The wall terrain has `passable` all false and `blocksSight: true`.
  - Its `cliff` frame is wall art, so the existing cliff-face pass draws the walls.
  - Pathing, sight, projectiles, and picking already treat it correctly. Nothing new in the runtime.
- **Doorways:** gaps in the wall at floor level, left open or holding a door (§2.6).
- **Roof:** one or more placed prop entities with a `sprite` and the new `cutaway` component. No collider.
- **The interior region:** a `RegionDef` covering the floor cells, with `interior` set.

### 2.2 The `interior` flag

```ts
interface RegionDef {
  id: Id<'region'>; name: string; cells: Int16Array;
  interior?: InteriorDef;           // NEW, minor schema revision
}

interface InteriorDef {
  shellDepth: 1 | 2;                // how many wall cells deep the auto cutaway reaches (default 1)
  cutawayCells?: Int16Array;        // extra cells to fade, beyond the auto shell
  keepCells?: Int16Array;           // cells the auto shell would fade but must not (a load-bearing pillar)
  tint?: [number, number, number];  // light inside; default [1, 1, 1] (neutral)
}
```

What the flag changes, and who reads it:

| Effect | Reader | Rule |
|---|---|---|
| Cutaway | `render` | While the camera target stands in the region, its **front shell** fades (§2.3) |
| Light | `render` | Cells of the region, and entities standing on them, take `tint` instead of the world tint (§2.4) |
| No fast travel | `runtime` travel system | Refused while the player is inside (§6.2) |
| No weather | Phase 27 | Weather overlay masked off the region's cells (seam only, no code now) |
| Muffled outdoor sound | Phase 20 `audio` | While the listener stands inside, outdoor ambience, weather and outdoor emitters pass through a low-pass and −10 dB; emitters inside are muffled when heard from outside (`PHASE20_DESIGN.md` §7.3) |
| Area map | `render` area map | Interior cells stay hidden until explored from inside (§4.3) |

### 2.3 The cutaway

**The front shell** is computed once per map edit, never per frame:

1. Start from the region's floor cells.
2. Take every neighbor in the two camera-facing directions (SE and SW, the higher row). Keep the ones whose surface is higher than the floor.
3. Repeat from those cells `shellDepth − 1` more times.
4. Add `cutawayCells` and remove `keepCells`.

Side and back walls are never faded, so the room keeps its shape and the street is still visible past the open front.

**At runtime:**

- When the camera target (the player) enters an interior region, the renderer lerps the alpha of the shell cells' top and face vertices to `0.25` over 200 ms. It lerps every `cutaway` entity bound to that region to `0`.
- On exit, everything lerps back.
- Two adjacent interiors (a shop and its back room) cross-fade, never pop.

**Implementation:**

- The terrain meshes gain a per-vertex alpha attribute.
- Each interior's shell becomes a precomputed list of vertex ranges per row strip. A transition writes those ranges only.
- No geometry rebuild and no allocation (budget §12).

**The occlusion silhouette** (F §6.6) still applies. Anything that still covers the player, such as a neighboring building, draws the silhouette.

```ts
interface ComponentData {
  // ...F's components
  cutaway?: { regionId: Id<'region'> };  // NEW: fades to 0 while the camera target is in that region
}
```

### 2.4 Light inside, night outside

`setWorldTint` multiplies the whole scene. That is wrong for a lit shop on a night street seen through the cut-away front. So:

- The terrain meshes gain a per-vertex tint factor, 0 to 1, that blends between the world tint and the interior's `tint`. It is written once per map load for interior cells.
- Entities read the factor of the cell under their feet.
- Effect: at night the street stays dark blue while the shop interior stays warm. Walk out the door and you step into the dark, with no transition beyond the cell boundary.

This replaces the earlier lean of "no day/night tint inside", which would have lit the visible street too.

### 2.5 Feasibility

| Piece | Cost |
|---|---|
| `interior` on regions, `cutaway` component | Schema plus reader manifest. Trivial. |
| Shell computation | A breadth-first pass over the region. Small and pure, so testable headless. |
| Per-vertex alpha and tint attributes | The one real renderer change. About half a chunk, including tests on the four spike scenes. |
| Runtime changes | None, beyond the travel refusal |

---

### 2.6 Doors, gates and locks (17D)

E wants lockable doors (D230). They are cheap here because F's world already keeps passability, sight and projectile blocking **per cell**, in arrays the runtime owns and that movement, A\* and `castSegment` read live. A closed door is one more per-cell fact those three readers check. **No entity collider, and no second blocking system.**

**What a door is.** A placement of an archetype with `door` (and `interactable`), standing on a doorway cell. The same component makes a house door, a cell door, a city gate, or a portcullis that stops people but not arrows.

```ts
interface ComponentData {
  door?: {                                      // NEW (17D)
    open: boolean;                              // initial state; default false
    blocksWhenClosed: { move: boolean; sight: boolean; projectiles: boolean };   // default all true; a portcullis: move only
    bumpOpen: boolean;                          // the player opens it by walking into it, if unlocked; default true
    closeAfterMs?: number;                      // closes itself this long after opening, once its cell is clear; absent: stays open
    lock?: {
      locked: boolean;                          // initial
      keyItemId?: Id<'item'>;                   // carrying this item opens it (Phase 8)
      consumeKey?: boolean;                     // default false
      factions?: Id<'faction'>[];               // members open it as if they carried the key: residents, guards
      relockOnClose?: boolean;                  // default false
      lockedText?: string;                      // shown to someone without access; default "Locked."
    };
  };
  movement?: { /* ...F */ opensDoors?: boolean };   // NEW: default true; off for animals and monsters that shouldn't
}
```

**The overlay.**
- **What the runtime keeps.** At map load it builds one byte per cell: has-door, and closed-blocks-move, closed-blocks-sight and closed-blocks-projectiles. It also keeps a small index from door cells to door entities.
- **Who owns the state.** The door component is the only truth. The overlay is derived from it: written on every open and close, rebuilt on load, never saved.

**The three readers** (amendments to F, §15):

| Reader | Rule |
| --- | --- |
| **Movement and collision** (F §7.4) | An edge is blocked when `connects` is false for the mode, **or** either cell is a door closed to movement. Knockback obeys it too. |
| **Sight and projectiles** (F §7.6) | `castSegment` treats a door closed to sight (or projectiles) like a wall cell: an infinitely tall blocker. |
| **Pathfinding** (F §7.5) | A door closed to movement is passable **only for a requester that may open it** (below). The path follower opens it on arrival, waits for it to open (its `opening` clip, at most 0.5 s), and walks on. Doors a requester cannot open are walls to it. |

**Who may open a door:**
- **Closed and unlocked:** any entity whose `movement.opensDoors` is on.
- **Locked:** an entity carrying `keyItemId` in its inventory, or a member of one of `factions`.
  - Party members count as carrying the protagonist's keys (Phase 22).
  - Opening with a key unlocks the door, and `consumeKey` takes the key.
- **Crowds never open doors** (Phases 21 and 25). Lanes, spokes and commute routes treat door cells as blocked, and a door cell can still be a crowd door, where agents appear and vanish.

**The player:**
- **Interact with a closed door:**
  - unlocked: it opens;
  - locked, with access: it unlocks and opens;
  - locked, without access: `lockedText` shows, a locked-door sound plays, and `door-locked-tried` is raised with the player as subject.
- **Interact with an open door:** it closes, once its cell is clear.
- **Walk into a closed, unlocked door** with `bumpOpen`: it opens. Locked doors never open by bumping.
- **Click-to-move** (F §7.9b) routes through doors the player may open and opens them on arrival.

**The rules every door keeps:**
- **Closing never crushes.** A door whose cell holds an entity waits until the cell is clear. That applies to `closeAfterMs`, `close-door` and the player alike.
- **Relocking.** A door with `relockOnClose` locks again when it closes.
- **Locked portals.** A portal entity (§3) that also carries `door.lock` refuses to be used while locked, by the same access rules: a cellar door to another map.

**Looks and sound:**
- **Clips.** The animator plays `closed`, `opening`, `open` or `closing` from the door's state (F §7.12, amendment). A set without the transition clips switches at once.
- **Cutaway.** A door in a camera-facing wall can carry `cutaway`, so it fades with the shell (§2.3).
- **Sound.** Phase 20 clip cues give opening and closing their sounds. A failed try plays the engine cue `door-locked`.

**What comes with it, unchanged:**
- **Schedules (Phase 21).** An NPC with access walks through its own front door, and an activity's `onStart` and `onEnd` can run `lock-door` and `unlock-door`: the shop locks at 20:00.
- **Crime (Phase 23).** Trespass behind a door works as today. Lockpicking is authored: `door-locked-tried` leads to a dialogue or trigger that checks a proficiency, then runs `unlock-door`, `train-proficiency` and `commit-crime`. A lockpicking minigame belongs to Phase 30, Stealth (D233).
- **Quests (Phase 15).** "Find the key to the crypt" is an item, a locked door and `door-unlocked`.

**Lint** (problems list, refused at publish where marked):
- A door not on a walkable cell *(refused)*; more than 256 doors on a map *(refused)*.
- A door whose `blocksWhenClosed` blocks nothing.
- A locked door that nothing can open: no key, no factions, and no `unlock-door` anywhere in the project.
- A door with no wall cell on either side, which blocks a cell that can be walked around.

---

## 3. Portals and the map switch (17A)

### 3.1 The component

```ts
interface ComponentData {
  portal?: {                         // NEW
    toMapId: Id<'map'>;
    toKey: Id<'placement'>;          // the other end, a placement on toMapId
    mode: 'touch' | 'interact';      // stairs and cave mouths: touch; doors and hatches: interact
    oneWay?: boolean;                // a pit you drop down; default false
  };
}
```

A portal is a placement of an archetype carrying `portal` (and `interactable` when `mode` is `interact`).

- **Two-ended by default.** End A names B and B names A. The editor creates both at once (§11).
- **Lint:** reported in the editor's problems list and refused at publish.
  - An end whose `toKey` does not exist on `toMapId`.
  - A two-way end whose target does not point back.
  - An `interact` portal without `interactable`.

### 3.2 Using a portal

1. **Trigger.** A `touch` portal fires when the player's foot enters its collider radius. An `interact` portal fires on `interacted`.
2. **Re-entry guard.** A touch portal arms only after the arriving entity has left its radius once. You never bounce back.
3. **The switch.**
   - The runtime raises `portal-used`.
   - The client starts a 150 ms fade to black and enqueues the teleport.
   - F §6.5 unloads and loads, carrying persistent entities.
   - The player arrives at the target placement's position, offset one hex along its `facing`, and takes its facing.
   - The client fades in over 150 ms.
4. **Total:** about 0.3 s plus the load, which is budgeted to hide inside the fade (§12).

Within one map (a trapdoor to a sealed cellar region on the same map), the same component works and F's `teleport` just moves the player. The fade is skipped.

---

## 4. Area map and minimap (17B)

### 4.1 Drawing it

The area map is a top-down picture of the current map, drawn from the layers. No art is authored.

- **Each cell:** its terrain's `ground.mapColor` when set, otherwise the average color of its ground texture (stored at upload), otherwise the average color of its `top` frame (computed when the atlas is baked). Cached per terrain. *(Civ-style terrain, FOUNDATION_DESIGN 6.6a, D205.)*
- **Height:** each cliff level darkens by 6% downward from the highest. Cliff edges are drawn as 1 px lines. A one-level slope gets no line: the shade step shows it (there are no ramps since D194).
- **Interiors:** floors in a lighter tone, with wall cells outlined.
- **Output:** one off-screen texture per map at 2 px per hex (512 × 512 at most). It is redrawn only for dirty cells: map edits in the editor, reveal updates in play.

### 4.2 Exploration

```ts
// SaveState.world.explored: Record<Id<'map'>, string>  (RLE + base64 bitset, one bit per cell)
```

- Every 10 ticks, if the player's cell changed, the runtime reveals a disc of `revealRadius` hexes around it. The default is the player's `sight.range`.
- **No line-of-sight test,** Diablo-style. It is cheap and players expect it.
- `reveal-area` (a bought map, a told rumor) reveals a whole map, or one region.

### 4.3 Interiors on the map

An interior region's cells are revealed only by standing inside it. From the street you see the building's outline, not its rooms.

### 4.4 Markers

The map shows:
- The player, with an arrow for facing.
- Portals, once both their cell and the far end are known.
- Discovered travel points.
- Quest markers: Phase 15's `markerEntityId`, through its read-only view.

Markers are a projection of the runtime view. The runtime never stores them.

### 4.5 Where it appears

- **Minimap:** a 160 px round overlay in the HUD (`player` package), north-up, centered on the player, hideable in settings.
- **Full area map:** on the Map tab of Phase 11's menu.
- **Toggle:** a new `map` input action in the input actions list (F `role` gains `'map'`). Default key: M.

---

## 5. World map (17C)

### 5.1 Schema

```ts
interface Project {
  // ...
  worldMap?: WorldMapDef;           // NEW, minor schema revision
}

interface WorldMapDef {
  image: AssetRef;                  // the painted map
  nodes: WorldNodeDef[];
  routes: WorldRouteDef[];
  travelConditions?: Condition[];   // optional author gate (§6.2)
}

interface WorldNodeDef {
  id: Id<'worldNode'>; name: string;
  at: { u: number; v: number };     // 0..1 on the image
  mapId: Id<'map'>;
  anchorKey: Id<'placement'>;       // the travel point placement; arrival is beside it
  discoverRegionId?: Id<'region'>;  // entering it discovers the node
  startsDiscovered?: boolean;       // the home village
  icon?: AssetRef;
}

interface WorldRouteDef {
  id: Id<'worldRoute'>;
  a: Id<'worldNode'>; b: Id<'worldNode'>;  // undirected
  gameMinutes: number;              // travel time
  cost?: { currencyId: Id<'currency'>; amount: number };
}
```

**Lint:**
- `anchorKey` must exist on `mapId` and carry `interactable`.
- `discoverRegionId` must be on `mapId`.
- A route's two ends must differ.
- A node with no routes is flagged: it can be discovered but never traveled to.

### 5.2 Discovery

A node becomes discovered in any of these cases:
- The player enters `discoverRegionId`.
- The player interacts with its anchor.
- `discover-location` runs.
- It `startsDiscovered`.

The runtime adds it to `SaveState.world.discovered`, raises `location-discovered`, and the HUD shows a toast.

### 5.3 The screen

- **Opened from the Map tab** (view mode), or by interacting with a travel point (travel mode).
- **Shows:** the painted image, discovered nodes, and routes whose ends are both discovered.
- **Travel mode:** hovering a node shows the trip's total time and price; clicking confirms.

---

## 6. Fast travel (17C)

### 6.1 The trip

1. **Path.** The cheapest path by `gameMinutes`, through discovered nodes only. This is Dijkstra over at most 256 nodes. Time and price are summed along the path.
2. **Validate** (§6.2).
3. **Pay** with Phase 8's `take-currency`.
4. **Fade out.** Raise `travel-started`.
5. **Skip time** with Phase 16's `skipTime`. At each game-hour boundary, raise `travel-hour-passed { from, to, hour }`.
   - This is Phase 16's per-hour hook pattern applied to travel.
   - A global trigger can gate an ambush with `chance` and run `interrupt-travel`.
6. **Arrive.** Use F §6.5 teleport to the destination anchor, offset one hex along its facing. Persistent entities come along. Raise `travel-arrived`. Fade in.

### 6.2 When travel is refused

Each refusal shows a HUD message saying why:

| Rule | Why |
|---|---|
| **In combat:** Phase 13's `in-combat` holds (a hostile has acquired the player, or they traded a hit within the linger) | Phase 13 §5 replaced the interim rule from Phase 14 §13 G1. Hard block, not authorable. |
| Player inside an `interior` region | Travel points stand outside |
| Destination not discovered, or no route | |
| Not enough money | |
| `worldMap.travelConditions` false (optional author gate, e.g. "not while escorting") | Evaluated through F's evaluator; `explain()` names the failing clause |

### 6.3 Interruption

```ts
| { type: 'interrupt-travel'; to: { mapId: Id<'map'>; x: number; y: number; facing?: number } }
```

- Stops the skip **at that hour boundary**: Phase 16 §7.2's rule, for the same reason.
- Teleports to `to` (an authored ambush clearing) instead of the destination.
- Raises `travel-interrupted`.
- The fare is not refunded.

### 6.4 Scripted travel

```ts
| { type: 'fast-travel'; toNodeId: Id<'worldNode'>; free?: boolean }
```

- Skips the world-map screen and runs §6.1 from step 2. A cart driver's dialogue option or a ferry uses it.
- `free` skips payment, for when the dialogue already took the money.
- Phase 26's vehicles resolve through this action.

---

## 7. Vocabulary added by this phase

The owner of a feature adds its vocabulary (Phase 12 §R). All use the `type` discriminant.

| Kind | Added |
|---|---|
| Events | `portal-used { portalKey, fromMapId, toMapId }`, `location-discovered { nodeId }`, `travel-started { from, to }`, `travel-hour-passed { from, to, hour }`, `travel-interrupted`, `travel-arrived { nodeId }` |
| Conditions | `location-discovered { nodeId }`, `in-interior { who: EntityMatch }` |
| Actions | `discover-location { nodeId }`, `reveal-area { mapId, regionId? }`, `open-world-map { mode: 'view' \| 'travel' }`, `fast-travel { toNodeId, free? }`, `interrupt-travel { to }` |
| **Doors (17D)** | Actions `open-door`, `close-door`, `lock-door`, `unlock-door` `{ target: EntityMatch }`. Events `door-opened`, `door-closed`, `door-unlocked`, `door-locked-tried` (subject: who tried). Condition `door-is { target: EntityMatch; open?: boolean; locked?: boolean }`. |

Entering and leaving an interior raises **no new event.** Those are F's `region-entered` and `region-exited` on a region whose `interior` is set (law L6: one pipeline per concern). `in-combat` is owned by Phase 13 (`PHASE13_DESIGN.md` §5, §8).

---

## 8. Schema changes

All of these are minor, additive revisions (law L3), behind the E-gated hot file (L4).

| Addition | Where | Reader-manifest entry |
|---|---|---|
| `RegionDef.interior` | `MapDef.regions` | `render` cutaway and tint; `runtime` travel refusal; area map |
| `ComponentData.cutaway` | archetypes, placement overrides | `render` cutaway |
| `ComponentData.portal` | archetypes, placement overrides | `runtime` portal system; editor lint |
| `ComponentData.door`, `movement.opensDoors` | archetypes, placement overrides | `runtime` door overlay, movement, A\*, `castSegment`, interaction; animator; editor lint |
| `Project.worldMap` | project | `runtime` discovery and travel; `player` world map screen |
| `WorldMapDef.travelConditions?: Condition[]` | project | `runtime` travel |
| Input role `'map'` | `InputActionDef.role` | `player` HUD |
| Id brands `worldNode`, `worldRoute` | `schema` | — |

---

## 9. Save changes

```ts
interface SaveState {
  // ...F §5.10, Phase 11, Phase 16
  world: {                          // NEW
    discovered: Id<'worldNode'>[];
    explored: Record<Id<'map'>, string>;  // RLE + base64 bitset
  };
}
```

A 256 × 256 map's bitset is 8 KB raw, usually under 1 KB after RLE. A save without `world` loads with nothing discovered except `startsDiscovered` nodes and nothing explored. No version bump.

**Doors** need no new save block. A door's `open` and `lock.locked` are component state, saved like any placement override: in the map's delta, full state on the current map. The overlay is rebuilt from them on load.

---

## 10. Runtime API and commands

| Command (enqueued by the client) | Effect |
|---|---|
| `travel(toNodeId)` | §6.1 from step 1 |
| `openWorldMap(mode)` | Only raises a UI request. The runtime holds no screen state. |

| Read-only view | Contents |
|---|---|
| `view.world.discovered`, `view.world.routesFrom(nodeId)`, `view.world.quote(from, to)` | For the world map screen: path, minutes, price, and refusal reason |
| `view.explored(mapId)` | For the area map |
| `view.interiorOf(entity)` | The interior region the entity stands in, or null; read by the renderer each frame |

---

## 11. Editor

- **Region panel:**
  - An **Interior** toggle.
  - When on, the auto front shell is highlighted live on the canvas.
  - Alt-click adds a cell to the shell; Shift-click keeps a cell.
  - A **Preview cutaway** button fades it in the editor viewport.
- **Link portal tool:**
  - Place end A, pick the target map from a dropdown, and the canvas switches to it. Place end B.
  - Both placements are created in one undoable command, pointing at each other.
  - Deleting one end offers to delete the other.
- **Roof tool:** select prop placements, then **Cut away with region…**.
- **Door tool:** place a Door preset on a doorway cell. The panel sets open or closed, what it blocks, the lock, its key (an item picker) and the factions with access. The playtest overlay tints closed doors and shows who may open the one under the cursor.
- **World Map database editor:**
  - Upload the image, then drag nodes onto it.
  - Draw routes between nodes, and set each route's minutes and price.
  - Pick the anchor by jumping to the map and clicking a placement.
  - Database editors use Save and Cancel (F §8.7).
- **Area map preview:** a panel showing the generated area map, so authors see what players will see.

---

## 12. Budgets

| Budget | Target | Measured by |
|---|---|---|
| Map switch (unload + load), 128 × 128, 500 placements | 100 ms or less, so it hides inside the 0.3 s fade | Node bench and browser bench, production build |
| Cutaway transition | 0 bytes allocated; vertex-range writes only | Allocation bench (F §9.4) |
| Area map reveal update | 1 ms or less per update (dirty-cell redraw) | Browser bench |
| Fast-travel quote (256 nodes, 1,024 routes) | 1 ms or less | Node bench |
| Front shell computation | Per map edit only; never in the frame loop | Code review |
| Doors | At most 256 per map; overlay 1 byte per cell; open and close O(1); A\* reads one byte per neighbor, plus an access check only at closed doors; `castSegment` one byte per cell walked | Node bench: F's tick bench with 64 doors toggling |

---

## 13. Tests

**Interiors**
- The front shell of a 3 × 4 room with 1-thick walls is exactly the SE and SW wall cells. With `shellDepth: 2` it includes the second row. `keepCells` and `cutawayCells` apply.
- Entering the region fades the shell to 0.25 and the bound roof to 0. Exiting restores both. Two adjacent interiors cross-fade without any frame at full opacity on both.
- At night tint, a floor cell renders with the interior tint and the street cell beside the doorway with the world tint (render snapshot).
- An enemy outside cannot see the player inside through a wall cell; it can through the doorway (headless `castSegment`).

**Portals**
- Touch portal: arrive beside the far end and do not bounce back. Leaving and re-entering the radius fires it again.
- Two-way lint catches an unmatched end; a `oneWay` end needs no return.
- The player's effects and cooldowns survive the switch. A map's removed placements stay removed after a round trip.
- Map switch on the bench map meets 100 ms (bench, recorded, not tuned).

**Doors and locks**
- **★ The smith's door.**
  - A closed house door blocks walking, sight and arrows.
  - At 20:00 the smith (a member of the door's faction) walks home through it, opening it on arrival, and it closes behind him after `closeAfterMs`.
  - The player without the key sees "Locked.", and `door-locked-tried` fires; with the key, it unlocks and opens.
  - Save and load keep open and locked.
  - Replays are identical.
- **Portcullis.** A portcullis closed to movement only stops a walker and lets an arrow and a line of sight through.
- **Crowds.** Crowd lanes and routes never cross a door cell.
- **No crushing.** A door does not close while an entity stands in its cell.
- **Access.** A monster with `opensDoors` off paths around a closed door; a locked door without access is a wall to A\*.
- **Locked portals.** A locked portal door refuses use until unlocked.
- **Allocation.** Opening and closing allocate nothing.

**Area map**
- Revealing at the player position sets exactly the cells within `revealRadius`. The bitset round-trips through RLE + base64.
- Interior cells stay hidden from outside and reveal from inside.
- `reveal-area` with a region reveals only that region.

**World map and travel**
- Region entry discovers a node once and raises `location-discovered` once.
- The quote picks the cheapest path by minutes through discovered nodes only; an undiscovered middle node blocks the path.
- Travel refusals: in combat, inside an interior, too poor, undiscovered, failing `travelConditions`. Each gives its own reason.
- An 8-hour trip expires a 2-hour effect and moves no entity during the skip (Phase 16's `skipTime`).
- `chance` 1.0 on `travel-hour-passed` with `interrupt-travel` stops at hour 1, lands at the ambush point, and keeps the fare taken.
- `fast-travel { free: true }` takes no money.

**Laws**
- Playtesting travel, portals, and exploration leaves the project byte-identical (L7).
- Replay determinism holds across a portal switch and a fast-travel interruption (L5).

---

## 14. Open questions (with leans)

| # | Question | Lean |
|---|---|---|
| Q1 | Doors that open and close | **Answered by E (D230): lockable doors, in this phase** (§2.6). The v1 worry, colliders and sight blockers on entities, does not apply: a closed door is a per-cell overlay that F's existing readers check. Closes gap G5. |
| Q2 | Should a terrain author be able to override its area map color? | **Answered by D205:** `SurfaceTexture.mapColor` exists from v6 of the foundation spec, and defaults to the texture's average color. Per-hex terrains still use the baked average. |
| Q3 | Fast travel from anywhere outdoors (Skyrim style), as a project setting? | **No.** It conflicts with "only from travel points". Revisit if a game asks for it. |
| Q4 | Companions and mounts on fast travel | They are `persistent`, so they come along automatically when Phases 22 and 26 land. Nothing to decide now. |

---

## 15. Amendments elsewhere

| Document | Amendment |
|---|---|
| Roadmap v0 / LoreEngine roadmap | Phase 17 is three chunks (17A, 17B, 17C). Roadmap v0's old 15A is in F §6.5. Effort is High. Overworld-vs-interior tagging is `RegionDef.interior`, not a `TileMap` flag. |
| Phase 11 v2 | The menu gains a Map tab (area map and world map). The save gains `world` (§9). |
| Phase 15 v2 | Quest markers appear on the area map through its read-only view. |
| Phase 16 v2 §9 A7 | Fast travel uses `skipTime` with its own `travel-hour-passed` events and `interrupt-travel`, mirroring rest. |
| Phase 13 | Replaces the travel combat block, along with rest's. **Done in Phase 13 v1 (3 Dec 2026):** both read `in-combat`. |
| Phase 26 | Vehicles resolve trips through `fast-travel`. |
| Phase 27 | Weather is masked off `interior` regions. |
| F §7.4, §7.5, §7.6, §7.12 (17D) | Movement and collision block edges into doors closed to movement; A\* passes such a door only for a requester that may open it, and the path follower opens it; `castSegment` treats doors closed to sight or projectiles as walls; the animator plays a door's state clips. `movement.opensDoors` joins the movement component. This phase also adds its own map-switch bench. |
| Phase 8 | Keys are ordinary items, read by doors through the inventory. |
| Phase 20 | The engine cue `door-locked`; opening and closing sounds come from clip cues. |
| Phase 21 §8, Phase 25 §6.3, §7 | Crowd lanes, spokes and commute routes treat door cells as blocked. |
| Phase 22 | Party members count as carrying the protagonist's keys. |
| Phase 23 §9.4 | Lockpicking is authored through `door-locked-tried` and `unlock-door`. |

## Doors and lighting requirements addendum

Reviewed 20 December 2026 against the Village Firelight r01 and Tidecross r02 design proofs. Engine acceptance remains open.

### 17A · Interiors and lighting

- Bind paired exterior and interior views to one logical fixture state. Model a fixture shared by both views, such as the forge, once. Compose the unlit base with separate masks and emission layers using the same anchor, scale, and coordinate transform.
- Resolve indoor illumination from sky, local fixtures, and the room tint once. Keep the street tint independent. For the approved aperture art convention, use a white opening only when indoor illumination strictly exceeds actual local threshold illumination, including street light. Use black at equality or below. Draw the moving door leaf over the opening fill. Verify that the rule responds to time, weather, and local lighting rather than treating every night threshold as dark.
- For the proof's exterior spill, apply a source only where the strongest contribution exceeds existing local illumination. Verify overlapping placements and camera movement without doubling contributions.
- Run engine checks on the warehouse or smithy, then test an all-lights-off interior and individual toggles at noon and night. Verify cutaway, entry and exit, portal arrival, save/reload, and capture a performance reading. Keep standalone HTML and video as review evidence.

### 17D · Door animation and safe closure

- Bind the exterior and interior panels, aperture fill, and blocking overlay to the same authoritative door state. Verify movement, sight, and projectiles follow the authored blocking channels and that state survives save/reload and map switches.
- Preserve the existing rule that closing never crushes an occupant. Hold a close while the doorway is occupied. If a closing leaf would trap an arriving occupant, reverse from the current pose with no visual snap. Test both directions, including auto-close and explicit close, with passage and blocking kept in sync.
- The proof's 13 poses over 650 ms are reference art. Keep the current spec's path-following wait limit of 500 ms. Verify whether Gigi can retime the art or reach the passable pose within that limit. Raise a timing decision only if the proof needs a longer path-following wait.

Existing key, lock, faction access, and relock rules still apply.
