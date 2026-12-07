# LoreEngine — Decisions Log

Choices made while implementing `FOUNDATION_DESIGN.md` where the spec was silent or needed interpreting. Each entry says what, why, and which section it touches. Newest chunk last.

## Needs E

Items that need E's ruling. Nothing here blocks the build order; each was resolved the smallest way and can be changed.

- **N1 — The v0.6.0 test suites were not recovered.** `legacy/` held the three source files only. The hex math, A\*, and spatial hash suites were written from scratch (kickoff §4): round trips over the whole 256 × 256 range, all six neighbors at odd and even rows, `cubeRound` at hex boundaries, `pixelToHex ∘ hexToPixel` identity, A\* optimality against brute-force Dijkstra on 400 random maps, the spatial hash against a brute-force reference over 20,000 random operations. Spec §4.7 says the ported suites "pass unchanged"; that line cannot be met literally. *(§4.7, kickoff §4)* **E, 20 Nov 2026: OK for now.**
- **N2 — "made with a newer LoreBrix" reads "LoreEngine".** Spec §4.6 gives the rejection text as "made with a newer LoreBrix", written before the v4 rename. The validator says "made with a newer LoreEngine". The schema-1 message still names LoreBrix v0.6.0, because that is what made those files. *(§4.6)* **E, 20 Nov 2026: OK for now.**
- **N3 — The ISO squash ratio is not an authored field.** v0.6.0 stored `isoRatio` per map. `ProjectSettings` in §4.5 has no such field and the kickoff forbids inventing one, so the squash is an engine constant in `render` (see D-render entries when chunk 4 lands). If games need different camera pitches, this wants a `ProjectSettings` field (a minor schema revision). *(§4.5, §6.6)* **E, 20 Nov 2026: keep the engine constant** (now a camera pitch, N10).
- **N4 — `SaveState` has two fields the spec's listing does not.** `entityGenerations` (the entity allocator's generation per slot) and `carriedEvents` (events still queued after the 8-round cascade cap). The ★ save-resume test cannot pass without them: recorded click orders name entities by id, so a resumed session must hand out the same ids as the uninterrupted one; and §5.5 says overflow events "carry to the next tick", which a save between those ticks must keep. Both are in `schema/src/save.ts`. *(§5.10, §5.12)* **E, 20 Nov 2026: OK for now.**
- **N5 — `chunk-N-green` tags exist only in this session's clone.** The session's git proxy accepts branch pushes and refuses tag pushes (HTTP 403). The green commit of each chunk is recorded by SHA in `PROGRESS.md`; to publish the tags run `git tag chunk-1-green <sha> && git push origin --tags` for each row. *(kickoff §5)* **E, 20 Nov 2026: E pushes the tags from E's clone** (the first loop failed in zsh, which does not split `$t` into words; plain `git tag` commands follow in chat). **Done, 20 Nov 2026:** all nine tags are on the remote at the recorded SHAs.
- **N6 — Wide ramps do not connect sideways. This departs from one clause of §6.3.** The connection rule in §6.3 has two halves: edges connect when both are flat at the same height, "or both are sloped edges of ramps with the same level and direction (a wide ramp)". The same section then promises that surface height "is continuous across every connecting edge: no steps, no seams", and §6.11 tests exactly that. On a pointy-top hex grid the two cannot both hold. Take ramp *a* rising east and its north-east neighbor *b*, also rising east at the same level. Their shared edge runs from *a*'s top vertex to *a*'s upper-right corner. Seen from *a*, those points are at L + ½ and L + 1. Seen from *b*, the same two points are its low-edge corner and its bottom vertex: L and L + ½. So the two surfaces differ by half a level along the whole shared edge, for any pair of side-adjacent same-direction ramps (the neighbor is always offset half a hex along the rise). No height function fixes this, because the end points are pinned by the flat cells beyond each ramp's low and high edges. `world.test.ts` has a test that measures the half-level gap.
  **E, 20 Nov 2026: the height model must change; E proposes following Catlike Coding's Hex Map (part 3, Elevation and Terraces).** Design proposal and open questions: D193. **Resolved, 20 Nov 2026:** E chose the pure Catlike rule, terraced slopes, and building it now. Built in D194–D199: ramps are gone, a one-level difference is a walkable terraced slope, two or more is a cliff, and the surface is continuous across every walkable edge, wide steps included. The paragraphs below describe the ramp model as it was.
  **What I did:** the first half of the rule only. A ramp's four side edges never connect, so the model stays self-consistent: the half-level step between two parallel ramp lanes is a small cliff for walking, for sight, and for the renderer alike, which is the point of §6.3's "one elevation model, three consumers". Parallel ramps still work as lanes: each is entered at its low edge and left at its high edge. The ★ connection-table test covers wide ramps and expects `false`; the continuity test passes over every connecting edge.
  **If E prefers the spec's literal rule** (units may cross between lanes, with a 0.25-unit pop in `z` and a cliff face drawn on an edge that walking ignores), it is one line in `edgesConnect` (`runtime/src/world.ts`) and one expectation in the table test; the continuity test would then need an exemption for wide-ramp edges. A true wide ramp on hexes needs a schema change instead: ramp directions through corners, or half-level ramp cells. *(§6.3, §6.11)*
- **N7 — There is no "ported hex line".** §7.6 says `castSegment` "walks the cells under the segment with the ported hex line", but the v0.6.0 files in `legacy/` contain no hex line function (v0's line of sight was `distTiles <= 6`). The cast is written fresh; see D100. *(§7.6, kickoff §4)* **E, 20 Nov 2026: OK for now.**
- **N8 — An atlas has one page per tier, so "the packer opens a new page" means a new atlas.** §6.7 packs "into atlas pages of at most 4096 × 4096" and §9.2 says "Packer opens a new page", but `AtlasDef.tiers[]` in §4.5 holds a single `image`. When frames overflow one page, `bakeAtlas` returns further `AtlasDef`s (with new ids) rather than adding pages to one. A `FrameRef` names an atlas, so content that outgrows a page has its overflow frames under another atlas id. If E wants many pages per atlas, `tiers[].image` becomes `tiers[].pages[]` with a page index per frame: a major schema revision. *(§4.5, §6.7, §9.2)* **E, 20 Nov 2026: keep for now.**
- **N9 — Playtest memory: settled for the editor by option (a), with one more step; E to confirm the scope change.** Diagnosed with heap-snapshot diffs (D160, D161). The first leak gate (the standalone player started and stopped 50 times) grew about 12 KB per start, all inside PixiJS 8.23: (1) a module-level map of texture bind groups keyed by texture ids, never cleared, and every start baked pages with new ids; (2) a module-level `idHash` that keeps every GL program's full shader source as a key, where a global name counter makes each renderer's built-in shaders unique. After E's go-ahead to continue (chunk 8), Claudia implemented her recommendation, option (a): **the editor bakes the art once and every playtest borrows it** (`SharedArt`, D145 extended), and, to stop (2), **the editor keeps one playtest renderer for the session** and each Play attaches its runtime's view to it (D162). Fixing that also exposed two leaks of ours (D163). The spec's gate, 50 Play/Stop cycles of the editor's playtest, now passes: textures, audio nodes and canvases back to baseline after every Stop, heap +2.8% between cycle 10 and 50. **What E should confirm:** spec 9.3 lists "renderer textures it loaded" under the Playtest scope. Under this design the shared atlas pages and the playtest's GPU renderer belong to the Editor scope; what a playtest loads (frame textures, strips, sprites, audio nodes, its runtime) is still released at Stop. The standalone player page, which bakes its own art on every start, still grows per start; `check:browser` reports that number without gating it, since a standalone player is not a playtest. *(§9.3, §9.5)* **E, 20 Nov 2026: approved.** The Editor scope owns the baked art and the playtest renderer.
- **N10 — The camera has a pitch now, and heights shrink with it: this departs from §6.6's wording.** E's spike review asked for a higher isometric angle, with Civilization VI and Beyond Earth as the reference. §6.6 says height lifts a point by `z × pixelsPerUnit × zoom`, with heights unscaled. A real camera pitched θ above the horizon shrinks ground depth by sin θ and height by cos θ; the spike's camera (squash 0.5, heights unscaled) is about 27°. The engine now projects with a pitch, 55° by default, so hexes are rounder and cliffs shorter, as in the reference games. Raising only the squash with heights unscaled would leave cliffs too tall for the new angle. **E to confirm the angle** (comparison images in `docs/spike/`; try any angle with `?pitch=` on the player page) and that heights should scale. The angle is still an engine constant, not an authored field (N3). *(§6.6)* **E, 20 Nov 2026: 55° looks good** (checked in the editor).

## Chunk 1 — Architecture & Schema

### Tooling

- **D1 — TypeScript 7.0 (native `tsc`), Vite 8, Vitest 5, Zod 4.6, React 19, PixiJS 8.** The current `latest` of each on 17 Nov 2026. TS 7 has no in-process compiler API, so the boundary test spawns `tsc` rather than calling it. *(§4.3)*
- **D2 — No build step for library packages.** Each package's `exports` points at `./src/index.ts`; Vite and Vitest consume TypeScript directly, and `tsc --noEmit` is the type gate. Fewer moving parts, and nothing to go stale. `allowImportingTsExtensions` is on, so imports carry `.ts`. *(§4.3)*
- **D3 — Two tsconfigs per headless package.** `tsconfig.json` covers `src` with `lib: ["ES2022"]` and `types: []` — no DOM, no Node, not even `console`. `tsconfig.test.json` adds Node types for the tests. So L1 is enforced on exactly the code that ships. `schema`, `hexmath`, `algorithms`, and `fixtures` get the same treatment as `runtime`, because the runtime is built from them. *(§4.3, L1)*
- **D4 — `strict: true` without `noUncheckedIndexedAccess`.** "TypeScript strict" is read as the `strict` flag family. Indexed-access checking would put `!` on every typed-array read in the hot paths for no safety gain there. *(§4.3)*
- **D5 — The boundary test has two halves.** (a) A scanner reads every import specifier in each package's `src` and compares it with the table in §4.3; a relative import that climbs out of its package also fails. (b) A probe file using `window`, `document`, `console`, and `HTMLElement` is dropped into `runtime/src` and `tsc` must fail on all four. `render` and `audio` may import `@loreengine/runtime/view` only, never the root entry. *(§4.3, §4.7)*
- **D6 — Nondeterminism lint is a script, not ESLint.** `tools/ban-math-random.mjs` fails on `Math.random`, `Date.now`, `new Date(`, and `performance.now` in `runtime`, `algorithms`, `hexmath`, and `schema`. One rule did not justify an ESLint install. The wall-clock bans go beyond §5.8's letter but follow from L5. *(§5.8)*

### Schema

- **D7 — No schema-level defaults.** §4.6 says the validator rejects rather than repairs, so a file states every required field; a missing `hexSize` is an error, not 1. The defaults named in §4.5's comments are applied when content is created (`schema/src/defaults.ts`). This is also what makes the round trip byte-identical. *(§4.5, §4.6)*
- **D8 — Every object is strict.** Unknown keys are rejected, not dropped. A v0-style `player` block or an `isoRatio` in settings fails the load. *(§4.6, L7)*
- **D9 — Packed layers use Zod codecs.** In memory they are `Uint16Array` / `Uint8Array` / `Int16Array`; in files, canonical base64, little-endian. `parseProject` decodes, `serializeProject` encodes. `schema` has no DOM or Node, so base64 is a small pure-JS module. *(§4.5)*
- **D10 — `Id<K>` is a UUID v4 string cast to the spec's brand.** `z.uuidv4()` validates; the cast gives exactly `string & { readonly __kind: K }`. *(§4.5)*
- **D11 — `EntityPlacement.overrides` uses `ComponentData` itself.** Every component is already optional, so `Partial<ComponentData>` is the same type. Reusing the schema keeps one set of component fields in the reader manifest. *(§4.5)*
- **D12 — `serializeProject` writes 2-space-indented JSON in schema key order, with a trailing newline.** Diffable in git; layers are single base64 lines either way. *(§4.7)*
- **D13 — Semantic validation is a separate pass (`checkProject`).** Zod checks shape and single-field ranges. `checkProject` checks everything that needs two fields: references, layer lengths, `level <= maxLevel`, palette indices, ramp values 0..6, brain-local conditions only in brain transitions, region events only on map triggers and only for that map's regions, `startMode ∈ modes`, state and clip names. It returns every issue with a path and a stable code, so the editor can call it live. *(§4.6)*
- **D14 — Ids are unique per collection; placement keys, region ids, and trigger ids are unique project-wide.** `EntityMatch { by: 'placement' }`, `in-region`, and `set-trigger-enabled` carry no map id, so their targets must be unambiguous across maps. *(§4.5, §4.6)*
- **D15 — Variable operations are type-checked at validation as well as at runtime.** `add` needs a number variable, `toggle` a bool, `set` a value of the variable's type, `set-from` a source of the same type; ordering comparators apply to numbers only. §5.7 already rejects mismatches at runtime; catching them at load costs nothing and stops an author shipping an action that can never apply. *(§4.6, §5.7)*
- **D16 — `maxStacks` on a non-`stack` effect is rejected.** §4.5 marks it "'stack' only". *(§4.5)*
- **D17 — Every tier of an atlas must hold the same frame names.** Otherwise a `FrameRef` could resolve at one zoom and not another. *(§4.5)*
- **D18 — A clip may have fewer direction rows than `directions`** (but at least one, all the same length). How `mirror` reduces the row count is settled with animation playback in chunk 7. *(§4.5, §6.8)*
- **D19 — A ramp on a `maxLevel` cell is not a validation error.** §4.6 leaves ramp correctness to the Phase 3 lint. *(§4.6, §6.4)*

### Reader manifest

- **D20 — Field paths come from walking the Zod source.** `schema/src/walk.ts` lists every leaf: `Type.field`, `[]` for array elements, `{}` for record values, `<variant>` for a discriminated-union option. Named types (`.meta({ id })`) are walked once under their own name. There are 310 leaves. An empty marker component (`playerControlled`) is a leaf, because its presence is the datum. *(§4.4)*
- **D21 — Discriminators are leaves.** `Action<flag-set>.type` having a reader is precisely the guard against v0's inert actions: a variant cannot be added without naming the handler and its test. *(§4.4, §1)*
- **D22 — Test ids are checked per built chunk.** A manifest entry is `{ reader, test }`. Tests carry their id in the title, `[P2.cond.chance]`. `tests/readers.test.ts` requires the id to exist for every prefix in its `BUILT_PREFIXES` list, which grows as chunks are tagged. So the manifest states the plan for the whole foundation now, and each chunk must make its part true. *(§4.4, §4.7)*

### Ported modules

- **D23 — `hexmath/src/ported.ts` is v0.6.0 verbatim; `index.ts` holds adapters.** The scalar adapters (`cellCenterX`, `worldToCellIndex`, `neighborIndex`, …) restate the ported formulas without allocating, because L8 requires 0 bytes per tick in movement and collision and the ported functions return fresh objects. Each is tested for exact (`===`) equality with its original over the whole range. *(§1, L8, kickoff §4)*
- **D24 — `HexDir` 1..6 is the ported `AXIAL_DIRS` order:** 1 E, 2 NE, 3 NW, 4 W, 5 SW, 6 SE. *(§4.5)*
- **D25 — The world plane is the un-squashed hex plane.** The runtime calls the ported projection with `isoRatio` 1 and `size = hexSize`; the iso squash is applied only by `render`. Movement speeds and attack ranges are therefore isotropic in world units. *(§6.6)*
- **D26 — A\* changes from v0.6.0,** each required by the spec: square-grid branches removed (Q16); cells are dense indices rather than `GridPos` objects; `terrain.isWalkable(neighbor)` became `grid.connects(current, neighbor)` so cliffs and ramps decide passage (§6.3, §7.5); `maxExplored` defaults to 4,096 (§9.2); and the result reports why it stopped plus a path to the explored cell nearest the goal, which is what "truncated to the nearest reachable cell" (§9.2) needs. The heap, the lazy-deletion closed set, the cost model (entering a cell costs that cell's `moveCost`), and the cube-distance heuristic are unchanged.
- **D27 — The spatial hash keeps v0.6.0's five operations on a new layout.** `indexEntity` / `unindexEntity` / `reindexEntity` / `entitiesAt` / the cell-range scan become `insert` / `remove` / `update` / `queryCell` / `queryRange`. Buckets are intrusive linked lists over preallocated `Int32Array`s keyed by cell index, because v0.6.0's `Map<"col,row", Set<uuid>>` builds a string per move (L8). Pixel-rect filtering stays with the caller, which knows positions. *(L8, kickoff §4)*

### Fixtures

- **D28 — Emberfall is authored in code** (`fixtures/src/emberfall.ts`) with ids derived from readable names, and committed as `fixtures/emberfall.project.json`. A test keeps the two identical (`UPDATE_FIXTURES=1` rewrites the file). *(§8.9)*
- **D29 — Placeholder atlas pages are empty blobs until the bake exists.** The atlas lists every frame with its rectangle, but its page `AssetRef` is the SHA-256 of zero bytes with `byteSize` 0. The renderer draws engine placeholder shapes for a frame whose page cannot be resolved. Chunk 7's bake replaces the pages. *(§6.7, kickoff §3.6)*
- **D30 — `fixtures` restates two hex formulas** (cell center, offset → axial), because §4.3 lets it import only `schema`. A test checks them against `hexmath`. *(§4.3)*
- **D31 — Emberfall has no audio assets yet,** so no `FeedbackDef.sfx` or `MapDef.bgm`. They arrive with chunk 7's generated tones. *(§8.9)*

## Chunk 2 — Runtime Core

### Shape of the runtime

- **D32 — `Sim` is internal; clients hold a `Runtime` and read a `RuntimeView`.** `runtime/src/sim.ts` owns every subsystem and the tick. `createRuntime` wraps it in the five calls of §5.3. `@loreengine/runtime/view` exports types and constants only; the view object is built from getters and value-returning functions, so no mutating call is reachable from it (tested). *(§4.3, §5.3)*
- **D33 — The tick is twelve named slots plus housekeeping.** `TICK_SLOTS` is §5.4 verbatim. Systems register into a slot; timers run in slot 11 and dispatch in slot 12. After slot 12 come the deferred despawns and (from chunk 3) any deferred map change. A test registers a probe in every slot and checks the order. *(§5.4)*
- **D34 — `end-session` stops the clock.** Once an outcome is set, `tick` is a no-op; the first outcome stands. The spec does not say what follows `end-session`; a session that keeps simulating after victory could still kill the player. *(§4.5, §5.3)*
- **D35 — The runtime has no wall clock.** `snapshot()` takes `savedAt` from the caller (default: the epoch); `storage` stamps the real time when it stores a save. `Date` is banned in headless packages by the lint. *(§5.10, L5)*
- **D36 — A resumed session keeps the save's clock mode and RNG.** `opts.seed` and `opts.clockMode` apply to new sessions only. *(§5.3, §5.10)*
- **D37 — Recording is opt-in and capped.** `opts.record` keeps quantized frames and applied commands (tagged with their frame index) up to 216,000 frames (one hour); past that it stops with a diagnostic. §5.3 says the runtime records commands "beside the input frames"; an always-on unbounded recording would break L8. *(§5.3, L8)*
- **D38 — The foundation's one command is `test-actions`,** which runs an action list with no subject. It is the "test-only command" of §5.3 and is what the determinism stream uses for menu-style changes. *(§5.3)*
- **D39 — Caps the spec does not list:** 256 running timers, 256 queued commands per tick, 256 retained diagnostic messages (counters are exact), 1,024 retained presentation events. L8 requires every collection to be capped. *(L8)*

### Events and triggers

- **D40 — An event is five scalars** (`type, a, b, s, n`) in a preallocated ring of 4,096, so raising one allocates nothing. `a` is always the subject and `b` the other; the table is at the top of `runtime/src/events.ts`. *(§5.5, L8)*
- **D41 — `interacted`: the interactor is `subject`, the thing used is `other`.** §7.9c's ledge example runs `scripted-jump` on the player as `subject`, which fixes the roles. *(§7.9c)*
- **D42 — Presentation events are a separate channel.** `message`, `sfx`, `bgm`, `session-ended`, `attack-windup`, and the rest never reach triggers and are never read by the simulation. They sit in a ring with sequence numbers; each subscriber keeps its own cursor, so the view stays read-only and a client that renders less often than it ticks misses nothing. *(§5.6, §6.9)*
- **D43 — Trigger order is global triggers, then the current map's,** each in authored order. It falls out of subscription order (session scope first) and is now part of determinism. *(§5.5)*
- **D44 — An event pattern cannot match by `subject` or `other`.** Those are what the event defines for the trigger's conditions and actions, so such a pattern could never match. `checkProject` rejects it (`match-without-context`). This adds one validation rule to chunk 1's validator, with a new test; no chunk 1 test changed. *(§4.5, §4.6)*
- **D45 — `once` means fired, not matched.** A `once` trigger whose conditions fail has not fired and may fire later. *(§4.5)*
- **D46 — `health-crossed` thresholds come from the bound triggers.** The trigger system exposes the `belowFraction` of every loaded `health-crossed` trigger; the health system (chunk 6) raises one event per threshold crossed, as §7.10 describes. *(§7.10)*
- **D47 — Map changes are deferred to the end of the tick,** so subscriptions never change while events dispatch. *(§5.5, §6.5)*

### Conditions, actions, variables

- **D48 — Where an `EntityMatch` names several entities, a condition holds when any of them satisfies it.** `alive { by: 'tag', tag: 'enemy' }` is true while one enemy lives; `count-alive` counts them. "Alive" means present and not dead (a dying entity is present until `despawnAfterMs`). *(§4.5, §5.6)*
- **D49 — A brain-local condition evaluated outside a brain is false, with a diagnostic.** The validator already rejects it at load. *(§4.5)*
- **D50 — An action type with no handler is reported, not skipped silently.** Entity actions are registered by the chunks that own their state (spawn, despawn, teleport in chunk 3; the rest in chunks 5 and 6), as §5.6 describes. *(§5.6)*
- **D51 — Non-finite numbers are rejected by the VariableStore** like any type mismatch, so `add` can never store `Infinity`. *(§5.7)*
- **D52 — Milliseconds round to the nearest tick, and anything above zero lasts at least one tick.** 80 ms is 5 ticks; 1 ms is 1. *(§2)*

### Entities and saves

- **D53 — The entity store's core lands in chunk 2,** because conditions and `EntityMatch` need entities: generational ids, deferred despawn, the 8,192 cap, transform and health arrays. Chunks 5 and 6 add the remaining runtime-only state of §7.3. *(§7.3)*
- **D54 — A new entity takes the lowest free index; the generation is bumped when a slot is freed.** Lowest-free makes ids a function of the live set, and bumping on free makes an id stale the moment its entity is gone. *(§7.3, L5)*
- **D55 — The player is entity 0.** It spawns before the start map's placements. `entity-spawned` fires for the player's first spawn and for runtime spawns, not for placements at map load (a large map would flood the 4,096-event queue). *(§6.5)*
- **D56 — Authored components are shared, not copied.** Each entity points at its archetype's `ComponentData`; a placement with overrides gets one merged object at spawn. Overrides replace whole components. *(§4.5, §7.3)*
- **D57 — `ComponentPatch` and `SerializedEntity` are designed here** (the spec names them without a shape). A patch is a strict object of optional blocks (`id`, `transform`, `health` so far; chunks 5 and 6 add theirs). The current map saves full patches including entity ids; other maps keep only what lasts. *(§5.10)*
- **D58 — Restoring a save raises no events.** `map-loaded` fires when a map is entered, never on resume; otherwise a resumed session would restart every `map-loaded` timer and diverge from the uninterrupted run. *(§5.10, §5.12)*
- **D59 — The state hash is a hash of the snapshot** (plus the session outcome). So it covers exactly what a save holds: anything missing from the save is caught by the save-resume test instead of hiding inside the hash. Session-scope variables are outside it, as they are outside the save. *(§5.12)*
- **D60 — Content changed since the save:** a different `contentRevision` loads with a `save-content-changed` diagnostic; placements, variables, triggers, and archetypes that no longer exist are dropped and reported; a placement added since the save spawns into a free slot after every saved entity is back in its own. If the save's current map is gone, the session starts from the project's start map. A save from another project is refused. *(§5.10)*

### Storage

- **D61 — Projects are stored as their validated JSON text** and re-validated on every load, so the validator really does run "on every load and import". *(§4.6, §5.11)*
- **D62 — Blob pruning looks at every stored project.** Blobs are content-addressed and shared, so a blob is deleted only when no stored project references it. If any stored project fails to validate, nothing is pruned. *(§5.11)*
- **D63 — Storage refuses playtest saves and stamps `savedAt`.** Autosaves roll per project. *(§5.10, §5.11)*
- **D64 — `.loreengine` files are stored (not deflated) zips with a fixed timestamp,** so the same project exports to the same bytes. A referenced blob that is not in the store is left out and reported in `missing`; on import a blob whose bytes do not hash to its name is rejected. *(§5.11)*
- **D65 — `PlayerPrefs` is defined in `schema`,** because `storage`, `render`, and `audio` all need the type and may share nothing else. Malformed stored prefs fall back to defaults. *(§5.11, §6.9)*

## Chunk 3 — World (3A)

- **D66 — `World` is built per map load and precomputes a link table.** For each cell and direction it stores the neighbor index and a bitmask of the movement modes that may cross that edge. `connects(a, b, mode)` is a lookup; pathing, collision, and sight will all read the same table. The authored layers are referenced, never copied or written. *(§6.3)*
- **D67 — `edgeHeight` returns levels,** as the table in §6.3 states them (`L`, `L + 1`, `'sloped'`). `surfaceHeight` returns world units. *(§6.3)*
- **D68 — Ramps facing each other connect when their edges agree:** two high edges at the same height form a ridge, two low edges a valley. This follows from the rule and is in the table test. *(§6.3)*
- **D69 — `surfaceHeight` off the map is 0,** and `cellAt` is -1. *(§6.3)*
- **D70 — Lint lives in `runtime`** (`lint.ts`, exported through `runtime/view`), because it reuses the world queries; the editor only displays it. Unreachable areas are reported one warning per connected area with its size, at most 16 per map, the rest summarized. "Collider overlapping a cliff edge" means the collider circle crosses an edge of its own cell that its start mode cannot pass. *(§6.4)*
- **D71 — Leaving a map keeps health only where play changed it.** A placed entity at full health leaves no row in `changed`; a spawned survivor keeps its position and health. Entities already marked for despawn are not kept. *(§5.10, §6.5)*
- **D72 — A cross-map teleport needs a persistent target and moves every persistent entity,** as §6.5 says ("move every persistent entity across"). A cross-map teleport that matches only map entities is refused with a diagnostic: map entities cannot leave their map. It happens at the end of the tick, after events have dispatched (D47). *(§6.5)*
- **D73 — `teleport` within a map sets `prev*` to the new position** and raises a `teleported` presentation event, so the renderer skips interpolation (§6.6). It does not check that the destination is passable; the lint is the place for that. *(§6.5, §6.6)*
- **D74 — `spawn` at a region picks random cells of the region from the simulation RNG** (§5.8 names spawns as a consumer), trying up to 8 draws for a cell the archetype's start mode can stand on, and spawns at the cell's center. `spawn` at `subject` spawns at the subject's position. A region on another map, an empty region, or a missing subject spawns nothing and reports it. *(§4.5, §5.8)*
- **D75 — A map's `bgm` is requested when the map opens,** on entry and on resume, as a `bgm` presentation event with a 1 s fade. A map with no `bgm` leaves the music alone; silence is `change-bgm` with `null`. *(§6.10)*
- **D76 — The view-surface test's key list gained `world`.** `runtime.test.ts` (chunk 2) asserts the exact set of members on `RuntimeView`, so adding a read-only member means adding its name there. That is the one edit to an earlier chunk's test; the assertion it protects (nothing mutating is reachable) is unchanged. *(§9.6)*
- **D77 — The leak gate runs inside Vitest with `--expose-gc`** (`pool: 'forks'`, `execArgv`), and fails outright if `gc` is missing rather than skipping the heap check. *(§9.5)*
- **D78 — A second fixture, `buildElevation()`,** carries the two-map lifecycle tests and the render spike's scenes. Its spire is rock, so the fixture is lint-clean. *(§6.11, kickoff §3.4)*

## Chunk 4 — Render spike (3B)

- **D79 — The iso squash is `ISO_RATIO = 0.5`, a constant in `render/src/projection.ts`** (see N3). Height lifts by `z × pixelsPerUnit × zoom` with no squash, as §6.6 states. *(§6.6)*
- **D80 — `render` gets its hex geometry through `@loreengine/runtime/view`.** §4.3 lets `render` import only `schema` and `runtime/view`, but building hex meshes needs corner offsets. The pure helpers (`cornerOffsetX`, `edgeCornerA`, …) are re-exported from `runtime/view`, and `WorldView` gained `neighbor` and `heightIn`. Nothing mutating passes through. *(§4.3)*
- **D81 — An entity sorts by the front edge of its footprint, not its center.** §6.6 says each entity is "inserted after the strip containing its feet". Hex rows interlock, so a unit low in its hex overlaps the next row's tops, which would be drawn over its feet. The draw list samples five points on the front half of the collider circle and uses the frontmost row among cells the entity could be standing on (surface not above its feet). A unit just behind a cliff therefore still sorts behind it. *(§6.6)*
- **D82 — Within a strip, entities order by foot screen y, then entity index.** The index tie-break keeps the order stable frame to frame. *(§6.6)*
- **D83 — Cliff faces are drawn on the south-west and south-east edges only.** With a pointy-top hex and the camera looking north, the east and west faces are edge-on and the northern ones face away. A face spans from the cell's surface to its neighbor's along the shared edge, corner by corner, so sloped ramp sides come out as tapered faces. At the map's border the face drops to height 0. *(§6.6)*
- **D84 — Picking starts one level above `maxLevel` and refines by bisection.** The march is in quarter-level steps as specified; starting a level higher catches a ramp on a `maxLevel` cell, and 12 bisection steps between the last open step and the first hit give the exact surface point, which is what a ground order needs. *(§6.6)*
- **D85 — The spike draws with Pixi `Graphics`, not textured meshes.** Each strip is one `Graphics` of filled polygons, colored from the terrain's frame name; entities are vector figures sized from the collider and `sprite.scale`. The seven-vertex top geometry and its `FrameRef` are already built and tested (`buildStrip`), so chunk 7 swaps the fill for the atlas texture without touching depth order or picking. *(§6.6, kickoff §3.6)*
- **D86 — Draw order is applied as `zIndex` = position in the draw list,** so what Pixi draws is exactly the list the ★ depth-order test checks. *(§6.11)*
- **D87 — `pixi.ts` is the only module that imports `pixi.js`.** Projection, strips, draw list, picking, and sprite metrics are pure modules; the render tests import those directly and run in Node. *(§6.11)*
- **D88 — The camera works in CSS pixels;** the device pixel ratio belongs to the renderer. (The first screenshots were off-center because the camera took the back-buffer size.) *(§6.6)*
- **D89 — Input mapper conventions.** Binding codes are `KeyboardEvent.code` values, `Mouse0..2` for mouse buttons, and `Pointer` for the cursor. An `axis2` action reads bindings in groups of four: up, left, down, right. Diagonals are normalized. An action whose `kind` and `role` disagree, or with no role, drives nothing. The click role's press carries the `ClickOrder` the client resolved by picking (entities first, then terrain). *(§5.9, §7.9b)*
- **D90 — The client loop drops a backlog beyond five ticks** rather than replaying it, and caps one frame's elapsed time at 250 ms. *(§5.3)*
- **D91 — Occlusion silhouette, atlas textures, the tier pick, animation playback, feedback, particles, and the browser render bench are not in the spike.** They are chunk 7 (and the bench is listed under Known issues). *(§10)*

## Chunk 5 — Movement, sight, click orders (4A)

### Entity state

- **D92 — Runtime-only state is dense arrays indexed by entity index,** not sparse sets. §7.3 says "components live in sparse sets; the hot ones are struct-of-arrays". With an 8,192 cap, a typed array per field is a few megabytes in total, keeps iteration in index order (which determinism needs), and avoids a second indirection. Every array is reset when a slot is reused. *(§7.3)*
- **D93 — An intent is a unit direction (length ≤ 1); movement multiplies by speed.** So the `slowed` / `rooted` / restricted scaling of §7.4 is applied in one place. *(§7.4)*
- **D94 — `InputFrame.move` is in world-plane axes** (right is +x, down the screen is +y). §7.4 says the move vector is "screen-relative, converted to the world plane"; with a camera that only squashes y, the axes coincide, and the runtime cannot know the squash ratio (it is a render constant, N3). *(§5.9, §7.4)*

### Movement and collision

- **D95 — A substep never moves the center further than 0.9 × the collider radius.** §7.4 splits a displacement in two when it is longer than the radius. That alone still lets an extreme knockback tunnel, so each substep is also clamped. This is what lets the ★ cliffs-hold test throw knockbacks of up to 40 units per second. *(§7.4, §7.14)*
- **D96 — Blocked edges are read from the link table, not stored as segments.** §7.4 says they are "precomputed per map as segments". The link table (D66) already says which edges are blocked per mode; the segment ends are six offsets from the cell center. Collision tests the cell under the collider and its six neighbors, and skips everything when the circle is well inside its hex. *(§7.4)*
- **D97 — Collision is a push-out along the edge normal,** in up to three passes for corners; that is the slide. Knockback velocity also loses its component into the wall. If the circle is still inside something after three passes, the entity stays where it was. *(§7.4)*
- **D98 — Separation details.** Candidates come from the spatial hash and are sorted by index before use, because bucket order depends on history and a resumed session rebuilds the hash (L5). An entity with neither `movement` nor `motion` is immovable; one with `movement` but no `motion` has mass 1. Dead entities do not push. After a push the collider is run against blocked edges again, so being pushed obeys cliffs. *(§7.4)*
- **D99 — Flyers are at two levels above the surface from the moment they spawn,** and after every `place`. *(§6.3)*
- **D100 — `castSegment` samples the segment every 0.2 hex and bisects each cell change.** A cell's surface is a plane and the segment's height is linear, so testing where the segment enters and leaves each cell is exact. A corner clipped for less than 0.2 of a hex can be missed. Blocking terrain is an infinitely tall wall from the first point inside it. Entity hits use the spatial hash and return the nearest cylinder entered, ties to the lower index. *(§7.6)*
- **D101 — "B stands on a higher level than A" compares the ground under each,** and means more than half a level higher. Using the ground rather than `z` keeps a flyer from counting as high ground by flying. *(§7.6)*
- **D102 — An entity with `acquisition` but no `sight` sees with its acquisition range,** from 90% of its collider height. *(§7.6, §7.7)*

### Regions, acquisition, brains

- **D103 — Region events compare the cell an entity stands on with the cell it stood on after the last movement step.** Spawning inside a region is not entering it. A teleport is: `place` leaves the remembered cell alone, so the next movement step raises exit and enter. Arriving on a new map inside a region raises `region-entered`. *(§4.5)*
- **D104 — Acquisition only targets entities with health,** and never switches while it has a target (§7.7: "it keeps the target until…"). *(§7.7)*
- **D105 — One brain transition per tick.** Entering a state clears the entity's path and goal, runs `onEnter` with the entity as `subject` and its target as `other`, and raises `brain-state-entered`. Starting in the initial state at spawn is not "entering" it: no event, no `onEnter`. *(§7.11)*
- **D106 — Behavior details.** `wander` picks uniformly within the disc and skips a point it cannot stand on. `patrol` counts as arrived within 0.3 of a cell center; a region on another map does nothing. `chase` asks for a new path when the target has moved more than 1 unit from the path's goal. `flee` moves straight away while the target is within `distance`, and stops beyond it. `attack` faces the target; the swing arrives with chunk 6 through a hook. *(§7.11)*

### Pathfinding

- **D107 — An exhausted search walks its partial path and retries after 0.5 s.** §9.2 says that at 4,096 expansions the "request fails; brain retries after 0.5 s". A\* already knows the explored cell nearest the goal, so the walker sets off toward it and asks again 0.5 s later from wherever it is. On a large map a far click therefore makes progress instead of doing nothing. *(§9.2)*
- **D108 — String-pulling will not cross terrain costlier than the stretch it replaces.** §7.5 smooths "wherever the straight line crosses only connecting edges". Taken literally that cuts straight across lava that A\* paid a detour to avoid (the first run of the move-cost test did exactly that). A shortcut is also tested along two side lines 0.8 of the collider radius out, looks at most 24 cells ahead, and treats a corner crossing as blocked. *(§7.5)*
- **D109 — Searches run at the start of the movement step,** eight at most, in request order. A request made while one is queued just updates the goal. *(§7.5, §9.2)*
- **D110 — A path ends on the exact point asked for** when the goal is reached and was not truncated; otherwise on the last cell's center. *(§7.5)*

### Click orders

- **D111 — Ranges.** An attack order closes to the attack-primary attack's `aiRange` (or its hitbox reach) plus the target's radius; a use order to the target's `interactable.radius`; "move next to" to both radii plus 0.2. *(§7.9b)*
- **D112 — "Unreachable" is detected by a path toward the target ending out of range** with the target where it was; the order then cancels and the player stays at the closest reachable point. *(§7.9b)*
- **D113 — Holding the button re-issues a ground order every 6 ticks in the client,** which puts it in the recorded input stream, so replays reproduce it. An attack order repeats while the click role is held (chunk 6). *(§7.9b)*
- **D114 — A click on yourself, a dead entity, or an untargetable one does nothing** (`clickAction` returns `'none'`). The foundation's rows are attack, use, move-to; talk, pick up, and destructible attack arrive with their phases. *(§7.9b)*

### Saves and tests

- **D115 — `ComponentPatch` gained `motion`, `path`, `brain`, `target`, and `order`.** `motion` carries the previous position (blocked detection reads it) and the cell region events last saw; `path` carries the queue rank of a waiting request rather than its raw sequence number, so the save of a resumed session matches. Both were found by the mid-chase save-resume test. *(§5.10, §5.12)*
- **D116 — Two more edits to earlier chunks' tests.** `lifecycle.test.ts` took a reference position after spawning dummies on top of the player; separation now pushes the player off them, so the reference is taken before. `runtime.test.ts`'s view key list gained `clickAction`, `castSegment`, `canSee` (D76). *(§9.6)*
- **D117 — The benches run inside Vitest, not on a "production build".** The runtime has no build step (D2), so there is no separate production artifact to bench in Node; the same TypeScript is what ships to Vite. *(§9.1)*
- **D118 — `worldToCellIndex` returns `+0`, never `-0`.** Rounding a small negative coordinate produced `-0` for cell 0. *(§6.3)*

## Chunk 6 — Combat (4B)

### Attacks

- **D119 — An attack's timers first advance on the tick after it starts.** That makes the first active tick exactly `windupTicks` after the `attack-windup` event, which is what the telegraph-timing test requires. A windup of 0 ms is active on the tick it starts. *(§7.8, §7.14)*
- **D120 — The cooldown starts when recovery ends** (or when the attack is cut short by a dodge, a death, or a scripted jump). Cooldowns are kept per slot of the entity's `attacker.attackIds`, eight slots at most. Swinging an attack the entity does not own (a brain naming one outside `attackIds`) works but has no cooldown, with a one-time diagnostic. *(§7.3, §7.8)*
- **D121 — Hitboxes test against the victim's collider circle,** not its center: an arc's range and half-angle, a circle's radius, and a line's length and half-width are each widened by the victim's radius. *(§7.8)*
- **D122 — Only allies are spared when `friendlyFire` is off.** Neutrals and entities with no faction can be hit, as §7.8's wording has it ("it is not an ally, unless `friendlyFire` is on"). *(§7.8)*
- **D123 — Knockback needs a `motion` component** (that is what "knockback response" means in §4.5) and goes along the attacker's facing, divided by mass. *(§4.5, §7.4, §7.8)*
- **D124 — Victims are tested in ascending entity index,** so which 16 are hit when more are in reach does not depend on spatial-hash order. *(§7.8, L5)*
- **D125 — The no-hits-through-walls ray runs chest to chest,** at 60% of each collider's height, in projectile mode. A victim standing right at a ledge's rim can therefore be hit from below when `verticalReach` allows it. *(§7.8)*
- **D126 — Hitstop of N ticks freezes the N ticks after the hit.** The counter is set to N + 1 and drops at the end of every tick, the hit's own included. On the tick of the hit the animator still steps once, so the pose that holds is the impact pose (the active clip), not the windup's last frame. *(§7.4, §7.12)*

### Dodge and effects

- **D127 — Dodge details.** The cooldown runs from the start of the dodge. The dash lasts exactly its ticks (the timer counts after each tick of dash, so 3 units over 250 ms is 3 units). A dodge out of recovery ends the attack. The i-frame effect covers contact from the very tick the dodge starts. *(§7.9)*
- **D128 — The two engine-owned effects are named `@iframes` and `@airborne` in saves.** `@airborne` carries the invulnerable flag and all four restrictions. *(§7.9, §7.9c)*
- **D129 — `stack` renews the duration as well as adding a stack, and a periodic payload runs once per stack.** Three stacks of a poison hurt three times as much. §7.10 says effects "follow their stacking mode" without saying what a stack does. *(§7.10)*
- **D130 — `per-source` keeps one instance per applying entity; `global` shares one.** The source of an `apply-effect` is the action's `subject`. The 32 cap refuses any new instance, not only an `independent` one. *(§4.5, §9.2)*
- **D131 — `modify-health` ignores the invulnerable flag.** §7.10's reader table gives that flag one reader, attack contact. Lava still burns a dodging player; a blow does not land. *(§7.10)*

### Health, terrain, jumps, animator

- **D132 — `health-crossed` compares health with what the health step last saw,** so one event fires per listened threshold crossed between steps, however many blows it took. It fires on falling only. *(§7.10)*
- **D133 — An entity with no `onDeath` component despawns at once when it dies.** One that is dying when its map unloads is recorded as removed. *(§7.10)*
- **D134 — Terrain contact fires at once on stepping on, then every `everyMs`;** stepping off resets it. Only entities in walk mode count as standing on terrain. *(§7.10)*
- **D135 — `apply-impulse`.** `away: 'other'` pushes the target directly away from the other entity (or, when the target is the other, away from the subject). `away: 'facing'` pushes along the facing of the subject, or the target's own when there is no subject. *(§4.5)*
- **D136 — A scripted jump's arc is a parabola whose midpoint is `apex` above the higher end.** In flight the entity raises no region events (it is over cells, not on them); the landing does. A jump is refused for a dead entity or one already airborne. *(§7.9c)*
- **D137 — Animator.** A scripted jump's `clip` ranks just below death. An attack clip the entity's animation set does not have falls back to idle. A cue fires when the frame changes onto it, including frame 0 on entering the clip. *(§7.12)*
- **D138 — Who raises feedback.** The runtime raises a `feedback` presentation event for an attack's `feedback.hit`, the victim's `onHurt`, a death's `onDeath`, and `play-feedback`. The windup feedback is not raised as its own event: the renderer reads it from the attack named by `attack-windup`, because its ground indicator needs the attack's hitbox. The reader manifest entry for `AttackDef.feedback.windup` moved to `render/feedback` accordingly. *(§6.9)*
- **D139 — The `attack` behavior picks once per swing** (the next in sequence, or one seeded draw) and waits for that attack's cooldown and range. Range is `aiRange` (or the hitbox's reach) plus the target's radius. *(§7.11)*
- **D140 — An attack order swings once and ends, unless the click role is held.** Pressing an attack button or dodging cancels the order. *(§7.9b)*
- **D141 — Four more edits to earlier chunks' tests,** all because combat is now live: two chunk 5 order tests assumed the hero would stand in range without swinging (the swing's knockback moves the target); one chunk 5 movement test poked `speedScale`, which the attack step now owns; one chunk 2 save test compared the health block exactly, and it gained fields. *(§9.6)*

## Chunk 7 — Presentation (rest of 3B)

- **D142 — Placeholder art and sound are generated in code** (`fixtures/src/art.ts`): one small SVG per atlas frame (hex tops, a cliff face, figures posed per clip and frame, a spark) and four synthesized WAVs. Emberfall lists them as `vectorSources` and `audio`, its feedback has `sfx`, and its map has `bgm`. The pure SHA-256 moved from `storage` into `schema` so `fixtures` can compute blob ids. *(kickoff §3.6, §8.9)*
- **D143 — Emberfall's atlas pages stay empty in the project; the client bakes at startup.** The bake is derived and can always be rebuilt (§4.5), so the fixture carries the sources and frame names and the player bakes them in the browser into in-memory pages. The editor's asset panel (chunk 9) is where a bake is written back into a project. *(§6.7)*
- **D144 — The bake is split into a pure core and a browser half.** `bake.ts` reads each SVG's size and anchor, shelf-packs, and assembles the `AtlasDef`; rasterizing, PNG encoding, and storing are injected as `BakeTools`. `bake-browser.ts` supplies the `<img>` + canvas versions. The ★ bake test runs the core in Node with fake tools. *(§6.7, §6.11)*
- **D145 — A frame's pixel size is its SVG's declared size times the tier scale,** and frames are packed at the largest tier so every tier puts each frame on the same page. *(§6.7)*
- **D146 — Direction convention.** Direction `k` of `N` faces the angle `k × 2π / N`: 0 is east, growing toward +y (down the screen). A clip's rows are its directions in that order. With `mirror` on, only directions with a non-negative cosine have rows (ascending `k`), and a left-facing direction is drawn from its mirror image's row, flipped. One direction with `mirror` flips when facing left. A clip with fewer rows than directions uses its first row (D18). *(§4.5, §6.8)*
- **D147 — The tier is picked from the zoom alone** (the smallest at or above it), not from the device pixel ratio. *(§6.6)*
- **D148 — The feedback system is pure state** (`feedback.ts`): flashes, summed and capped shake, a 1,024-particle pool, ground indicators. The renderer draws it and the mixer hears it through an `AudioSink`. It runs on real time (the client's frame delta), with its own random generator. *(§5.8, §6.9)*
- **D149 — A burst that does not fit the pool is skipped whole,** as §6.9 says, rather than partly emitted. Particles fly away from whoever caused the feedback when there is a source, within the preset's `spreadDeg`. *(§6.9)*
- **D150 — A ground indicator lasts the longer of its `groundIndicator.ms` and the attack's windup,** so a telegraph never vanishes before the blow. It is drawn just above the terrain of the attacker's strip, which means it also tints units standing in front rows of the danger zone. *(§6.9)*
- **D151 — The occlusion silhouette is not masked.** A covered unit (the terrain picked at its lower body is in front of it) gets a tinted, translucent copy of its sprite drawn on top of everything. §6.6 asks for it "masked to the covered part"; the unmasked copy also lightly tints the visible part. Capped at 4, player-controlled and persistent entities only. *(§6.6)*
- **D152 — Flashing as an outline is not drawn yet.** The `flashing: 'outline'` preference is stored and passed through, but the renderer tints in both modes. *(§6.9)*
- **D153 — The mixer takes an AudioContext-shaped object,** so its tests use a fake context. Music is not one of the 24 voices. A voice is released on its `ended` event or when its asset's `durationMs` has passed. Music asked for before the gesture or the decode is remembered and starts when both have happened. *(§6.10)*
- **D154 — The HUD prompt asks the runtime what the interact key would use** (`view.interactTarget()`), so the prompt and the key can never disagree. Health bars sit over damaged entities only; the player's health has its own bar. *(§6.9)*
- **D155 — Edits to earlier tests, all from the fixture gaining assets and music:** the chunk 2 `change-bgm` test now reads the last two `bgm` events (the map's own music is requested first); two chunk 2 storage tests count Emberfall's new blobs; the view key list gained `interactTarget` (D76). *(§9.6)*

## After chunk 7 — finish and fix (playtest leak gate, render bench)

Done after the 14:59 hard stop: the worker was down from about 12:31 to 18:09 GMT+7, and E asked to try again. No new chunk was started.

- **D156 — The playtest leak gate and the render bench are browser checks** (`tools/browser-checks.mjs`, driving `packages/player/bench.html` in the production build), because both need a real WebGL context. The leak gate starts and stops the player's client 50 times on the same host, with a real click each time (which unlocks audio and plays a sound), and fails unless renderer textures, audio nodes and canvases return to baseline after every stop and the heap after GC stays within 5% between cycle 10 and cycle 50. It is part of `npm run gates` (`npm run check:browser`). It stands in for the editor's playtest until chunk 8 has one; that playtest should run the same cycles. *(§9.5)*
- **D157 — Bug found by the leak gate: a second client on the same host saw a 150 px tall viewport.** `startClient` set `host.style.position ||= 'relative'`, which overrode a stylesheet's `position: fixed`. Once the first client removed its canvas, the host collapsed, and the next client measured the default canvas height. The client now sets `relative` only on a host whose computed position is `static`. The gate now also checks every cycle's camera size. Also fixed: the renderer destroyed its atlas textures before the scene, which PixiJS warned about ("textureSource destroyed while still bound"); it now destroys the scene first. *(§9.3 Playtest scope)*
- **D158 — How the render bench measures.** A 128 × 128 map with Emberfall's terrains (plateaus at levels 1–3, ponds), the baked atlas art, a 1,280 × 800 viewport at zoom 1 and 0.5, the camera panning a little each frame, 20 warm-up frames not counted. It reports two numbers per zoom: the CPU cost of building and submitting a frame, and the same with `gl.finish()`, which adds rasterization. In the cloud container rasterization runs in SwiftShader, on the CPU, so neither number stands for E's machine with a GPU. It measures and reports, and does not fail on the 8 ms target (kickoff: the first bench establishes the numbers). *(§9.1)*
- **D159 — `npm run bench` pointed at a `tools/bench.mjs` that never existed.** It now runs the tick bench (`packages/runtime/test/budget.test.ts` with console output). *(housekeeping)*
- **D160 — The leak gate reads the heap through the DevTools protocol** (`HeapProfiler.collectGarbage`, then `Runtime.getHeapUsage`), not `performance.memory`, which is bucketed and moved by ±7% between runs. The precise reading is what showed a steady ~12 KB per cycle (N9). The baseline is taken at cycle 10, after caches and JIT have warmed up. *(§9.5)*

## Chunk 8 — Editor shell (5A)

Started at E's request after the hard stop ("you only used like 9% of your 5-hour limit. I intend to use all of them").

- **D161 — The heap gates run Chromium with `--js-flags=--stress-flush-code`.** Measured over 100 editor Play/Stop cycles without it, the heap after GC climbed about 35 KB per cycle to cycle 50, then dropped below its cycle-10 size by cycle 60, and climbed again: V8 keeps compiled code and flushes it on its own schedule, so a cycle-10 to cycle-50 comparison measured where that sawtooth happened to be. With the flag V8 drops compiled code at every full GC, and the gate measures retained objects. The threshold (5%) and the cycle counts (baseline at 10, end at 50) are unchanged. *(§9.5)*
- **D162 — The editor keeps one playtest renderer.** `PixiRenderer` gained `attach(view)` and `detach()`; `startClient` takes a borrowed `renderer`, and on stop detaches it, removes its canvas listeners and takes its canvas out of the host instead of destroying it. Detach releases everything drawn for that playtest (strips, sprites, frame textures, owned pages, atlas index), so the textures count still returns to zero. The reason is PixiJS's per-renderer growth (N9). *(§9.3, §9.5)*
- **D163 — Bug fix in the renderer: destroyed strips and sprites kept their GPU data.** PixiJS's `destroy({ children: true })` keeps a Mesh's geometry and a Graphics' own context, and `Geometry.destroy()` keeps its buffers unless asked. Every rebuilt strip therefore left three buffers behind, harmless while renderers were short-lived, but the editor's canvas rebuilds strips on every edit. All tree destruction now goes through `release()`, which destroys geometries with their buffers and owned contexts. Found by the leak gate (60 buffers per Play/Stop). *(§9.3, law L8)*
- **D164 — The canvas draws a map preview, not a runtime (spec 8.3).** `MapPreview` has the shape of the runtime's read-only view, built from the headless `World` the game uses plus the map's placements (standing idle on the surface; flyers `FLY_LEVELS` up) and the player start (drawn as the player archetype). `PixiRenderer` draws it unchanged. Each placement slot's entity id changes generation when what stands there changes, so the renderer rebuilds that sprite. The editor never holds a runtime outside a playtest. *(§8.3)*
- **D165 — `castTerrain` is a pure function in `@loreengine/runtime/view`.** It is the terrain half of `Sight.cast`, moved out unchanged (allocation-free; the zero-alloc gate still covers it), so the editor's sight overlay uses the game's own test. `FLY_LEVELS` and the attack phase constants are exported there too, for the preview and the debug overlay. *(§7.6, §8.3)*
- **D166 — `Runtime.setClockMode(mode)` is new.** Spec 8.8 has pause and step "switch the runtime to stepped mode", but the runtime API of §5 sets the clock only at creation. The switch is only valid between ticks, drops pending steps when leaving stepped mode, and is recorded (`Recording.clock`, with the frame index) so a replay switches at the same point. The clock mode only decides whether a tick advances, so recorded frames replay identically. *(§5.12, §8.8)*
- **D167 — Repro files are the runtime's `Recording` plus a header:** `format: 'loreengine-repro'`, `version: 1`, `start` (for Play from here: map and position, or null), and the `stateHash` the replay must reproduce. `parseRepro` checks the shape by hand; `replayRepro` refuses another project or revision; `projectForStart` makes the start-moved copy. The determinism tests read and replay the same format, and a repro saved by the editor's playtest in Chromium replays in Node to the same hash (checked by hand during the session). *(§8.8)*
- **D168 — The undo-integrity test runs twice, because 500 commands exceed the 200-command cap.** Spec 8.10 asks for 500 random commands then "undo all" restoring the layers, but 8.7 keeps 200. One run makes 200 commands and undoes all of them back to a byte-identical project (the whole project, not only layers); the other makes 500, and undo reaches exactly the state after command 300; redo returns to the end in both. *(§8.7, §8.10)*
- **D169 — Tool rules where 8.5 is silent.** Raise and lower change a cell at most once per stroke (dragging back and forth does not stack). Flatten also removes ramps. A ramp keeps its cell's level as the low edge and rises toward the drag direction (the nearest of the six). Painting a terrain missing from the map's palette appends it, and undo removes it. A stroke that changes nothing records no command. Region cell lists are written sorted by cell index after a stroke. *(§8.5)*
- **D170 — Playtest start.** Play deep-copies the project through the project file format (headless, exact for the typed-array layers), snapshots a fresh runtime as a `playtest` save kept in memory, and starts the client from that save with recording on and a new seed each Play (the repro keeps it). Restart is Play again. Play from here starts on the hovered cell, else the view's center, facing as the map's start does. *(§8.8)*
- **D171 — Placement overrides are edited as JSON in the inspector until chunk 9,** validated with the schema's `ComponentDataSchema` before the command runs. Position and facing are plain fields. *(§8.5, §8.6)*
- **D172 — Persistence.** On open the editor loads the most recent project in IndexedDB, else starts from Emberfall and stores it; Emberfall's art and sound blobs are stored so asset refs resolve from storage. The autosaver writes 2 s after the last change; `contentRevision` moves on just before each write. Live strokes change the project as the pointer moves and record one command on release. *(§8.7)*
- **D173 — Overlays are drawn on a 2D canvas over the PixiJS canvas,** in the editor and in the playtest, projected with the renderer's camera. The playtest's debug layer reads only the runtime's view (plus a headless `World` of the current map, for blocked edges). The sight overlay aims at a target the player archetype's height, standing on each cell. Blocked edges are edges a walker cannot cross although both cells are walkable. *(§8.5, §8.8)*
- **D174 — No Lovable design system in the repository (kickoff §4), so plain CSS** in the spec's cream-and-ink language, in one stylesheet. *(§8.4)*
- **D175 — Map creation, resizing, and the project file import/export UI are not in chunk 8.** 8.5 lists canvas tools only; storage already has `exportProjectFile` / `importProjectFile`. The database list on the left shows counts; its editors are chunk 9.
- **D176 — Keyboard:** tools B, R, L, F, M (ramp), G (region), P, V; `[` and `]` change the brush; Ctrl+Z, Ctrl+Shift+Z / Ctrl+Y; Delete; Ctrl+D duplicates; Space+drag, right-drag or the arrows pan; the wheel zooms. Esc leaves a playtest. While a playtest runs the editor ignores keys. *(§8.4)*
- **D177 — The browser checks drive the editor through its UI.** The playtest leak gate clicks Play, clicks the stage (audio unlock, a move order, a sound), clicks Stop, 50 times, and also fails if the document changed. The standalone player's cycles keep their count and viewport gates. *(§9.5)*
- **D178 — Edits to earlier code paths, none to earlier tests:** `Sight.cast` now calls `castTerrain`; `Recording` gained `clock`; the renderer's tree destruction goes through `release()`; the client can borrow a renderer and art. Every earlier test passes unchanged. *(§9.6)*

## Chunk 9 — Database editors (5B)

- **D179 — The editor imports `zod` and `fflate` directly.** Generated forms read the schema source (Zod's definitions and registry), and the asset panel opens zip files. The boundary test's allowed-imports table for `editor` gained both (an addition to an earlier test's table, not a weakening). *(§8.6, §9.6)*
- **D180 — Forms are generated at run time by walking the Zod schema** (`packages/editor/src/forms/model.ts`): strict objects become field groups, discriminated unions a variant picker plus the variant's fields, plain unions a type picker, literals a select, numbers inputs with the schema's bounds, arrays reorderable lists, records key/value rows, nullable a "none" box, optional fields "+ Add" / "×" sections, empty objects markers, codec layers "edited on the canvas". FrameRef fields get atlas and frame pickers. *(§8.6)*
- **D181 — Id fields name their database by key, or by exact path where the key is ambiguous.** The schema's `id()` helper keeps its kind only in the type system, so the editor maps `archetypeId`, `attackIds`, `statusId`, … (and `Condition<relation>.a`, `AttackDef.feedback.hit`, …) to databases. A test fails if any id field in the schema has no mapping, so a new reference cannot ship without a picker. The hot file was not touched. *(§8.6, L4)*
- **D182 — ★ Every variant authorable** (`[P5B.forms.every-variant]`): every discriminated-union variant reachable from `ProjectSchema` (conditions, actions, behaviors, payloads, entity matches, hitboxes, variable ops, event patterns, …) has a generated form with no unsupported part, and the value a new one starts from parses against that variant's schema. *(§8.10)*
- **D183 — Starting values:** required fields only; a reference takes the first item of its database; a FrameRef the first atlas and its first frame; a number its minimum (just above an exclusive one); a literal its first value; arrays their minimum length. *(§8.6)*
- **D184 — A database's whole array is the draft.** Matrix and grid edits across items stage together with form edits. Save checks every item against its schema, then the whole project with the draft in place (`checkProject`); it is refused while the draft adds a problem the project did not already have. A refused save leaves the project untouched. A save replaces the array with a copy and counts as a change (canvas refresh, autosave), and is not on the undo stack (§8.7). Deleting is staged like any edit and refused at Save while something still uses the item. Settings and trigger lists work the same way. *(§8.6, §8.7)*
- **D185 — "Preview" plays the draft on the player** (the sample entity, §8.6): a playtest of a copy with the unsaved item swapped in, repeating `apply-effect` or `play-feedback` on the player every 2 s. A particle preset plays through a feedback made in the copy only. The document is never touched. *(§8.6)*
- **D186 — Attack preview:** the hitbox outline (`hitboxOutline`, as the telegraph draws it) on a small hex grid with the game's squash, the attacker facing east, and a windup / active / recovery bar to scale. **Animation preview:** each clip played from the shared art's first tier, one cell per direction row, at the clip's `frameMs`. **Terrains:** a passability matrix (walk, swim, fly, blocks sight, blocks projectiles, cost) above the form. **Factions:** the N × N relation grid, row toward column. *(§8.6)*
- **D187 — The asset panel applies imports at once** (not staged): files are content-addressed blobs in IndexedDB (in page memory when it is unavailable). An asset is named by its path (as the fixtures' are). A file whose name matches an existing asset's, with or without its extension, replaces that asset's bytes and keeps its id, so references survive re-imports. Image size and audio length are measured on import. Removal is refused while the asset is used. An SVG belongs to one atlas at a time; a new atlas has a placeholder tier until baked. **Bake** stores the page PNGs and writes the baked atlases back into the project, with overflow atlases appended (N8); the canvas and later playtests switch to the new art. *(§6.7, §8.6)*
- **D188 — Placement overrides use the generated component form,** sections added and removed as on archetypes, replacing chunk 8's JSON box (D171). Apply is one canvas command (undoable), because placements are canvas edits. *(§8.5, §8.6)*
- **D189 — Trigger editor:** the open map's triggers and the project's global triggers, each list labeled "When <event>", each trigger a generated `when` / `given` / `then` form. A region event on a global trigger is refused at Save by the project check. *(§8.6)*
- **D190 — Left out of chunk 9:** a "used by" index for friendlier delete messages (the project check's message is shown); undo for database edits (the spec says Save and Cancel); map creation and resizing (D175). *(§8.6)*

## After chunk 9 — E's checks on E's machine

- **D191 — Tooling for running the checks outside the cloud container.** Playwright (1.63.0, the version the container's browser was built for) is now a dev dependency, and `package.json` says Node 22 or newer; the container had Playwright preinstalled, which hid that the repo did not list it. The browser checks gained `--bench-only` (skip the leak gates) and `--gpu` (the render bench in a visible Chromium on the machine's GPU, without SwiftShader), combined as `npm run bench:render`. The bench now prints the WebGL renderer it ran on and marks a software renderer, so a number measured without a GPU cannot pass for one. A root README has the set-up and run commands. *(§9.1, D158)*

## After E's spike review

- **D192 — The camera pitch** (`render/src/projection.ts`): `DEFAULT_CAMERA_PITCH` 55°, `ISO_RATIO` = sin(pitch), `HEIGHT_RATIO` = cos(pitch), applied in `projectY`, `screenY` and `worldYAt`, so terrain, picking, depth order, occlusion, overlays and the editor all follow. Sprites stay upright billboards at their pixel size. `setCameraPitch` (20°..80°) and `setProjectionRatios` exist for comparisons and tests; the player page reads `?pitch=` (`spike` for the first camera). Earlier render tests changed with it: the exact-number projection, strip, cliff-face and feet tests now include the height ratio; the height-aware picking test runs at the spike's exact projection with all its original assertions, and at 55° and 70° with all but "a flat pick lands two rows north", which only a shallow camera makes true; the occlusion test keeps its original expectations at the spike's projection and adds the 55° case, where the camera sees over a level-2 plateau and a level-6 one covers the unit again. *(§6.6, §6.11, N10)*

## N6 follow-up — the height model after Catlike Coding's Hex Map

- **D193 — Proposal: adopt the elevation model of Catlike Coding's Hex Map, part 3 ("Elevation and Terraces"), with the movement rules of parts 15 and 19.** What the tutorial does (read 20 Nov 2026): each cell has an integer elevation; its inner hex is a flat, solid region at that height, and the band between neighbors (edge "bridges" and corner triangles) blends them. An edge is *flat* when the two levels are equal, a *slope* when they differ by exactly one (drawn as terraces: two flat steps), and a *cliff* when they differ by more. Movement crosses slopes and never cliffs (part 15, "Avoiding Cliffs"), and a slope costs twice a flat edge (10 against 5). There are no ramp tiles.
  **What it would mean here:** walk and swim connect across a level difference of at most one; `MapDef.layers.ramp` goes away (schema 3, with a migration that drops ramps); the surface height is flat on each inner hex, terraced on slope bridges and blended in corners, with vertical faces on cliffs, and that one function feeds movement, sight and the renderer, as §6.3 asks. The renderer draws inner hexes, bridges, corners and cliff faces in its row strips; the editor's Ramp tool goes (a "ramp" becomes a row of in-between cells, as wide as it is painted); the "ramp leads nowhere" lint goes. N6 dissolves: wide ramps exist by construction, and the surface is continuous across every walkable edge.
  **The gameplay change E decides on:** every one-level step becomes walkable, so a blocking cliff needs two levels or more. The Warcraft III pattern of a one-level cliff with a ramp as the only way up becomes a two-level cliff with a row of middle-level cells. Open questions for E: (1) pure Catlike rule, or a hybrid where one-level edges stay cliffs unless painted walkable; (2) terraced slopes (the tutorial's look) or smooth ones; (3) build it now, or review a design first. **E, 20 Nov 2026: (1) pure Catlike, (2) terraced, (3) build it now; E reviews the screenshots and the editor afterwards.**

- **D194 — The elevation model, built** (`runtime/src/world.ts`). Every cell has a level; its inner hex, `SOLID_FACTOR` = 0.75 of its size, is flat at that level (Catlike uses 0.8; 0.75 gives the terraces room at the 55° camera). `edgeType(a, b)` is flat (same level), slope (one apart) or cliff (two or more). The link table gives walk and swim across flat and slope edges, never across cliffs; fly ignores levels; terrain passability applies on top, as before. `surfaceHeightIn(cell, x, y)` is the one height function: the inner hex is flat; a half bridge toward a slope neighbor follows `terraceFraction` (with `TERRACES` = 2: rise, step, rise, step, rise, as five equal parts); toward a cliff or off the map it stays flat to the border; corner regions blend the three cells by barycentric weights in the triangle of their inner corners, terraced when all three are linked, a straight blend between the two linked ones otherwise, and flat for a cell linked to neither. A "chain" corner (A–B and A–C linked by slopes, B–C a cliff) is split between B's and C's sides, so it has a small vertical step inside the corner, as in Catlike. An off-map neighbor never blends (found by the continuity test at map corners). The renderer, sight, movement and picking all read this function, as §6.3 asks. *(§6.3, N6, D193)*
- **D195 — Schema 3** (`schema/src/project.ts`, a hot file, approved under N6). `MapDef.layers` is `{ terrain, level }`; the ramp layer is gone. `parseProject` migrates a schema-2 file on load (`migrateSchema2`: drops each map's ramp layer, sets schema 3.0); a ramp cell keeps its level, its low edge, so next to a cell one level up it becomes a slope. `parseSave` accepts a schema-2 save by rewriting its header (saves never stored ramps). A schema-3 file with a stale ramp layer is refused by the strict object, and the newer-version message now uses `SCHEMA_VERSION`. `emberfall.project.json` is regenerated. *(§4.5, §4.6)*
- **D196 — Fixtures re-authored for slopes.** Emberfall: the stacked ramps up to the plateau became `step`, a 1 × 2 strip of level-1 stone at (19, 10), the only way up; the broken ramp became `ledge`, a 3 × 2 level-2 dirt shelf at (4, 5) with no way up, which keeps one lint warning in the fixture (`unreachable-area`, 6 cells). Elevation fixture: the terrace's ramps became a 1 × 3 level-1 `step` at (5, 3) with `on-step` standing on it; the terrace is walkable from all sides now. The lint rule `ramp-leads-nowhere` is removed with ramps. *(§10 fixtures)*
- **D197 — The renderer draws the same surface** (`render/src/terrain.ts`, `pixi.ts`). Each cell draws its inner hex, six half bridges cut where the terraces turn, and six corner quads as a bilinear grid (1 × 1 where the 3 × 3 probe is level, 4 × 4 where it blends); every vertex is placed at `surfaceHeightIn`. Where a chain corner steps, the diagonal vertices are doubled per side and stitched with a small quad, so there is no crack. Cliff faces hang from the camera-facing borders (south-west, south-east), sampled finely in the corner shares so they follow both surfaces. Triangles are split into flats and rises; rises are drawn tinted (`RISE_TINT`) so the terraces read at 55°. The hex outline used by highlights is the full border. The top art is sampled by each vertex's offset from the cell centre, so the texture runs continuously over bridges and corners. *(§6.6)*
- **D198 — The editor without ramps.** The Ramp tool (M) and its arrow preview, the ramp labels in the Levels overlay and the debug coordinates, and the hover readout's ramp text are removed; Flatten no longer clears ramps; hints say "one level apart is a walkable slope; two or more is a cliff". The player page's readout drops its ramp text. *(§8.7)*
- **D199 — Test edits for D194–D198** (logged because tests changed; no assertion was weakened to get green). Removed with the feature: the ramp edge-height table, ramp walking and stacking, head-on ramps, ramp sides, the N6 half-level-gap measurement, the ramp-leads-nowhere lint test, the editor's ramp-direction test. Replaced: the connection table is now edge types for levels 0..15 plus walk tables; symmetry runs over levels 0..4 and every direction; Emberfall's plateau is reached only through its step; the terrace is reached through a level-1 cell; "with the ramp removed" became "with every level-1 cell lowered", same assertion (no path, stop at the closest point). The movement test "z follows a ramp continuously" had a fixed 0.03 per-tick bound; terraces rise faster than a ramp did, so it now bounds z's climb by the steepest terrace rise times the distance moved, which still fails on any jump. The region test used to walk east inside the plateau; east now crosses a slope onto the terrace, a real region change, so it walks north for 20 ticks instead. The editor's lint test and the fixture test now look for the ledge. New: terrace profile values, cliffs flat to the border, wide steps connect sideways (N6's case), a level-1 pinnacle is reachable and a level-2 one is not, schema 2 migrates and a stale ramp layer is refused, ★ continuity on random level 0..3 maps at a range of t, continuity everywhere for 0/1-level maps, and render tests that every mesh vertex lies on the runtime surface, the faces cover the camera-facing borders, a one-level step has no face, and picking lands on slopes. *Not done:* Catlike's slope movement cost (twice a flat edge); A* still costs cells, not edges. A follow-up if slopes should slow paths. *(§6.11, kickoff "never weaken a test")*
- **D200 — E's render bench, and a favicon.** E ran `npm run bench:render` on an Apple M1 Pro (ANGLE on Metal): mean 0.27–0.86 ms per frame against the 8 ms budget; numbers in `PROGRESS.md`. Its only console problem was a 404 for `/favicon.ico`, which a visible Chromium requests and a headless one does not (reproduced here under a virtual display). The player, bench and editor pages now declare an empty inline icon (`<link rel="icon" href="data:," />`), and the browser checks print the URL of each console problem. *(§9.1, D191)*

## v0.2 — the LoreEngine UI (21 Nov 2026, Claudia)

- **D201 — The editor wears the LoreEngine Design System v2** (`editor/src/ui/tokens.css`, `styles.css`; the system lives as E's Design System artifact "LoreEngine"). The map canvas fills the window; the top bar, the left panel, the inspector and the status bar float over it as glass panes (the same grid areas as before, now with a 12 px gutter), and the databases pane is stronger glass. Type is Plus Jakarta Sans for reading and Departure Mono for labels, counts and the wordmark; both are SIL OFL 1.1 and ship with their licenses in `editor/src/ui/fonts/`. Toggled buttons and the selected row use the Tosca tint; ▶ Play is the one primary action, with the Tosca-to-Electric-Purple gradient and the hard outline. **Class names and markup are unchanged**, so the tests and the browser checks did not need edits. **One deviation from the design system:** editor glass is 82% opaque with `saturate(140%)` instead of 72% and 180%, because the map behind the panes is far busier than the ambient glow the system was tuned on (at 72% the inspector took on the dirt's brown). *(spec 8.3; design system README "Color")*
- **D202 — Dark theme only, for now.** The renderer takes its background color once, when it is created (`PixiRenderer.create({ background })`), so a live theme switch would need a renderer method or a transparent canvas. The canvas uses the `--canvas` token, `#0b0e0d`. Light theme: v0.3 list (`V0.2_PLAN.md`, V4).
- **D203 — A placeholder skin for the HUD** (`player/src/hud.ts`): glass pills for the prompt and messages, a pill health bar, the outcome banner in Departure Mono. Only inline styles changed, not the HUD model. The standalone player page loads no web fonts, so it falls back to system fonts; in the editor's playtest the editor's fonts apply. In-game UI is per game in the long run (Lexie's UI kit), so this is a stand-in. **The HUD has no backdrop blur**, unlike the editor's glass: the game canvas redraws every frame, so a blur under the HUD would be paid inside the 8 ms frame budget. The HUD uses an 86% opaque fill instead.
- **D204 — Overlay colors on the canvas:** the brush outline and the selection ring are Tosca Strong (`#5fe3c6`), and the erase brush is the design system's danger (`#f59a86`). Warnings stay orange, blocked edges red and the region palette as it was: those are data colors, and they read well on the dark canvas.

## v0.2 — Civ-style terrain (24 Nov 2026, Claudia)

- **D205 — Terrain looks like Civilization V and VI: world-tiled ground textures blended across hex borders, not one picture per hex.** E, 24 Nov 2026: "Civ-style terrain NOW." **Why:** loading Lexie's Dordogne hexes as the plain tiles (branch `scratch/dordogne-proof`) showed the limit of per-hex art. The art fit the engine exactly (the `top` UV mapping is right), and grass and meadow read as fields. But a single tile per terrain makes a honeycomb, and every border between terrains is a hard zigzag. Auto-tiling, as in RPG Maker or Lexie's 563-tile pack, fixes borders by drawing transitions: on hexes that is a set per pair of terrains, and it still repeats per hex. The Civ approach moves the work into the engine. **What it is** (`FOUNDATION_DESIGN.md` v6, section 6.6a):
  - **Ground textures** sampled in world space, so a field continues across borders.
  - **A blend of up to three terrains per vertex** on the D194 geometry: pure in the inner hex, linear across half bridges to 50/50 at the border, barycentric in corners, none across cliffs, frayed by world-space noise.
  - **Cliff textures** tiled in face space.
  - **Deterministic decoration**, visual only.
  - **A hex grid overlay**, off in the player and on in the editor.
  - **Schema 3.1:** `TerrainDef` gains `ground`, `cliffTexture` and `decor`; `top` becomes optional and keeps working (per-hex mode), so v0.1 projects render as before.
  - **Not in this decision:** rivers and roads along edges (later), seasonal texture swaps (Phase 22).
  - **What artists deliver:** `ART_CONTRACT.md`.
  - **Who:** E implements the patch (E, 24 Nov: "I'll implement a patch"), as workstream W8 in `V0.2_PLAN.md`. *(6.6, 6.6a, 6.7, 8, 9.2; PHASE15 4.1 and Q2)*
- **D206 — Spec housekeeping that came with D205.** The foundation spec still described ramps in its data model (`MapDef.layers.ramp`, "an optional ramp", 4 bytes per cell). Those lines now match schema 3 (D195). Section 6.3 carries a note that the ramp model is superseded by D194. The ramp text in the Phase 3–5 plans (sections 2, 6.3, 7, 8 and the Phase 5 fixture list) is kept as the record of what was planned, not rewritten.
- **D207 — The per-hex art box has been stale since the 55° camera (D192).** Found while checking the D205 spec against the code. The renderer maps a `top` frame onto the hex's bounding box on the ground plane, seen straight down (`render/src/pixi.ts`: `u = 0.5 + x / √3`, `v = 0.5 + y / 2`), and the camera then shrinks ground depth by sin 55° = 0.82. A hex is therefore about 111 × 105 px on screen at zoom 1, and art drawn in the 112 × 64 box (made for the spike's first camera, which squashed by 0.5) shows 1.64 times taller than drawn. That box was still in the fixture art's comment (`fixtures/src/art.ts`, "a pointy-top hexagon in a 112 x 64 box") and in the 21 Nov asset prompt, so Lexie's 563 Dordogne hexes were drawn in it; it is why their farmland rows looked thick in the proof. **Now:** per-hex art is drawn top-down in a √3 : 2 box, 111 × 128 px (6.6a, `ART_CONTRACT.md` section 6). Ground textures are not affected: they are drawn top-down and sampled in world space. **Left for W8:** the fixture comment, when Emberfall moves to ground textures (step 7). **Same review:** decoration is drawn from 55°, the camera's angle, not "a little above"; contact shadows are ellipses about 5 wide to 4 tall; ground texture import refuses PNG and WebP that are not 512 or 1024 px, as 6.7 says, rather than any non-power-of-two.

## Phase 16 design (3 Dec 2026, Claudia)

- **D208 — Phase 16 is action combat in place, with per-character non-lethal defeat, game over by default, and tracked plus authored encounters.** E, 3 Dec 2026, answering four questions:
  - **Staging:** action, in place (the Diablo cell of Roadmap v0's grid). No arena maps, transitions or result reconciliation. Turn-based combat and arena staging move to a later phase that the LoreEngine roadmap must place; no fields are reserved for them.
  - **Non-lethal defeat:** set per character. An `incapacitate` component, on an archetype or a placement, turns zero health into an incapacitated state with its own events.
  - **When the player goes down:** game over by default. An encounter or a region can knock the player out instead and wake them somewhere.
  - **Encounters:** every fight is tracked automatically (`in-combat`, `combat-started`, `combat-ended`), and authors can name encounters with an arena region, participants, a seal on the exits, music, a boss bar, and actions on victory, defeat and retreat.
  - **Also in the design, open for E:** Phase 16 should move ahead of Phase 13, its first consumer (Q1); EXP and loot on incapacitation (Q2); saving in combat (Q3).
  - **Documentation only;** nothing is built in v0.2. *(`PHASE16_DESIGN.md` v1; amendments applied to Phases 6, 13, 13.5, 14, 15 and `V0.2_PLAN.md`)*
- **D209 — Phase 16's open questions answered.** E, 6 Dec 2026:
  - **Placement:** Phase 16 is built right after Phase 12, before Phase 13, its first consumer. The interim combat rule is never built.
  - **EXP and loot:** EXP once per entity, on the first of incapacitation or death by the player. Loot drops from the dead body only. Looting an unconscious NPC is a scripted exception, non-equipped items only, built the cheapest way: Phase 8's `take-item`, `take-currency`, `give-item` and `give-currency` in a trigger. No new action and no loot screen.
  - **Saving in combat:** manual saves and quicksaves are allowed; an autosave waits for `combat-ended`.
  - **Turn-based combat and arena staging:** later, not now. LoreEngine focuses on action RPG. No phase is placed; turn-based parts of other phase documents are skipped when those phases are built.
  - **Combat indicator:** none. Combat music plays while combat is active, from a project setting with a per-map override; either can be turned off.
  - *(`PHASE16_DESIGN.md` v2; amendments applied to Phase 9 R.4 and Phase 11 §7.1)*

## Phase 17 design (6 Dec 2026, Claudia)

- **D210 — Phase 17 (TEA) is authored proficiencies trained by real use.** E, 6 Dec 2026, answering four questions:
  - **Character level:** kills and proficiency growth both feed it. Each game sets the mix with `levelExp.fromKills` and `levelExp.fromProficiency`, so Skyrim's model and separate tracks are settings. Phase 9's reserved `mode` toggle is removed.
  - **What a level does:** authored stat bonuses and unlock actions (milestones). **Perk trees are a separate phase**, unplaced; nothing is reserved for them.
  - **Mixed armor:** trains split by each type's share of worn armor, weighted by `physDef`.
  - **Grinding:** real use only, with no rate cap: hostile counterparts, effects that did something, support magic only in combat.
  - **Naming (Claudia):** the engine word is "proficiency", because Phase 10 owns "skill". Players see `proficiencyLabel`, "Skills" by default.
  - *(`PHASE17_DESIGN.md` v1; Phase 9 §7.1 and §7.2 amended)*
- **D211 — Phase 17's open questions answered.** E, 6 Dec 2026:
  - **Starting proficiencies at character creation:** yes, if cheap. It is: Phase 11's attribute allocation control is reused for an optional proficiency step (`allowProficiencyAllocation`, `proficiencyPoints`, `proficiencyPointCap`). Milestones at or below starting levels now run once when a new game begins, so bought levels unlock what they should.
  - **Decay:** no.
  - **Trainer and book limits:** no engine rules; authored with variables.
  - **Per-weapon bonuses when dual-wielding:** yes, if cheap. Cheap for damage: a weapon-gated `physDamage` bonus is added to that weapon's own hit, like `baseDamage`. Other weapon-gated bonuses stay entity-wide.
  - *(`PHASE17_DESIGN.md` v2; Phase 7 R.5 and Phase 11 §8 amended)*

## Phase 18 design (6 Dec 2026, Claudia)

- **D212 — Phase 18: relations that change in play, friendly fire per source, standing that drives hostility, prices and surrender.** E, 6 Dec 2026:
  - **Friendly fire:** a universal toggle plus per-source toggles. Weapons, creature attacks and damaging items carry `friendlyFire: 'on' | 'off'`, and the most specific wins. **Spells follow their targeting** (`affects`): a fireball aimed at enemies never hurts allies, and the universal toggle does not apply to spells.
  - **Standing drives:** hostility by band (opt-in per faction), shop buy prices (never below any sell rate), and yield and bribe odds on the level-gap curve.
  - **Standing moves on:** authored deeds, harming members, and rival spillover on gains. No decay.
  - **Harm counts only if witnessed:** by the surviving victim, or by a member who can see the player at that moment.
  - **Claudia's design calls, open to E's veto:**
    - Relations resolve in three layers: grudge, standing band, then the runtime grid.
    - Hostility is mutual for fighting.
    - Struck neutrals gain a grudge, and victims retaliate (closes gap G2).
    - Standing is Phase 12's favor variable, bounded 0–100.
  - *(`PHASE18_DESIGN.md` v1; open: P18-Q1 to Q5)*
- **D213 — Phase 18's open questions answered.** E, 6 Dec 2026:
  - **`provoke` writes a grudge,** not a faction swap; `provokedFaction` is removed. Phase 13 is built first, so it builds the resolver's grudge and grid layers, mutual hostility for fighting, and acquisition dropping targets that are no longer hostile. `faction-changed` becomes `stance-changed`.
  - **No player difficulty option and no faction-level override** for friendly fire: universal and per source only.
  - **Crime and bounty is a separate phase,** added on top of the current ones. It is placed after Phase 20.5 in the new `ROADMAP.md`, which is created for it.
  - **`propagateToFaction` on a faction with standing** drops the player's standing into the Hostile band; pacifying lifts it to the next band's minimum.
  - *(`PHASE18_DESIGN.md` v2; Phase 13 R.3, §3.6b, §6.1 and tests amended; `ROADMAP.md` v1)*

## Phase 19 design (6 Dec 2026, Claudia)

- **D214 — Phase 19 (Audio) v1: positional, streamed, layered, and ready for every later phase.** E asked for the design and for every audio need in the roadmap to be anticipated. Claudia's design calls, open to E's veto:
  - **Memory:** music and any sound over 20 s stream through media elements instead of being decoded whole. F's mixer decodes everything, which is about 63 MB per 3-minute track. Short sounds are decoded under a 32 MB budget.
  - **Mixer:** five buses (music with a sting sub-bus, effects, ambience with an outdoor sub-bus, ui, voice); voice pools with priority stealing; positional sound by default.
  - **Sounds:** `SoundDef` adds variation, limits and captions; a bare asset id stays valid.
  - **Cues and footsteps:** UI and system sounds are engine-named cues mapped by the project; footsteps come from clip cues and the terrain underfoot.
  - **World audio:** ambience is one owner with named layers (`place` now, `crowd` for Phase 20, `weather` for Phase 22); emitters are a component; interiors and knockouts muffle.
  - **Music and voice:** region and night music are inputs to Phase 16's `Music`; voiced dialogue, `speak` barks and subtitles.
  - **Audio never touches the simulation.**
  - **Phase 11** §9's volume names were annotated to F's (X2).
  - *(`PHASE19_DESIGN.md` v1; open: P19-Q1 to Q5)*
- **D215 — Phase 19's open questions answered.** E, 6 Dec 2026:
  - **Loudness:** measured at import (ITU-R BS.1770) and evened out to a project target, ±12 dB at most.
  - **Intro-then-loop music:** not now.
  - **Footsteps:** everyone within range; if cheap, the range scales with a skill. It is cheap, so `ProjectSettings.hearing` scales footstep range with one authored proficiency or attribute (Perception, Detection), capped.
  - **Base music:** resumes after combat within 2 minutes.
  - **Captions like Half-Life 2:** one setting (off, subtitles, closed captions; default subtitles); a bottom-center caption box of up to 4 lines; speaker colors; bracketed sound captions; no repeats within a window.
  - *(`PHASE19_DESIGN.md` v2)*

## Phase 20 design (6 Dec 2026, Claudia)

- **D216 — Phase 20 v1, and Perk Trees placed before Phase 21.** E, 6 Dec 2026: "a scalable framework for NPC schedules and crowds considering future phases. Add Perk trees before Phase 21."
  - **Perk Trees** is the last phase of Stage 1, after Crime & Bounty and before Phase 21 (`ROADMAP.md` v1.2). Gap G6 is closed.
  - **Claudia's design calls, open to E's veto:**
    - **Schedules:** they move an NPC's home and record its activity; one `activity` brain behavior walks there and performs. Schedules are shared, with per-NPC roles; blocks have minutes, days, conditions and priority.
    - **Catch-up:** unloaded maps are not simulated; NPCs are placed at their anchors on load, after a time skip, and on request.
    - **Residents:** project-level NPCs whose lives span maps; they leave through portals.
    - **Crowds:** a pure function of seed, index and tick, drawn by the client, never stepped or saved; promotion is a stable, idempotent command, and crowds scatter on violence.
    - **Seams** for companions, Crime & Bounty, traversal, weather and the economy.
  - *(`PHASE20_DESIGN.md` v1; open: P20-Q1 to Q6)*
- **D217 — Phase 20's open questions answered.** E, 6 Dec 2026: every lean accepted, with two additions.
  - **Placements and residents:** placements for one-map NPCs, residents for cross-map lives. No travel time between maps for now. Sleeping NPCs are in their beds with a sleep clip. 30-minute editor steps, with minutes in the data.
  - **Q3:** only marked crowd templates promote to full NPCs. **Every other agent still answers a click with a one- or two-line remark** (optional voice, captioned), with no further interaction. It is presentation only.
  - **Q4:** crowds scatter on violence by default. **Crowd scripting is a future phase, not now:** an agent spawning as a full NPC through a script, an aligned crowd turning hostile because its faction is hostile, and so on. Listed as later work in `ROADMAP.md`; gap G7.
  - *(`PHASE20_DESIGN.md` v2)*

## Phase numbering (7 Dec 2026)

- **D218 — Crime & Bounty is Phase 20.18; Perk Trees is Phase 20.19.** E, 7 Dec 2026.
  - **Version-style numbers.** The part after the point is a whole number, so the order is 20.5 < 20.18 < 20.19, matching the build order: Companions, then Crime & Bounty, then Perk Trees.
  - **Sorting.** Read as plain decimals, 20.18 would sort before 20.5, so tools and file listings must sort the part after the point numerically.
  - **Where it applies.** Forward-looking references in `ROADMAP.md`, `ROADMAP_GAP.md` and Phases 17–20 use the new numbers. Earlier entries in this log keep their wording as history.

## Phase 20.5 design (7 Dec 2026, Claudia)

- **D219 — Phase 20.5 v1: companions and followers.** E, 7 Dec 2026: "conjure a Phase 20.5 Companions & Followers design, with future-proof scalability in mind."
  - **E's answers:**
    - **Switch control:** the player can take direct control of any companion, Baldur's Gate style. (Claudia leaned toward AI plus quick orders; switch control is the larger build.)
    - **Own packs:** each companion carries its own items, with a trade screen.
    - **Defeat:** companions are knocked out and stand up when combat ends; a game can mark one mortal.
    - **Kinds now:** companions, escorts, summons and pets. **Hirelings are not built;** they are later, unplaced work (`ROADMAP.md` §4, gap G8).
  - **Claudia's design calls, open to E's veto:**
    - **Two roles:** the protagonist (`playerControlled`, what `by: 'player'` means to every trigger and quest) and the controlled character (a saved pointer that input, camera, HUD and listener follow). This changes F's "input drives every `playerControlled` entity".
    - **Switching is a command;** default bindings F1–F6, leaving the number keys to the hotbar. Character commands gain `actor?`; the hotbar becomes one per character.
    - **One follower framework, four kinds;** `follow` with formation and catch-up teleport; stances and orders as commands.
    - **The party's combat state** replaces the player's. Knocked-out companions use a party rule third in Phase 16's rule order and stand up through `revive` on `combat-ended`.
    - **Packs:** companions equip from their own; one party wallet; quest items always go to the protagonist.
    - **A placed entity gives up its placement when it joins,** fixing a duplicate on return found in `leaveMap()`. Summons are dismissed before a map is captured.
    - **Effort:** Extra High, three chunks (20.5A party and followers, 20.5B switch control, 20.5C packs, summons and pets).
  - *(`PHASE20.5_DESIGN.md` v1; open: P20.5-Q1 to Q7)*
- **D220 — Phase 20.5's open questions answered, plus Baby Mode.** E, 7 Dec 2026: "let's go for all your recommendation. For 7, though, add a Baby Mode toggle, where companions can still fight when the hero falls, and the game is over when everyone in the party is down."
  - **Q1–Q6 as leaned:** a tactical pause; companion kills give the protagonist EXP once per entity; whichever character acts trains; party harm counts for standing; companions level with the protagonist plus authored growth; summons and pets are not controlled.
  - **Q7:** game over when the protagonist falls stays the default. **Baby Mode** is added:
    - The protagonist is knocked out instead while a companion stands.
    - When none stands, `kill` commits his death, and the existing game-over and permadeath paths run.
  - **Claudia's calls, open to E's veto:**
    - **Who turns it on.** Baby Mode follows Phase 11's permadeath pattern (`disabled | optional | forced`). With `optional`, it can be changed in Options, except in a permadeath run. The label is authored, default "Baby Mode".
    - **Who keeps the run open.** Only the protagonist and companions count. Pets and summons do not.
    - **The pause key.** The tactical pause's default key is Q.
  - **Gap fixed.** A party member downed outside a fight now stands up once the linger passes; v1 waited for a `combat-ended` that never comes.
  - *(`PHASE20.5_DESIGN.md` v2)*
- **D221 — Baby Mode is named Story Mode.** E, 7 Dec 2026: "Story Mode is a much better name."
  - **Renamed:** `storyMode`, `storyModeLabel` and `set-story-mode`. The default player-facing label is "Story Mode".
  - **Unchanged:** the label stays authored. D220 keeps its original wording as history.
  - *(`PHASE20.5_DESIGN.md` v3)*

## Phase 20.18 design (7 Dec 2026, Claudia)

- **D222 — Phase 20.18 v1: Crime & Bounty.** E, 7 Dec 2026: model it on Oblivion (basic bounty), GTA San Andreas (tiered wanted level), Skyrim (bounty per faction), Fallout: New Vegas (faction relations instead of bounty) and Cyberpunk 2077 (faction relations plus NCPD's five stars). Two Cyberpunk mods are inspiration for the dynamics: NCPD Prevention Police Enhancement and Reinforcements – Gang vs Gang. "With all your powers combined, make it happen."
  - **Claudia's design calls, open to E's veto:**
    - **Four separate dials** a game combines: standing (Phase 18), bounty (the variable `bounty_<faction>`), heat (a chase per faction with a response), and hunters. The editor's five presets reproduce the five models.
    - **Crimes are authored.** Assault and murder reuse Phase 18's harm rule. Territory decides which law files a crime, and a region beats a whole map.
    - **Witnesses and calls.** Law members file at once. Any other witness makes a timed call, and killing or downing the caller stops it, after the mods' reinforcement calls. Gangs' calls for backup raise their heat.
    - **Hostility comes from the law's wanted state,** as a resolver layer after grudges and disguises, so paying a bounty needs no grudge cleanup.
    - **Arrests:** enforcer brains, `start-dialogue`, then pay, jail, bribe, persuade or resist. Jail is a time skip with confiscation and a move to a release anchor. Surrender is Phase 13's parley.
    - **Escape and busted:**
      - Responders spawn out of sight. Escape means staying unseen for the tier's time, and being seen resets the timer.
      - Arrest-mode tiers bust the player, as step 2 of the player's rule order, ahead of region knockouts and Story Mode.
    - **Theft and trespass:**
      - Ownership on placements; owned pickups need an interaction.
      - Stolen goods are flagged, and only fences buy them.
      - Trespass warns before it becomes a crime.
    - **Disguises** fool rank-and-file members but not officers. **Hunters** cover Skyrim's bounty collectors and New Vegas's hit squads.
    - **Responders and hunters** are saved on the current map and dismissed before a map change.
    - **NPC crime and gang wars are gap G9,** later.
  - **Sources:** Nexus 9863 was linked twice. Nexus 24243 could not be opened; its description comes from a third-party index whose summary is unverified.
  - *(`PHASE20.18_DESIGN.md` v1; open: P20.18-Q1 to Q7)*
- **D223 — Phase 20.18's open questions answered.** E, 7 Dec 2026: "I go with your recommendation with notes."
  - **Q2, Q4–Q7 as leaned:** disguises now; unseen theft marks goods stolen; bounty never fades by itself; NPC crime and gang wars later (G9); the star cap can be raised in play.
  - **Q1, with E's note.** E asked how a busy-street report connects the crime to the player, and proposed an area-wide heat map, as in Need for Speed: Hot Pursuit and Carbon. Unseen crimes in an area raise its heat, and staying there too long while it is high connects you to the crime. The heat-to-detection ratio can be toggled. Built as:
    - **Watched regions:** a busy street is a region the author marks `watch`, and the editor offers every crowd spawner's region.
    - **Suspicion:** each watched region holds 0–100. Unseen crimes raise it and are held as pending crimes. It decays hourly, and at 0 the case goes cold.
    - **Exposure:** lingering at or above the threshold raises exposure at `detectionRatio × suspicion / 100` per `lingerMs`, and 0 never identifies. At full exposure the pending crimes are filed.
    - Crowd agents still witness nothing.
    - **Claudia's naming call, open to E's veto:** the number is called *suspicion*, because *heat* already means the star chase. The HUD label is authored and defaults to "Heat".
  - **Q3, with E's note.** Jail can cost proficiency progress and character level progress, each with its own per-day setting, off at 0, and listed proficiencies are exempt. A whole level is never lost. Companions are not jailed and lose nothing.
  - *(`PHASE20.18_DESIGN.md` v2)*

## Phase numbering (7 Dec 2026)

- **D224 — Crowd Scripting is Phase 20.20; NPC Crime & Gang Wars is Phase 24; Stage 3 is 25–31.** E, 7 Dec 2026: "Let's put crowd scripting to Phase 20.20, and NPC crime and gang wars to Phase 24. Localization onwards is Phase 25+."
  - **Where they sit.** 20.20 closes Stage 1, after Perk Trees (version-style, D218). Phase 24 closes Stage 2, after Economy & Trade.
  - **The renumbering.** Stage 3 moves up by one: Localization 25, Accounts & Identity 26, Cloud Storage & Sync 27, Publishing & Versioning 28, Discovery & Library 29, Moderation & Safety 30, Mobile & Touch 31.
  - **Gaps.** G7 and G9 are closed as placed.
  - **Which references change.** Forward-looking references in the foundation and Phase 19, 20, 20.5 and 20.18 designs use the new numbers. Earlier log entries and revision histories keep their wording.

## Phase 20.19 design (7 Dec 2026, Claudia)

- **D225 — Phase 20.19 v1: Perk Trees.** E, 7 Dec 2026: one perk tree engine combining Oblivion (perks by skill level), Kingdoms of Amalur (class-based), plain level-based perks (both automatic and chosen), and Skyrim-, Fallout 4- and Starfield-style chosen perks, with Neverwinter Nights examined for fit. "Optimize for a scalable design."
  - **Claudia's design calls, open to E's veto:**
    - **Everything is a perk.** One `PerkDef` with up to 20 ranks and three ways in: `choose` (points), `auto` (requirements), and slotting for slot-group perks (Amalur's destinies).
    - **Requirements are Phase 12 conditions,** stable ones only, plus six new conditions (character level, permanent attribute, has-perk, points spent in a tree, track level, capability). They gate gaining, not keeping.
    - **Points come from pools** with sources (creation, character levels, proficiency levels, track levels, actions) and filters on what they buy. Receipts make refunds exact.
    - **Effects:**
      - stats in a fourth contribution bag, reusing Phase 17's gated contributions;
      - skills usable while owned, never written into `knownSkills`;
      - proficiency bonuses without training;
      - capabilities;
      - one-shot actions;
      - other engine numbers through one **modifier registry**, each key registered by the phase that owns the number.
      Only the highest rank's effects apply.
    - **Trees are layouts** (graph, chart, tiers, list). Edges are derived from `has-perk` requirements, and Starfield's tiers are generated requirements.
    - **Challenges** count `EventPattern` events per rank (Starfield).
    - **Tracks are optional classes,** `single` or `multi`, with prestige `entry` conditions, per-level stats, and class features as automatic perks. That is how Neverwinter Nights fits. Spell slots and the multiclass penalty are out.
    - **Per character:** the protagonist and companions own their perks; NPCs have fixed perks.
    - **Scalability:** a dependency index re-checks only perks whose inputs changed. There are no per-tick perk checks, and the limits are listed in §14.
    - **Effort:** Extra High, three chunks (20.19A core, 20.19B tiers, challenges and slots, 20.19C tracks).
  - *(`PHASE20.19_DESIGN.md` v1; open: P20.19-Q1 to Q5)*
- **D226 — Phase 20.19 questions answered.** E, 7 Dec 2026: "go with your lean", with a note on Q3: "If it's cheap, make it a toggle with default No."
  - **Q1:** the player spends companions' points. `companionPerks: 'auto'` hands it to the authored `autoBuild` and `autoTracks` lists.
  - **Q2:** requirements gate gaining only; respec re-checks.
  - **Q3:** Neverwinter Nights' multiclass penalty is a toggle, off by default (`TrackRules.multiclassPenalty`).
    - Each counted track more than `within` levels below the top one costs `perTrack` of character EXP.
    - Favored and prestige tracks are exempt.
    - It is one cached multiplier per character, recomputed on a track change.
  - **Q4:** milestones stay beside automatic perks.
  - **Q5:** respec is an action; `freeRespec` adds a Reset button and is off by default.
  - **Claudia, found in review:** companions on auto-build had no way to assign track levels, so `autoTracks` was added.
  - *(`PHASE20.19_DESIGN.md` v2; P20.19-Q1 to Q5 closed)*

## Phase 20.20 design (7 Dec 2026, Claudia)

- **D227 — Phase 20.20: E's answers before the design.** E, 7 Dec 2026: "Make crowd scripting scalable and as future-proof as possible. Come back to me with qualifying questions before assuming anything." Four questions, every recommended answer taken, plus both optional scope items:
  - **Scope:** crowd directives (gather, avoid, follow, queue, clear a district), commuter flows between regions by the hour, and ambient reactions are all in, beside D217's scripted promotion, hostile crowds and in-person reports.
  - **Hostile crowds:** a capped mob. The nearest aligned passersby, up to an authored number, step out as hostile NPCs; the rest flee; more step in as fighters fall, until the crowd runs dry.
  - **Reports:** the author picks per law between calling on the spot (20.18's interruptible call) and running to the nearest guard or report point. Call by default.
  - **Suspicion:** keep both. Passersby report what they see; 20.18's busy-street suspicion still covers crimes nobody saw.
- **D228 — Phase 20.20 v1: Crowd Scripting.**
  - **Claudia's design calls, open to E's veto:**
    - **The crowd stays a formula.** Scripts write timed directive records the formula reads, with claim sets stored on the record. Anyone who needs a mind steps out as a full NPC. Nothing is stepped per tick.
    - **Directives:** `scatter` (Phase 20's, folded into the log), `gather`, `avoid`, `follow`, `queue` and `density`; one claim per agent; routines start and end them by the clock.
    - **Routes are per lane, never per agent:** spokes for directives, routes for commutes. They are derived, rebuilt on load, and agents walk back in closed form.
    - **Promotion is lasting or temporary.** Temporary NPCs (mobs, reporters, strangers) return to the crowd when their job ends, and are dismissed before `leaveMap()`. Deaths leave vacancies that refill as new people, under placement keys that carry a generation.
    - **Mobs follow Phase 18's resolver, asked at faction level** (`factionStance`). There is no separate mob switch; scripts change hostility.
    - **Witness order:** entities, then passersby, then suspicion. Talking to a reporter pauses it, and `cancel-report` ends it. `crowd.witness-range` is a 20.19 modifier key.
    - **One `approach` behavior** generalizes 20.18's `apprehend`, for enforcers, strangers and runners.
    - **Ambient reactions are display-only;** the runtime only reads remark conditions.
    - **Effort:** Extra High, three chunks (20.20A directives, commutes and scripted promotion; 20.20B mobs and witnesses; 20.20C ambient reactions).
  - *(`PHASE20.20_DESIGN.md` v1; open: P20.20-Q1 to Q4)*
- **D229 — Phase 20.20 questions answered.** E, 7 Dec 2026: "Yes, go for all your leans."
  - **Q1:** passersby count as witnesses for Phase 18's standing harm, by the same search, without stepping out.
  - **Q2:** a dead passerby is replaced by a new face after `refillHours`, 24 game hours by default, per crowd; `null` never refills.
  - **Q3:** surviving fighters return to the crowd once unseen when an outbreak calms.
  - **Q4:** talking to a reporter pauses its call or run, and `cancel-report` ends it, for 20.18's entity callers too.
  - *(`PHASE20.20_DESIGN.md` v2; P20.20-Q1 to Q4 closed)*

## Stage 1 gaps (7 Dec 2026)

- **D230 — Stage 1 gaps settled.** E, 7 Dec 2026, on the open gaps in `ROADMAP_GAP.md`:
  - **G5, doors: "I want lockable doors."**
    - **In Phase 15** (v2 §2.6, chunk 15D), since they are cheap: about one chunk. F's runtime already keeps passability, sight and projectile blocking per cell, and movement, A\* and `castSegment` read those arrays live. A closed door is one per-cell overlay they check, so there are no entity colliders.
    - **Access.** Keys (Phase 8 items) or faction membership open locks. NPCs open the doors they may open; crowds never open doors.
    - **One component, several uses:** gates, and portcullises that block movement only.
    - **Closes** P15-Q1 and G5.
  - **G4, jump links:** placed in Phase 21 (Traversal), as leaned.
  - **G8, hirelings:** placed in Phase 23 (Economy & Trade), as leaned.
  - **G3, turn-based parts: cleaned up now.**
    - **Removed** from Phases 6, 8, 9, 10, 12, 13 and 14.
    - **Kept** in frozen copies, `PHASEn_DESIGN_v0.md`, for the turn-based phase.
    - **New versions:** 6 v7, 8 v8, 9 v6, 10 v7, 12 v9, 13 v5, 14 v3.
    - **What stays in F:** stepped mode and the `turns` duration. F is built, and the editor's pause-and-step uses stepped mode.
  - **G1, renumbering:** last, once everything else is clean.
  - *(`PHASE15_DESIGN.md` v2; `ROADMAP.md` v2.5; `ROADMAP_GAP.md` v21)*

## Renumbering (7 Dec 2026)

- **D231 — Every phase is a whole number in build order (gap G1, F Q10).** E, 7 Dec 2026: "rename every phase as Phase + integer sequentially from Phase 1 to Phase n. This include future phases covered in Stage 2 and beyond as far as we define it." E's two calls:
  - **Build order.** A phase's number is its place in the build order, so Combat Encounters (built before Dialogue, D209) is 13.
  - **History kept as written.** Decision-log entries D1–D230, revision-history rows, quotes, `ROADMAP_v0.md` and the frozen `_v0` copies keep the old numbers; `ROADMAP.md` §6 maps them.
  - **The map** (new ← before D231):

    | New | Phase | Before |
    | --- | --- | --- |
    | 1–12 | Foundation … Gameplay Constants, Variables & Flags | 1–12 |
    | 13 | Combat Encounters & Non-Lethal Defeat | 16 |
    | 14 | Dialogue, Shops & World Interaction | 13 |
    | 15 | Quests & Journal | 13.5 |
    | 16 | World Clock, Calendar & Rest | 14 |
    | 17 | World Map, Interiors & Fast Travel | 15 |
    | 18 | Proficiencies (TEA) | 17 |
    | 19 | Faction Relations, Standing & Friendly Fire | 18 |
    | 20 | Audio | 19 |
    | 21 | NPC Schedules & Crowds | 20 |
    | 22 | Companions & Followers | 20.5 |
    | 23 | Crime & Bounty | 20.18 |
    | 24 | Perk Trees | 20.19 |
    | 25 | Crowd Scripting | 20.20 |
    | 26–29 | Traversal, Weather, Economy & Trade, NPC Crime & Gang Wars | 21–24 |
    | 30–36 | Localization … Mobile & Touch | 25–31 (Roadmap v0: 24–30) |

  - **Phase 5.5** dissolved into the foundation and has no number; `PHASE5.5_DESIGN.md` stays as history.
  - **What changed:**
    - File names, with the `_v0` copies following their phase.
    - Every live phase reference in the design documents, `ROADMAP.md`, `ROADMAP_GAP.md`, `README.md`, F's forward references, `V0.2_PLAN.md` and `ART_CONTRACT.md`.
    - Chunk names (16A → 13A), question ids (P16-Q6 → P13-Q6) and reader-manifest test ids.
    - Six code comments.
  - **What did not:**
    - History, as above.
    - F §11, which records 16 Nov 2026.
    - Sentences that name Roadmap v0's numbers on purpose ("Roadmap v0's Phase 17 is TEA").
    - `PROGRESS.md`'s status rows, which are a log.
  - **Numbers follow the build order from now on:** a phase added or moved renumbers the ones after it in its own change (`ROADMAP.md`, "How to keep it current").
  - *(`ROADMAP.md` v3.0; `ROADMAP_GAP.md` v22; G1 closed)*
- **D232 — Phase 29 is NPC Crime & Faction Wars.** E, 7 Dec 2026: "rename Stage 2: Phase 29 NPC Crime & Gang Wars into Phase 29 NPC Crime & Faction Wars". The phase covers wars between any factions, gangs among them, with their own heat and reinforcements. Live references renamed; history keeps "Gang Wars". *(`ROADMAP.md` v3.1; `ROADMAP_GAP.md` v23)*
- **D233 — Stage 2 reviewed: seven phases, Stage 3 moves to 33–39.** E, 7 Dec 2026: "Yes, go with all your leans. Add Stealth as Phase 30, Crafting as Phase 31, Cutscenes as Phase 32."
  - **New phases:** 30 Stealth, 31 Crafting, 32 Cutscenes. Stage 3 moves from 30–36 to **33–39** (D231's rule: later numbers move in the same change). Live references renumbered; history keeps 30–36.
  - **Phase 26:** owned and summoned mounts are one model. An owned mount is a follower kind on Phase 22's party, a summoned one comes through Phase 22's `summon`, and carts and boats are mounts with seats. **Designed first.**
  - **Phase 27:** weather is a pure function of seed, region and game time, consistent across maps, never stepped or saved.
  - **Phase 28:** trade profit only from carrying goods between regions; never from currency exchange or buying and selling at one shop.
  - **Phase 29:** territories change hands in play, through fights the player sees and authored events; no off-screen battle simulation.
  - **Not phases:** achievements and statistics go to Phase 34, Accounts & Identity. Difficulty and accessibility settings go to Phase 11, specified at its reconciliation (gaps G14, G15).
  - **Owner pointers updated:** stealth in Phases 17, 19 and 23; crafting in Phase 8; achievements in Phase 11.
  - *(`ROADMAP.md` v3.2; `ROADMAP_GAP.md` v24; gaps G10–G15)*
