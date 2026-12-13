# Phase 22 — Companions & Followers · Technical Design (v3)

*Numbered by D231 (G1), in build order. In Roadmap v0 numbering, and in decision-log entries before D231, this was Phase 20.5.*

**Status:** v3 — design (no code yet), every question answered. Written on 7 Dec 2026 against *LoreEngine Foundation — Phases 1–5* (cited as **F**), the runtime on `main`, and the designs of Phases 6–21. Phase numbers follow the build order (D231).

**Depends on:**
- **F:** `playerControlled`, input and orders (§5.9, §7.9b), persistent entities and the map switch (§6.5), brains and acquisition, the save.
- **Phases 7 and 8:** loadouts, NPC inventories, pickup.
- **Phase 9:** EXP; `progression.level`.
- **Phase 10:** skills and effects.
- **Phase 11:** HUD, menus, Character and Inventory screens.
- **Phases 14 and 15:** dialogue and escort objectives.
- **Phase 17:** portals and fast travel.
- **Phase 13:** incapacitation and the combat state.
- **Phase 18:** proficiencies.
- **Phase 19:** relations and friendly fire.
- **Phase 20:** `speak`, captions, the listener.
- **Phase 21:** residents, the `activity` behavior, `set-activity`.

All of them are built before this phase.

**Blocks:**
- Phase 23 (Crime & Bounty: the party's deeds and arrests).
- Phase 24 (Perk Trees: perks per character).
- Phase 26 (the party mounting and swimming together).
- Phase 15's escort and follow objectives, which are "authorable but not playable" until now.

**Stage:** Stage 1 · **Effort:** Extra High · **Chunks:** three. 22A Party and followers; 22B Switch control; 22C Packs, summons and pets.

### Revision history

| | Change | Why |
| --- | --- | --- |
| v3 | Baby Mode renamed **Story Mode** (D221): `storyMode`, `storyModeLabel`, `set-story-mode`; the default label is "Story Mode". Nothing else changes. | E, 7 Dec 2026 |
| v2 | Q1–Q7 accepted as leaned (D220): a tactical pause, party EXP, companions train and level with the protagonist, party deeds count for standing, summons and pets are not controlled, game over when the protagonist falls. **E added Baby Mode** (§7.2): companions fight on when the protagonist falls, and the run ends when the whole party is down. Also: a party member downed outside a fight stands up after the linger, which v1 left hanging. | E, 7 Dec 2026 |
| v1 | First design. One follower framework with four kinds: companion, escort, summon, pet. Protagonist and controlled character split apart so the player can switch control. A `follow` behavior with formation and catch-up; stances and orders; companions knocked out and back after fights, mortal by choice; companions carry their own packs. | E's answers, 7 Dec 2026 (§0.1) |

---

## 0. Decisions and findings this design is built on

### 0.1 E's decisions (7 Dec 2026)

| Question | E's decision | What it means here |
| --- | --- | --- |
| Directing companions | **Switch control: the player can take direct control of any party member.** | The protagonist and the controlled character become two separate things (§3). Party members the player is not controlling run AI with a stance (§6). |
| Who holds items | **Own packs too:** each companion carries items, with a trade screen to move them. | §8 |
| A companion at zero health | **Knocked out, back after the fight; a game can mark a companion mortal.** | §7 |
| Kinds built now | **Companions, escorts, summons and pets.** Not hirelings. | §4 |

Naming (D218): Crime & Bounty is Phase 23 and Perk Trees Phase 24, version-style, so they come after this phase.

**v1's open questions (E, 7 Dec 2026, D220):**

| Question | E's decision | Where |
| --- | --- | --- |
| Q1 A tactical pause | **Yes (lean).** | §3.2 |
| Q2 Companion kills give EXP | **Yes, once per entity (lean).** | §6.6 |
| Q3 Companions train by use | **Yes, whichever character acts trains (lean).** | §6.6 |
| Q4 Party harm costs standing | **Yes (lean).** | §6.6 |
| Q5 How companions level | **With the protagonist's level, plus authored growth (lean).** | §6.6 |
| Q6 Control summons and pets | **No (lean).** | §3.2 |
| Q7 The protagonist falls with companions standing | **Game over by Phase 13's rules (lean), plus a Story Mode toggle** (E's first name for it was Baby Mode; renamed in v3, D221): companions fight on when the hero falls, and the game is over when everyone in the party is down. | §7.2 |

### 0.2 Is this the right phase?

Yes. Roadmap v0's Phase 20.5 is "Companions & Followers":
- follow with spacing and catch-up teleporting;
- combat through the faction model;
- surviving a map change;
- dialogue while traveling, including a companion speaking up in another NPC's conversation;
- `join` and `leave`;
- companion state in the save;
- the party-inventory fork, which E has now settled.

It was flagged because Phase 15's own test quest, *A Vampire Problem*, needs Serana to follow and Alva to be escorted. Phase 21's residents exist now, which is why this phase sits after Phase 21.

### 0.3 Findings from source

| # | Verified | Where | Consequence |
| --- | --- | --- | --- |
| 1 | **"Player" means two things today.** The `playerControlled` component sets `F_PLAYER`. `EntityMatch { by: 'player' }` matches any entity with that flag. The input step drives every entity with it. `playerIndex()` returns the first. The camera, HUD and click helpers use `playerIndex()`. | `runtime/src/entities.ts` 23, 297; `match.ts` 30–31; `orders.ts` 81; `sim.ts` 637–639; `runtime.ts` 186–187; `player/src/client.ts`, `hud.ts`, `main.ts` | Moving the flag to a companion would make every quest trigger and condition that says "player" mean the companion. **The flag stays on the protagonist; a new `controlled` pointer takes over input, camera, HUD and listener** (§3). This is a foundation change, made deliberately (§19). |
| 2 | Persistent entities cross maps with the player, carried with their effects and cooldowns. | F §6.5 | Party members carry `persistent` while in the party; the map switch already moves them. |
| 3 | Phase 13 incapacitation exists, per character, with recovery rules and the corpse rule. Its non-goals give companions in combat and the party's combat state to this phase: "Downed companions reuse `incapacitate`. The combat state here is the player's alone." | `PHASE13_DESIGN.md` §2, §5, §6 | Knocked-out companions are an incapacitation rule (§7). The combat state becomes the party's (§6.5). |
| 4 | NPCs cast skills through their brain's `attack` behavior, whose candidates include skills. The player casts through a runtime command bound to the hotbar. | `PHASE10_DESIGN.md` R.5 | Companions fight and cast with existing brains. Under switch control a companion casts through the player's command, so that command must name who acts (§3.4). |
| 5 | Phase 10 lists summons and pets as a non-goal, expressible today only through a `script` effect and a spawn. | `PHASE10_DESIGN.md` §2 | A `summon` effect arrives here (§9). |
| 6 | Phase 8 inventories have stacks and **no weight or carry limit**; NPCs may carry `inventory` and `wallet`. | `PHASE8_DESIGN.md` R.1, §2 #8 | A companion's pack is its own `inventory` component, with nothing new for capacity (§8). |
| 7 | Phase 21's residents are project-level NPCs saved per resident; `set-activity` overrides a schedule; the `activity` behavior walks to the current anchor. | `PHASE21_DESIGN.md` §5, §6 | A companion is normally a resident. Joining suspends its schedule; leaving resumes it with catch-up (§5.3). |
| 8 | Phase 14's `DialogueNode` has a `speaker` string, an optional portrait, and node-level `conditions`. | `PHASE14_DESIGN.md` §3.1, §3.3 | An interjection is an ordinary node gated by a new `in-party` condition (§10). Nothing in Phase 14 changes. |
| 9 | Phase 18 trains only the player ("every practice note checks first that the acting entity is the player"); Phase 9 awards EXP only when `lastHitBy` is the player; Phase 19 counts the player's witnessed harm. | `PHASE18_DESIGN.md` §5.1; `PHASE9_DESIGN.md` R.4; `PHASE19_DESIGN.md` §7.4 | With a party these rules need an answer. This design makes one call for each (§6.6); E accepted them (Q2–Q4, §0.1). |
| 10 | **A placement that becomes persistent returns as a duplicate.** `leaveMap()` skips persistent entities, so a placed entity that leaves with the player never has its placement key added to the map's `removed` set. On re-entry the placement spawns again, while the original is still in the party. | `runtime/src/sim.ts` `leaveMap()` (747–772), `changeMap()` (776–787) | Alva, a placement, would be standing in her cell when the player returns, and also walking behind him. **A placed entity gives up its placement when it joins** (§5.1). |
| 11 | **A non-persistent entity on a map being left is saved into that map's delta.** Spawned entities go into `MapDelta.spawned`. | `runtime/src/sim.ts` `leaveMap()` | Summons would stay behind on the old map, still alive, when E's rule is that they end there. **Summons are dismissed before the old map is captured** (§9.1). |
| 12 | Character state lives in components on the player's persistent entity: stats, loadout, inventory, wallet, skills, progression. The **hotbar** is the exception: a single save block owned by Phase 11, with actions `hotbar1`…`hotbar8`. | `PHASE11_DESIGN.md` R.3, §10 | A companion already carries everything a character needs, except a hotbar of its own. **The hotbar becomes one per character** (§3.4). Switching cannot default to the keys the hotbar's actions use. |

---

## 1. Goal

At the end of this phase:
- **Serana** joins, follows across the continent through portals and fast travel, and fights beside the player. She is knocked out and back on her feet when the fight ends. She carries her own pack, and speaks up when the player talks to her father.
- **The player** can take control of her mid-fight, swing her sword and cast her spells, then hand her back to her AI and take the hero again.
- **Alva** can be escorted to Volkihar.
- **A necromancer's** spell raises three skeletons for a minute.
- **A dog** follows the hero home.

All of it is one follower framework that later phases extend rather than replace (§2).

## 2. Considering future phases: the seams

| Phase | What it needs from followers | Seam here | That phase adds |
| --- | --- | --- | --- |
| 23 Crime & Bounty | The party's crimes; arresting the party; companions in jail | The party is one set the deed rules read (§6.6); `follower-leave` and `teleport` for jail | Crime and arrest rules |
| 24 Perk Trees | Perks for companions as well as the hero | Every party member is a full character with its own stats, proficiencies and pack. **Perk state must be per character, never global** (amendment, §19). | The perk trees |
| 26 Traversal | The party mounting together; companions swimming and flying after the leader | `follow` uses each follower's own movement modes and falls back to catch-up (§5.2) | Mounts, and following by mount |
| 28 Economy | Hirelings with wages; companion upkeep | The follower `kind` list is a closed set this phase owns; a later phase adds `hireling` and its contract rules | Hirelings |
| 33 Localization | Names, barks, interjections | All text stays in authored fields | Locales |
| 39 Mobile | Switching characters by touch | Party portraits are tappable (§11) | Touch layout |
| Co-op (not on the roadmap) | Two players, two characters | The `controlled` pointer is one per input source; there is one source now | A second source |
| 20 Audio (built) | Barks, banter, the listener | `speak` from party members; the listener follows the controlled character (§3.3) | — |
| 21 Schedules (built) | A companion's life outside the party | Residents; joining suspends a schedule, leaving resumes it (§5.3) | — |

## 3. The central design decision: the protagonist and the controlled character

### 3.1 Two roles, one entity each

| Role | What it is | Who | Changes when |
| --- | --- | --- | --- |
| **Protagonist** | The story's player: what `by: 'player'` means to every trigger, condition, quest, standing rule and game-over rule | The entity with `playerControlled` (F) | Never in play |
| **Controlled** | The character receiving input: WASD, clicks, the hotbar, interaction. The camera follows it, the HUD centers on it, and Phase 20's listener sits on it. | The protagonist by default; any party member the player switches to | The player switches (§3.2) |

- **What changes.** The runtime keeps a `controlled` pointer, saved. F's input step, click helpers and interaction target read it instead of "every `playerControlled` entity". Clients read `controlledIndex()` where they read `playerIndex()` for camera, HUD and listener.
- **What stays.** `playerIndex()` stays, meaning the protagonist. Every existing trigger keeps its meaning.
- **The alternatives lose:**
  - **Moving `playerControlled` to the controlled character.** Every quest condition "the player is in the region" would follow whoever the player is steering. That is a silent semantic change to every authored project.
  - **Treating the controlled companion as a puppet of the protagonist,** so input still goes to the protagonist and is relayed. Two entities would then claim one input, and the order and dodge code would need a relay at every step.

  One new pointer, read in a handful of places, is the smaller change.

### 3.2 Switching

- **How:** the `switch-character` action cycles through party members that can be controlled. Party portraits (§11) and actions `party1`…`party6` pick one directly. Their default bindings are F1–F6, because Phase 11's hotbar actions `hotbar1`…`hotbar8` are the natural owners of the number keys (§0.3 #12). Both are rebindable through Phase 11.
- **Switching is a command,** `switch-character { to: EntityId }`, applied at F's step 1 like every other, so replays reproduce it. The actions above are client actions in Phase 11's sense, like the hotbar's: they send the command and add nothing to the `InputFrame`.
- **Who can be controlled:** the protagonist and companions. Escorts, summons and pets cannot (§4).
- **The switch is immediate.** The character left behind returns to its AI at once. The newly controlled one drops its brain and takes input from the next tick.
- **A controlled character who goes down,** dead or incapacitated, hands control to the next standing party member, the protagonist first. With nobody standing, control stays where it is.
- **A tactical pause** (E, Q1) stops the simulation while the player switches and issues orders. It is a client action, `tactical-pause`, default key Q (unused by F's default bindings: WASD, J, K, Space, E and the mouse), rebindable in Phase 11. The client simply stops ticking, so the simulation needs nothing new. Switches and orders given while paused are commands applied on the first tick after resume (§6.3). Meanwhile the client shows the pending choice: the chosen portrait is highlighted and the camera pans to it.

### 3.3 Who the world sees

| System | Reads |
| --- | --- |
| Quests, triggers, conditions, standing, EXP, game over | The protagonist (`by: 'player'`), plus the party rules of §6.6 |
| Input, click-to-act, the hotbar, interaction | The controlled character |
| Camera, HUD focus, Phase 20's listener and hearing range | The controlled character |
| Portals (Phase 17) | A touch portal fires for the controlled character only; a follower walking over it does nothing. **The whole party travels.** |
| Dialogue | Started by the controlled character, voiced by the protagonist (§10) |

New `EntityMatch` variants let authors say which they mean:
- `{ by: 'controlled' }`: the controlled character.
- `{ by: 'party' }`: the protagonist, companions and pets, the characters on the party bar. Escorts and summons are not the party; `following` (§5.1) covers them.

### 3.4 Who acts on a command, and one hotbar per character

By the time this phase is built, Phases 7, 8, 10 and 11 have added the commands the UI sends: equip, unequip, use an item, cast, set a hotbar slot. Each acts on "the player".

- **Every character command gains `actor?: EntityId`.** Omitted, it means the controlled character. The Character and Inventory tabs of §11 pass a companion explicitly, so the player can equip Serana without switching to her. The runtime rejects an `actor` that is not the protagonist or a companion in the party, with a diagnostic. This is one optional field per command, and the commands are still applied at F's step 1 like every other.
- **The hotbar becomes one per character.** Phase 11's single `hotbar` save block becomes `hotbars: Record<EntityId, HotbarSlot[]>`, eight slots each. The protagonist's bar migrates from the old block. The HUD shows the controlled character's bar; `hotbar1`…`hotbar8` fire from it.

The alternative, a single shared hotbar, loses: it would offer Serana's spells while the player controls the hero, and the hero's potions while controlling her.

---

## 4. One framework, four kinds

```ts
type FollowerKind = 'companion' | 'escort' | 'summon' | 'pet';

interface ComponentData {
  // ...
  follower?: {                             // NEW: what kind of follower this archetype becomes when it joins
    kind: FollowerKind;
    mortal: boolean;                       // companions and pets: default false (knocked out instead, §7.1)
    portrait?: AssetRef;                   // the party bar
  };
}
```

| | Companion | Escort | Summon | Pet |
| --- | --- | --- | --- | --- |
| Joins by | `follower-join` | `follower-join` | The `summon` effect (§9) | `follower-join` |
| Leader | The controlled character | The controlled character | Its summoner | The controlled character |
| Player can control it | **Yes** | No | No | No |
| Has a pack and trades | **Yes** | No | No | No |
| Crosses maps | Yes | Yes | **No:** despawns on a map change | Yes |
| Counts toward the party cap | Yes | No (its own cap) | No (per-summoner cap) | Yes (its own cap) |
| At zero health | Knocked out unless `mortal` | Its own rules: dies, or authored `incapacitate` | Dies | Knocked out unless `mortal` |
| Speaks | Barks, banter, interjections | Barks | — | Barks (a bark can be a growl) |

```ts
ProjectSettings.party: {                   // NEW
  maxCompanions: number;                   // default 3; engine cap 5
  maxPets: number;                         // default 1; engine cap 2
  maxEscorts: number;                      // default 2; engine cap 4
  formation: 'column' | 'wedge' | 'ring';  // default 'wedge'
  spacing: number;                         // hexes between slots; default 1.5
  catchUpHexes: number;                    // default 20 (§5.2)
  recoverFraction: number;                 // health on standing up after a fight; default 0.3 (§7.1)
  storyMode: 'disabled' | 'optional' | 'forced';   // default 'disabled' (§7.2)
  storyModeLabel?: string;                 // player-facing name; default "Story Mode"
}
```

## 5. Joining, following, leaving (22A)

### 5.1 Joining and leaving

```ts
| { type: 'follower-join'; target: EntityMatch }      // the target's follower component decides its kind
| { type: 'follower-leave'; target: EntityMatch; stay?: 'here' | 'home' }   // default: companions home, escorts here
// events
| { type: 'follower-joined'; who: EntityMatch }
| { type: 'follower-left'; who: EntityMatch }
// conditions
| { type: 'in-party'; who: EntityMatch; within?: number } // companions and pets; within: hexes from the controlled character
| { type: 'following'; who: EntityMatch }               // any follower kind
```

**Joining:**
- It is refused, with a diagnostic, when the kind's cap is full, the target has no `follower` component, or it is dead or incapacitated.
- A joining entity gets `persistent`; its brain switches to its follower brain (§6.1); its schedule is suspended.
- **A placed entity gives up its placement** (§0.3 #10). Its placement key goes into its map's `removed` set and is cleared from the entity, which carries on as a spawned entity. When it later stays somewhere, it is that map's spawned entity, saved in `MapDelta.spawned` like any other. Without this rule, the placement would spawn a second copy when the player returns to its map.
- **A resident in the party** is not spawned by Phase 21's map loading (§6.2 there), because it is already traveling as a persistent entity.

**Leaving:**
- It removes `persistent` and restores the entity's own brain.
- **`stay: 'home'`:** a resident resumes its schedule and is caught up (Phase 21 §5.5). A companion who leaves on another map walks off through a portal toward home (Phase 21 §6.3).
- **`stay: 'here'`:** the follower stays where it stands. Off its original map, it remains there as an ordinary spawned entity of that map (F §5.10). Alva, delivered to Volkihar, stays in Volkihar.

### 5.2 The `follow` behavior

F's brain behaviors gain `{ kind: 'follow' }`:

1. **Formation slot.** The follower takes its slot around its leader by the party's `formation` and `spacing`. Slots are ordered by join order, which is deterministic (L5).
2. **Re-pathing.** It re-paths when the slot has moved more than 2 hexes from its last path target, at most once every 0.5 s per follower. More than 4 hexes from its slot, it moves at up to 1.25× its own speed, so a slower companion closes the gap behind a sprinting player instead of being teleported over and over. (Phase 6's sprint is a player input role, not something a brain can use.)
3. **Catch-up.** When the follower is more than `catchUpHexes` away, or has had no path for 2 s, and the leader cannot see it, it is teleported to its slot. This covers a leader who swims, flies or takes a scripted jump the follower cannot (Phase 26 extends this).
4. **Holding.** When the leader stops, followers stop in their slots facing outward.

Summons follow their summoner; everyone else follows the controlled character.

### 5.3 Residents and placements in the party

- **Companions are residents.** Their life before and after the party is Phase 21's schedule; the validator warns on a companion that is not.
- **Escorts may be placements.** Alva is a placement on her map, and the `stay` rule of §5.1 decides where she ends up.
- **While in the party,** a member is serialized with the persistent entities (F §5.10). Its resident block records only that it is in the party.

---

## 6. Party AI, orders and the party's fights (22A)

### 6.1 The follower brain

Each `follower` archetype names a brain whose routine state uses `follow`, with transitions to fight and back. The editor offers a template.

**Stances** change what that brain's acquisition will pick:

| Stance | Acquires |
| --- | --- |
| `aggressive` (default for companions and summons) | Any hostile in range, as F acquisition does |
| `defensive` (default for pets and escorts) | Only entities targeting or hitting a party member |
| `passive` | Nothing; follows, and flees when hit |

The stance is one byte per party member, read by acquisition with one comparison.

### 6.2 Orders

| Order | Effect | Applies to |
| --- | --- | --- |
| **Follow** (default) | `follow` the leader | Any follower |
| **Hold here** | Stand at a point, still fighting by stance from there | Companions, pets, summons |
| **Attack my target** | Sets the follower's target to the controlled character's target | Companions, pets, summons |
| **Stance** | Aggressive, defensive, passive | Companions, pets, summons |

Orders apply to one member, chosen from its portrait, or to all.

### 6.3 Orders as commands

Every order is an F command, `order-follower { who; order }`, applied at the start of a tick (F step 1). Orders given during the tactical pause (§3.2) queue and apply on resume. That is also what keeps replays exact.

### 6.4 Friendly fire and relations

- Party members are in the protagonist's faction (Phase 19), so friendly fire between them follows Phase 19 §5.
- Followers that join with another faction take the protagonist's faction while following and get their own back when they leave (saved as `formerFaction`, §12). Escorts keep theirs.
- A grudge a companion holds is cleared when it joins.

### 6.5 The party's combat state

Phase 13's combat state becomes the **party's**:

```
engaged ⇔ some hostile targets any party member or escort, or any of them traded a hit with a hostile
```

- **Unchanged:** the linger, `combat-started` and `combat-ended`, and every reader: rest, travel, autosave, combat music.
- **Changed:** "the player is in combat" now means "the party is", which is what rest and travel refusals need with a party.

### 6.6 The party's deeds (E, Q2–Q5)

| Rule (owner) | With a party |
| --- | --- |
| EXP (Phase 9, D209) | A kill or knockout whose `lastHitBy` is **any party member or one of their summons** awards EXP to the protagonist, once per entity, as if the protagonist had landed the blow. Otherwise letting a companion fight would cost the player EXP. |
| Proficiencies (Phase 18) | Each companion has its own proficiency levels. **The character that acts trains**, whether controlled or AI. Summons, pets and escorts do not train. Each companion's levels are runtime state on its entity, like the protagonist's. |
| Standing (Phase 19) | Witnessed harm by **any party member** counts as the player's: the party acts for the player. Summons count as their summoner's party. |
| Companion level | A companion's `progression.level` follows the protagonist's. Its attributes grow by authored amounts per level (`levelGrowth`, §12). Companions keep no EXP pool of their own. |

---

## 7. Knocked out, and back (22A)

### 7.1 Companions and pets

E: a companion at zero health is knocked out and stands up when the fight ends, unless the game marks it mortal.

**Where the rule sits.** Phase 13 §6.1 picks the first incapacitation rule that applies. For a companion or pet that is not `mortal`, one step is added:

1. The active encounter's `incapacitateParticipants`, if the entity is a participant (unchanged).
2. Its own `incapacitate` component (unchanged).
3. **NEW: the party rule,** `{ recoverAfterMs: null, healthFraction: party.recoverFraction }`.
4. Otherwise, die.

An author who gives a companion its own `incapacitate`, for example one that recovers after 10 s, still wins over the party rule.

**Standing up.** `recoverAfterMs: null` means "until `revive` or `kill`" in Phase 13. The engine runs Phase 13's `revive`, at `party.recoverFraction` (default 0.3), on every character down under the party rule, on the first tick when both hold:
- the party is out of combat (§6.5);
- at least `combat.lingerMs` has passed since that character went down.

In a fight, that tick is `combat-ended`. Outside a fight (a trap, a fall, poison ticking after the last enemy died), no `combat-ended` will come, so the second condition alone brings them back. v1 tied recovery to `combat-ended` only, which would have left such a companion down for good. It is the same `revive` a script would use, so there is nothing new to keep in step.

- **During the fight,** a downed companion can be revived with `revive`, for example from a healing skill's script.
- **Control.** If the controlled character goes down, control moves on (§3.2).
- **Mortal companions** die like any NPC. A dead resident stays dead (Phase 21 §6.4). What its pack does follows P9-Q4, still open; with that question's lean, everything but its equipped gear drops on the body.
- **Escorts** use their own `incapacitate` if they have one, which is how a quest keeps Alva alive; otherwise they die, and the quest decides what that means.
- **Summons** simply die.

### 7.2 The protagonist, and Story Mode (E, Q7)

**By default the protagonist goes down by Phase 13's rules, unchanged:** game over, or a knockout where one is authored. A party still standing does not save the run. The protagonist is the story's player, as in Baldur's Gate.

**Story Mode (E)** lets companions fight on. With it on, the protagonist's rule order in Phase 13 §6.1 gains one step:

1. The active encounter's `incapacitatePlayer` (unchanged).
2. A region's `incapacitatePlayer` (unchanged).
3. The protagonist's own `incapacitate` component (unchanged).
4. **NEW, Story Mode only: the party rule (§7.1), if at least one companion is standing.**
5. Otherwise, die: game over.

Authored knockouts still come first, because a fight the author made non-lethal has its own outcome and its own `onRecover`.

**While the protagonist is down:**
- Control moves to the next standing companion (§3.2). When the protagonist stands up, control returns to him, unless the player has switched since.
- Companions, pets and summons fight on. The protagonist stands up with the others, by §7.1's rule.
- Quests still read the protagonist as "the player". He is down only until the fight ends, so a quest never runs for long on a character who cannot act.

**The whole party down.** In Story Mode, when no companion is left standing (each knocked out, or dead if mortal) and the protagonist is down under the party rule, the engine runs Phase 13's `kill` on the protagonist. His death commits, and everything that already follows a player's death runs as it does today:
- F's starter trigger "player died → end-session defeat";
- Phase 11's permadeath path, which retires the run.

There is no new event and no second game-over path (L6).

**Who keeps the run open:** the protagonist and companions, the characters the player can control. Pets and summons fight on while a companion stands, but they do not hold the run open on their own: a dog alone should not drag out a fight the player cannot steer.

**Who turns it on:**

```ts
ProjectSettings.party.storyMode: 'disabled' | 'optional' | 'forced';   // default 'disabled'
ProjectSettings.party.storyModeLabel?: string;                         // the player-facing name; default "Story Mode"
```

- **The pattern is Phase 11's permadeath** (§5.1 there). `optional` shows a toggle at character creation; `forced` states it as a condition of the game.
- **With `optional`, unlike permadeath, it can be changed later** in Options, because it only makes the game easier. `forced` cannot be turned off. The exception is a permadeath run: there it is frozen at creation, since switching it on mid-run would soften the ironman run that permadeath exists for.
- **The setting lives in the save** (`SaveState.party.storyMode`), because the runtime's zero-health rule reads it. Changing it from Options is a command, `set-story-mode { on }`, applied at F's step 1, so replays stay exact.
- The label is authored text, so a game can rename it without code.

---

## 8. Packs and trading (22C)

E: each companion carries its own items.

- **The pack** is the companion's own `inventory` component (Phase 8), with stacks and no carry limit. A companion's starting pack is authored on its archetype.
- **Gear.** A companion equips from its own pack, through the same equip command the player uses (Phase 7) with `actor` set to it (§3.4). Its Character tab does this without switching to it. An item in someone else's pack is traded over first.
- **Money is the party's.** There is one wallet, the protagonist's; companions do not carry currency, so trading and shops have one purse.
- **Pickup.** The controlled character picks up into its own pack. Quest items always go to the protagonist's pack, whoever picks them up, so quest conditions keep reading one inventory.
- **Trading.** A trade screen shows two packs side by side, the controlled character's and a chosen party member's. Items are dragged across or exchanged in stacks. It opens from the party bar or by interacting with a companion.
- **Shops** (Phase 14) buy from and sell to the controlled character's pack, with the party wallet.
- **Leaving** keeps the pack with the companion: a resident's items are saved with it, so rejoining finds them. A mortal companion's death drops it.

## 9. Summons and pets (22C)

### 9.1 Summons

Phase 10's effect union gains:

```ts
| { type: 'summon'; archetypeId: Id<'archetype'>; count: number; durationMs: number | null; max: number }
```

- **Where they appear:** `count` copies spawn around the target point and join as `summon` followers of the caster, in its faction.
- **Limit:** at most `max` per caster for that archetype; the oldest is dismissed first. Engine caps: 8 per caster, 16 summons alive at once.
- **When they end:** `durationMs` runs out, the caster dies or is incapacitated, or the map changes.
- **A map change dismisses them first** (§0.3 #11). A cross-map teleport removes every summon before `leaveMap()` captures the old map, so none is written to its `MapDelta.spawned`. Summons are never saved off the current map.
- **Saves do not keep summons.** The save snapshot skips them, as a map change does, so a game loaded mid-fight starts without them. Keeping them would mean saving a summoner link and a timer for entities that last a minute.
- **NPCs summon too,** because the effect does not care who casts it.

### 9.2 Pets

A pet is a `follower` of kind `pet`. It joins by action (a dog fed a bone), follows the controlled character, fights by stance, and crosses maps. It cannot be controlled and has no pack. A pet is normally a resident, so leaving sends it home.

---

## 10. Talking with a party (22A, 22B)

- **Who speaks.** Interaction is started by the controlled character, but the conversation is the protagonist's: conditions, choices and their actions read the protagonist as "the player", as they do today.
- **Interjections.** Phase 14 nodes already take `conditions` (§3.3 there). Phase 12's condition union gains `in-party { who: EntityMatch; within?: number }`, true when the matched character is in the party and, with `within`, that many hexes or fewer from the controlled character. A node whose speaker is Serana, gated by `in-party { who: Serana, within: 10 }`, is how she speaks up when Harkon talks to the player. Phase 14 itself does not change.
- **Banter while traveling** uses triggers and Phase 20's `speak`, with captions. An authored `banter` timer is just a trigger on a timer, gated by `in-party` for both speakers, so it needs nothing new.
- **Talking to a companion** opens its own dialogue tree, whose choices can include trade, orders and leave.

## 11. UI

**HUD (Phase 11):**
- **The party bar:** portraits of protagonist, companions and pets, with health, a stance icon, and a knocked-out state. Escorts are listed smaller. Clicking a portrait or pressing F1–F6 (`party1`…`party6`) switches control; right-clicking opens orders.
- **The controlled character's** health, resources and hotbar take the main HUD; the protagonist's portrait is marked.
- **Summons** show as small counters under their caster's portrait.
- **The tactical pause** dims the world and shows "Paused" with the pending switch and orders; Q resumes.
- **A downed protagonist in Story Mode** shows on the party bar as knocked out, like any companion, with his portrait still marked.

**Screens:**
- **Character creation** shows the Story Mode toggle when `storyMode` is `optional`, and states it when `forced`, beside Phase 11's permadeath toggle.
- **Options** has the Story Mode toggle, except in a permadeath run (§7.2).
- **Character and Inventory** show the controlled character by default, with tabs for each companion.
- **The trade screen** shows two packs side by side.

**Editor:**
- Follower settings on the archetype; party settings in project settings; a follower-brain template.
- **Playtest:** a party overlay showing formation slots, leaders, stances and catch-up teleports.

## 12. Data model summary

| Addition | Where | Chunk |
| --- | --- | --- |
| `ComponentData.follower`; `ProjectSettings.party`; `FollowerKind` | F §4.5 | 22A |
| `follow` behavior; stances; `follower-join`, `follower-leave`, `order-follower`; `in-party`, `following`; `follower-joined`, `follower-left`; `EntityMatch` `controlled` and `party` | F §4.5 | 22A, 22B |
| `ComponentData.levelGrowth?: Record<Id<'attribute'>, number>` (attribute points per level, for companions following the protagonist's level) | F §4.5, Phase 6 | 22A |
| The `controlled` pointer; the `switch-character` command; client actions `switch-character`, `party1`…`party6`, `tactical-pause` | F §5.9; Phase 11 | 22B |
| `party.storyMode`, `party.storyModeLabel`; the `set-story-mode` command; Story Mode in the protagonist's rule order | Phases 11, 13 | 22B |
| `actor?: EntityId` on every character command (equip, unequip, use item, cast, hotbar) | Phases 7, 8, 10, 11 | 22B |
| `hotbars: Record<EntityId, HotbarSlot[]>` replacing the single `hotbar` block | Phase 11 §10 | 22B |
| `ProjectSettings.party.recoverFraction`; the party rule in Phase 13's rule order | Phase 13 §6.1 | 22A |
| `summon` effect | Phase 10 | 22C |
| `in-party` condition, usable on dialogue nodes | Phase 12 | 22A |

```ts
SaveState.party: {                         // NEW
  members: { id: EntityId; kind: FollowerKind; joinOrder: number;
             formerFaction?: Id<'faction'> }[];   // restored on leaving (§6.4); escorts keep theirs, so none
  controlled: EntityId;
  storyMode: boolean;                       // from character creation; changed by set-story-mode (§7.2)
  stances: Record<EntityId, 'aggressive' | 'defensive' | 'passive'>;
  orders: Record<EntityId, { kind: 'follow' | 'hold' | 'attack'; x?: number; y?: number; target?: EntityId }>;
}
```

Members travel in F's `persistent` list. Summons are never saved: they are dismissed before a map change, so they are never written to a map delta, and the save snapshot skips them (§9.1). Stances and orders are recorded for members only. Each companion's hotbar is in Phase 11's `hotbars` block (§3.4); its pack, gear and proficiencies are components on its entity, as the protagonist's are.

## 13. Validation and lint

**Errors:**
- `party` caps above the engine caps.
- `spacing` ≤ 0.
- `summon` with `count` < 1, `max` < `count`, or `max` > 8.
- `follower-join` on an archetype without `follower`.
- `levelGrowth` naming an unknown attribute.
- `storyModeLabel` empty when given.

**Lint:**
- A companion archetype that is not used by any resident.
- A follower archetype whose brain has no `follow` state.
- A companion without a portrait.
- An escort leaving with `stay: 'home'` that is not a resident.
- An interjection node whose speaker is not a companion.

## 14. Resource budgets

| Item | Budget |
| --- | --- |
| Followers | ≤ 5 companions + 2 pets + 4 escorts + 16 summons |
| Follow re-paths | ≤ 1 per follower per 0.5 s, within F's 8 path requests per tick |
| Catch-up | One sight test per follower per 0.5 s, only beyond `catchUpHexes` |
| Party combat state | The Phase 13 check over ≤ 28 characters (the protagonist and 27 followers) instead of one: still ≤ 0.02 ms |
| Switch control | O(1) |
| Save | Party block ≤ 11 members (summons are not saved) |

The tick bench gains a variant with a full party and 16 summons in a 60-entity fight, within F's 4 ms tick and with no new per-tick allocation.

## 15. Emberfall

The fixture gains what the signature tests need, on top of Phase 21's anchors and residents:
- **A companion resident** with a schedule, a portrait, a follower brain, a starting pack and a hotbar of two skills. A dialogue choice runs `follower-join`; another opens trade.
- **An escort placement** on the village map, delivered to a region on Phase 21's second test map with `stay: 'here'`.
- **A pet** that joins when given an item.
- **A summon skill** on the companion, raising two skeletons for 30 s, `max: 3`.
- **An interjection:** a node in the Elder's tree gated by `in-party { who: companion, within: 10 }`.
- **A sentry fight** that knocks the companion out and stands her up at `combat-ended`.

## 16. Build order

| Chunk | Contents | Seam |
| --- | --- | --- |
| **22A Party and followers** | The `follower` component and kinds; join and leave; `follow` with formation and catch-up; follower brains and stances; orders as commands; the party combat state; the deed rules of §6.6; knocked-out recovery; `levelGrowth`; residents in the party; escorts; interjections and `in-party`; the save block; tests | Serana follows and fights; Alva can be escorted |
| **22B Switch control** | The `controlled` pointer and its readers (input, click helpers, interaction, camera, HUD, listener); `switch-character`; automatic hand-off; `EntityMatch` `controlled` and `party`; the tactical pause; portals firing for the controlled character; the party bar; **Story Mode** (it needs control to move to a companion); tests | Builds on 22A's party |
| **22C Packs, summons and pets** | Companion packs, pickup and quest-item rule, the trade screen, shops on the controlled pack, the party wallet; the `summon` effect; pets; Character and Inventory tabs; tests | Builds on 22A; independent of 22B except the trade screen's "controlled" side |

Each chunk passes F §9.6's gates.

## 17. Testing

### 17.1 ★ Signature tests

1. **★ Serana** (22A).
   - She joins and follows in a wedge, and is caught up when left behind out of sight.
   - She crosses a portal and a fast-travel jump with the party, and fights by stance.
   - Knocked out mid-fight, she stands at 30% when `combat-ended` fires.
   - Rest is refused while she is still engaged.
   - Save and load anywhere in that sequence keep every fact.
2. **★ Switch control** (22B).
   - Mid-fight, the player switches to Serana: WASD, clicks and dodge drive her; the camera, HUD and listener follow her; the protagonist's AI follows her in formation.
   - A trigger on `region-entered { who: player }` still fires only for the protagonist, while `{ who: party }` fires for her.
   - When she is knocked out, control moves back to the protagonist.
   - A replay with switches reproduces identical state.
   - Each character keeps its own hotbar: Serana's spells show while she is controlled, the hero's potions while he is. A sword traded into her pack is equipped from her Character tab without switching.
3. **★ Alva's escort** (22A). Alva joins as an escort, follows across two maps, is caught up after a scripted jump she cannot make, and is delivered with `follower-leave { stay: 'here' }`. She remains in Volkihar after the player leaves and returns. **Back on her home map, her original placement does not spawn a second Alva** (§0.3 #10). Phase 15's escort objective completes.
4. **★ Packs and summons** (22C).
   - Serana picks up a sword while controlled and it lands in her pack; a quest item she picks up lands in the protagonist's.
   - Trading moves stacks both ways; she equips from her own pack.
   - She leaves and rejoins with her pack intact.
   - Serana casts a `summon` skill: three skeletons follow her, are capped at `max`, and vanish when the duration ends, when she is knocked out, and on a map change.
5. **★ Story Mode** (22B). The same fight three ways:
   - **Off:** the hero falls with Serana standing; `entity-died`, then the starter trigger ends the session in defeat.
   - **On, Serana wins:** the hero is knocked out, control moves to Serana, she finishes the fight, and at `combat-ended` both stand at 30%, with control back on the hero.
   - **On, Serana falls too:** the moment she goes down, the hero is killed through `kill`; `entity-died` fires once and the session ends in defeat. Under permadeath the run is retired, and the Options toggle was never shown.
   - An authored encounter knockout still wins over Story Mode.

### 17.2 Behavior tests

- Caps per kind; joining refused when dead, incapacitated or full.
- `stay: 'home'` resumes a schedule with catch-up.
- Stances filter acquisition as §6.1; orders queue while paused and apply on resume.
- A joining companion takes the protagonist's faction and gets its own back on leaving; its grudge is cleared.
- The deed rules of §6.6, each in isolation.
- Mortal companions die and drop their packs.
- Interjections show only when the companion is in the party and near.
- Shops use the controlled character's pack and the party wallet.
- Summons are absent from the old map's `MapDelta.spawned` after a map change (§0.3 #11), and absent from a save taken mid-fight.
- A companion's own `incapacitate` wins over the party rule; an encounter's `incapacitateParticipants` wins over both (§7.1).
- A companion downed by a trap outside any fight stands up `lingerMs` later (§7.1).
- In Story Mode, a pet left standing alone does not keep the run open; `set-story-mode` applies at the next tick and replays exactly.
- A resident in the party is not spawned a second time when the party enters the map its schedule names.
- A command whose `actor` is not the protagonist or a companion in the party is rejected with a diagnostic.
- Validation and lint: one test per rule in §13.

### 17.3 Determinism, isolation, budgets

- Replays with joins, switches, orders and summons reproduce identical state.
- `party.ts` and `followers.ts` live in `runtime`.
- The bench variant and zero-allocation gate (§14).

## 18. Decisions locked

- **Two roles.** The protagonist (`playerControlled`, `by: 'player'`) and the controlled character (a saved pointer) are different roles. Input, camera, HUD and listener follow the controlled character; story rules follow the protagonist.
- **Switching.** The player can switch control to the protagonist or any companion, through a command. Control hands off automatically when the controlled character goes down.
- **Commands name their actor,** defaulting to the controlled character; every character has its own hotbar.
- **One framework, four kinds:** companions, escorts, summons, pets. Only companions are controllable and carry packs; summons and pets take stances and orders instead.
- **Following.** `follow` with formation, re-pathing and catch-up teleport. Stances and orders for the AI, applied as commands.
- **The party's combat state** replaces the player's. Party kills give the protagonist EXP; whoever acts trains; party harm counts for standing; companions level with the protagonist (§6.6).
- **A tactical pause** on its own key, with switches and orders applied on resume.
- **Defeat.** Companions and pets are knocked out under a party rule that sits third in Phase 13's rule order, and stand at `party.recoverFraction` (default 30%) once the party is out of combat and the linger has passed, unless `mortal`.
- **The protagonist's fall is game over by default. Story Mode** (an authored setting, `optional` or `forced`) knocks him out instead while a companion stands; when none does, `kill` commits his death and the existing game-over path runs.
- **Joining gives up a placement,** so a placed follower never returns as a duplicate.
- **Packs.** Companions carry their own packs and equip from them. The party has one wallet; quest items go to the protagonist.
- **Summons** are a Phase 10 effect, capped, timed, and ended by the caster's fall or a map change.
- **Interjections** are dialogue nodes spoken by party members, gated by `in-party`.

## 19. Amendments this requires elsewhere

**Applied in this change** (design documents):

| Document | Section | Change |
| --- | --- | --- |
| `ROADMAP.md` | Phase 22 row; numbering; §4 | Phase 22 designed (v1), three chunks. Hirelings listed as later, unplaced work. Crime & Bounty is Phase 23 and Perk Trees Phase 24, version-style (D218). Phase 20's row corrected from v1 to v2. |
| `ROADMAP_GAP.md` | Phase 22; §4.1; §5; §6 | This phase's seven questions, closed in v2; gap G8 (hirelings); coverage row. |
| Phases 18–21 | Forward references | Crime & Bounty and Perk Trees renamed to Phase 23 and Phase 24 (D218). |
| `DECISIONS_LOG.md`, `PROGRESS.md`, `README.md` | — | D218, D219, D220, D221; status row; folder index. |

**Outstanding**, to apply when the code lands:

| Document | Amendment | When |
| --- | --- | --- |
| F §5.9, §7.9b, the runtime API | Input, click helpers and interaction read the `controlled` pointer; `controlledIndex()` beside `playerIndex()`. **This changes a foundation rule:** "input drives every `playerControlled` entity" becomes "input drives the controlled character". | With 22B |
| F §6.5, §5.10 | A placed entity that joins the party gives up its placement; summons are dismissed before `leaveMap()` captures a map, and the save snapshot skips them | With 22A, 22C |
| F §4.5 | The additions of §12 | 22A–C |
| Phase 9 R.4 | Kills by any party member or their summons award EXP to the protagonist, once per entity | With 22A |
| Phases 7, 8, 10 | Character commands gain `actor?`, defaulting to the controlled character | With 22B |
| Phase 10 | The `summon` effect | With 22C |
| Phase 11 | The party bar; Character and Inventory tabs; the trade screen; the `switch-character`, `party1`…`party6` and `tactical-pause` actions; the Story Mode toggle at character creation and in Options (hidden under permadeath); **`hotbar` becomes `hotbars`, one per character** (§10 there) | 22B, 22C |
| Phase 12 | The `in-party` condition | With 22A |
| Phase 14 | Shops sell from and buy into the controlled character's pack | With 22C |
| Phase 15 §9 | Escort and follow objectives become playable | With 22A |
| Phase 17 §3.2 | A touch portal fires when the **controlled character's** foot enters it, not "the player's"; it moves the party | With 22B |
| Phase 13 §5, §6.1 | The party's combat state; the party rule third in everyone else's rule order, and fourth in the player's under Story Mode | With 22A, 22B |
| Phase 18 §5.1 | "Only the player trains" becomes "the protagonist and companions train"; proficiency state per character | With 22A |
| Phase 19 §7.4 | Witnessed harm by any party member or summon counts as the player's | With 22A |
| Phase 20 §5.1, §6 | The listener, "the player entity" today, and the footstep hearing range sit on the controlled character | With 22B |
| Phase 21 §6.2 | A resident in the party is not spawned by map loading | With 22A |
| Phase 24 (Perk Trees) | Perk state is per character, so companions can have perks | Its design |

## 20. Questions

All of v1's questions are answered (D220, §0.1).

| # | Question | Answer |
| --- | --- | --- |
| Q1 | A tactical pause? | **Yes,** on its own key (§3.2). |
| Q2 | Companion kills give the protagonist EXP? | **Yes, once per entity** (§6.6). |
| Q3 | Companions train by use? | **Yes, whichever character acts trains;** summons, pets and escorts do not (§6.6). |
| Q4 | Party harm costs standing? | **Yes** (§6.6). |
| Q5 | How companions level? | **With the protagonist's level, plus authored growth;** no EXP pools of their own (§6.6). |
| Q6 | Control summons and pets? | **No** (§3.2). |
| Q7 | The protagonist falls with companions standing? | **Game over by default. Story Mode** lets companions fight on, and ends the run when the whole party is down (§7.2). |

Nothing outstanding for E in this document. P9-Q4, still open in Phase 9, decides what a mortal companion's pack drops (§7.1).
