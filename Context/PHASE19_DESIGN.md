# Phase 19 — Faction Relations, Standing & Friendly Fire · Technical Design (v2)

*Numbered by D231 (G1), in build order. In Roadmap v0 numbering, and in decision-log entries before D231, this was Phase 18.*

**Status:** v2 — design (no code yet). Every open question answered (D213). Written on 6 Dec 2026 against *LoreEngine Foundation — Phases 1–5* (cited as **F**) and the designs of Phases 6–18. Phase numbers follow the build order (D231).

**Depends on:**
- **F:** factions and the relation grid (§4.5, §7.7), `friendlyFire` (§4.5), attack contact (§7.8), sight (§7.6), variables and `variable-changed` (§5.7), the seeded RNG.
- **Phase 7:** weapons, `AttackDef` use, the hit-application step.
- **Phase 8:** items, currencies, `ShopDef`.
- **Phase 9:** the `progression` component's `level`.
- **Phase 10:** `affects`.
- **Phase 12:** the `favor_<factionId>` variables and the Variables editor.
- **Phase 14:** `provoke`, `pacify`, the hostile dialogue tree, shops.
- **Phase 13:** `combat-ended`, the corpse rule.

All of them are built before this phase.

**Blocks:**
- Phase 21 (NPC schedules and crowds): guards and townsfolk react through relations and standing.
- Phase 22 (companions): the party shares the player's faction, so relations and friendly fire apply to it.

**Stage:** Stage 1 · **Effort:** Extra High · **Chunks:** two. 19A Relations and friendly fire; 19B Standing.

### Revision history

| | Change | Why |
| --- | --- | --- |
| v2 | Q1–Q5 answered. `provoke` writes a grudge, so the resolver's grudge and grid layers, mutual hostility and the acquisition change are built with Phase 13, their first consumer (§15). On a faction with standing, `propagateToFaction` drops standing into Hostile (§6). Crime and bounty is a separate phase in the new LoreEngine `ROADMAP.md`. No player difficulty option or faction-level override for friendly fire. | E's answers, 6 Dec 2026 (§0.1) |
| v1 | First design. A runtime relation grid with per-entity grudges; hostility mutual for fighting, alliance one-way. Friendly fire: a universal toggle plus per-source overrides on weapons, attacks and items; spells follow their own targeting. Standing on a 0–100 scale stored in Phase 12's favor variables, with authored bands that drive hostility, shop prices and yield and bribe odds. Standing moves on witnessed harm and rival spillover. | E's answers, 6 Dec 2026 (§0.1) |

---

## 0. Decisions and findings this design is built on

### 0.1 E's decisions (6 Dec 2026)

| Question | E's decision | What it means here |
| --- | --- | --- |
| Friendly fire | **A universal toggle, plus case-by-case toggles on weapons, spells, items and so on** (E's brief). | `ProjectSettings.friendlyFire` stays the universal toggle. Weapons, creature attacks and damaging items carry an optional `friendlyFire: 'on' \| 'off'` that overrides it (§5). |
| Does friendly fire make a spell aimed at enemies hurt allies in its blast? | **No; spells follow their targeting.** | A spell's or ability's toggle is its existing `affects` (Phase 10): `'all'` hurts allies, `'enemies'` never does. Spells get no second field, and the universal toggle does not apply to them (§5.2). |
| What standing drives | **Hostility by band, shop prices, yield and bribe odds.** | §7.3, §8, §9. |
| What moves standing automatically | **Harming members, and rival spillover.** No decay. | §7.4, §7.5 |
| When harm counts | **Only if witnessed.** | The victim surviving it, or a member who can see it (§7.4). |

Follow-up answers, 6 Dec 2026 (v1's open questions):

| Question | E's decision | What it means here |
| --- | --- | --- |
| Q1 `provoke` as a grudge | **Yes.** | Phase 14's `provoke` writes a grudge; `provokedFaction` is gone. Phase 14 is built first, so it builds the grudge layer, mutual hostility and the acquisition change (§15). |
| Q2 Friendly fire as a player difficulty option | **No.** | Not built. |
| Q3 Faction-level friendly fire | **No; universal and per source only.** | Not built. |
| Q4 Crime and bounty | **A separate phase, on top of the current ones, in the roadmap.** | Added to the new LoreEngine `ROADMAP.md` after Phase 22. |
| Q5 `propagateToFaction` on a standing faction | **Yes, drop standing into Hostile.** | §6 |

### 0.2 Is this the right phase?

Yes. Roadmap v0's Phase 18 is "Faction Relations, Standing & Friendly Fire", with chunks 18A (relations and fire) and 18B (standing). This design keeps that split. Phase 14 §6.5 deferred standing here, and gap G2 (hostiles do not acquire whoever hits them) was proposed here.

### 0.3 Findings from source

| # | Verified | Where | Consequence |
| --- | --- | --- | --- |
| 1 | `FactionTable` builds the relation grid once at session start from `FactionDef.relations` and is never written again. Relations are one-way ("a's stance toward b"); missing is neutral; a faction is its own ally; no faction is neutral to everyone. | `runtime/src/factions.ts`; F §7.7 | Relations cannot change in play today. This phase adds a mutable runtime copy and saves its changes (§4.3). |
| 2 | Four places read relations: acquisition (`brains.ts` 172), attack contact (`combat.ts` 348), click orders (`orders.ts` 59), and the `relation` condition (`conditions.ts` 132). | runtime | One resolver replaces the three entity-level reads (§4.2). The condition reads the runtime grid. |
| 3 | A click on an entity is an attack only when the **clicker** regards it as hostile. | `orders.ts` 59 | A faction that turns hostile toward the player one-way, or an NPC with a grudge, could attack the player while a click on it opened dialogue. Hostility must be mutual for fighting (§3.2). |
| 4 | Acquisition drops a target only when it dies, becomes untargetable, or goes unseen for `forgetMs`. | `brains.ts` 141–151 | A pacified or befriended enemy would keep attacking. It must also drop a target that is no longer hostile (§4.4). |
| 5 | Attack contact skips allies unless `friendlyFire` is on; it is a single project setting. | `combat.ts` 348; F §4.5 ("Phase 18 adds per-source overrides") | The per-source chain goes here and in the shared hit step (§5). |
| 6 | Phase 10's `affects` ('enemies', 'allies', 'all', 'self') already decides who a skill can touch. | `PHASE10_DESIGN.md` §5.3 | E's answer: spells follow it. It resolves through this phase's relations. |
| 7 | Phase 8 items have a `damage` effect that goes through Phase 7's `deal-damage` (the thrown flask). | `PHASE8_DESIGN.md` R.4, §4.3 | A damaging item is a friendly-fire source. |
| 8 | Phase 12 auto-creates a save-scoped number variable `favor_<factionId>` per faction. Variables have no bounds. | `PHASE12_DESIGN.md` §6.6, R.2; F `VariableDef` | Standing **is** that variable; one store, no copy. Optional `min` and `max` on variables keep it in 0–100 whichever action writes it (§7.1). |
| 9 | Phase 14's `provoke` swapped an NPC's `faction` to `provokedFaction` (default the seed `hostile` faction), saved as a component patch. `propagateToFaction` switched every member. `pacify` reversed it. | `PHASE14_DESIGN.md` R.3, §6.1–§6.3 | **Changed by Q1 (D213):** `provoke` now writes a grudge, and Phase 14 builds it. |
| 10 | Phase 14's hostile tree offers yield and bribe as authored choices; §6.2c planned "a `yield` action that consults standing and the level gap" once standing exists. | `PHASE14_DESIGN.md` §6.2c | `attempt-yield` and `bribe` (§9). |
| 11 | `ShopDef` names its `merchantId`; buy prices are authored per stock row; sales pay `sellRateMultiplier` × value, and that margin is what keeps Phase 8's no-arbitrage rule. | `PHASE8_DESIGN.md` §5.3; `PHASE14_DESIGN.md` §5.3 | Standing scales buy prices only, never below any sell rate (§8). |
| 12 | Enemies have no level; only the player's `progression` has one. | `PHASE9_DESIGN.md` §5.2, §7.1 | The level gap in the yield curve reads a fixed `progression.level` on NPCs that have one, and 1 otherwise (§9). |
| 13 | F's editor already has the N × N faction grid. | F §8.6 | Standing settings join each faction's form (§12). |

---

## 1. Goal

At the end of this phase, who fights whom can change during play: an author can make two factions go to war, and a villager struck by accident turns on whoever hit them. Friendly fire is one universal toggle, overridden per weapon, creature attack and damaging item. Spells follow their own targeting. The player has a standing of 0–100 with each faction that opts in. Its named bands decide whether that faction is hostile, what its merchants charge, and how readily its fighters accept a surrender or a bribe. Standing rises and falls with authored deeds, with witnessed attacks and killings of its members, and with help given to its enemies.

## 2. Non-goals

| Deferred | Owner |
| --- | --- |
| Standing decay over time | Not built (E, 6 Dec). |
| A crime and bounty system (fines, jail, guards arresting) | **Phase 23 (Crime & Bounty)**, a separate phase after Phase 22 in the LoreEngine `ROADMAP.md` (D213, D218). It builds on this phase's witnesses and standing. |
| Standing between NPC factions, or between the player's companions and factions | Not built. Standing is the player's; faction-to-faction stance is the relation grid. Companions are Phase 22. |
| A faction-level friendly-fire override (Roadmap v0's fourth level) | Not built (D213): universal and per source only. |
| Friendly fire as a player difficulty option | Not built (D213): the universal toggle is the game's setting. |
| Multi-faction membership | Not built; Phase 14 §6.4's "one faction, many tags" stands. |
| Witnesses who report later, or witness memory that killing them erases | Not built. Witnessing is decided at the moment of the act (§7.4). |
| Stealth and detection beyond line of sight (light, sound) | Phase 30, Stealth (D233). Disguises came earlier, in Phase 23. |

## 3. The central design decision

### 3.1 Three layers, one resolver

Who regards whom how is decided in exactly one function, `relations.stance(i, j)`: entity *i*'s stance toward entity *j*. The first layer that has an answer wins:

| Layer | What it holds | Written by |
| --- | --- | --- |
| 1. **Grudge** | This entity is hostile to one faction, whatever its own faction thinks. | Phase 14's `provoke`, and being struck while not hostile (§4.4). `pacify` clears it. |
| 2. **Standing band** | A standing-driven faction's stance toward the player's faction, from the player's band (§7.3). | 19B, on every standing change |
| 3. **Relation grid** | Each faction's stance toward each other faction: authored, plus runtime changes. | `set-relation` (§4.3) |

Each layer has one writer, and no system reads relations any other way.

The alternatives lose:
- **Re-swapping factions for every change** (Phase 14's original provocation model). A villager hit by a bandit would join the seed `hostile` faction and might then be welcomed by monsters or attacked by the guards. A grudge changes one stance and nothing else, which is why `provoke` now writes one too (D213).
- **A separate standing store.** Standing would then live in two places, the favor variable that Phase 12 already ships and a new one. It lives only in the variable.

### 3.2 Hostility is mutual for fighting; alliance is one-way

The grid stays asymmetric, as F and Warcraft III have it. Fighting reads it like this:

```
hostile(i, j) = stance(i, j) is hostile  OR  stance(j, i) is hostile
ally(i, j)    = stance(i, j) is ally
```

- **Acquisition, click-to-attack, and Phase 10's `affects: 'enemies'`** use `hostile`. Someone attacking you can always be fought back, and your allies help against them.
- **Friendly fire and `affects: 'allies'`** use `ally`, as the attacker or caster sees it.

Without this rule a faction that turned hostile one-way, or an NPC holding a grudge, could attack the player while a click on it opened dialogue (§0.3 #3). That is a change to F §7.7, recorded in §18.

---

## 4. Relations (19A)

### 4.1 Data

```ts
// No change to FactionDef.relations (F §4.5). Additions elsewhere:

interface EquipmentDef { friendlyFire?: 'on' | 'off' }   // Phase 7 — weapons; absent = the attack's or universal
interface AttackDef    { friendlyFire?: 'on' | 'off' }   // F — creature and unarmed attacks
interface ItemDef      { friendlyFire?: 'on' | 'off' }   // Phase 8 — items with a damage effect

// Actions
| { type: 'set-relation'; a: Id<'faction'>; b: Id<'faction'>; is: 'hostile' | 'neutral' | 'ally'; mutual: boolean }

// Event
| { type: 'relation-changed'; a?: Id<'faction'>; b?: Id<'faction'> }
```

### 4.2 The resolver

`Relations` in `runtime` (`relations.ts`) owns the runtime grid and the grudges. `stance(i, j)`, `hostile(i, j)` and `ally(i, j)` are O(1): one grudge compare, then one grid read.

The resolver replaces `factions.between` at acquisition, contact and click orders. F's `relation` condition (faction to faction) reads the runtime grid, so it sees `set-relation` and standing.

**Who builds what (D213).** Phase 14 builds the resolver with its grudge and grid layers, the three call-site changes, mutual hostility and the acquisition change, because `provoke` needs them first. This phase adds writes to the grid (§4.3), struck-neutral grudges and retaliation (§4.4), and the standing layer (§7).

### 4.3 Relations that change in play

- **`set-relation`** writes one cell, or both when `mutual`. It raises `relation-changed` when a cell actually changes.
- **Cells owned by standing are refused.** A standing-driven faction's stance toward the player's faction belongs to standing (§7.3). `set-relation` on that cell is refused with a diagnostic, and the validator rejects it in map triggers: one owner per cell.
- **The save** keeps a list of cells that differ from the authored grid, at most one per pair, and replays it on load.
- **The diagonal is always ally.** `set-relation` on a faction with itself is refused.

### 4.4 Being struck

These rules sit in the shared hit-application step (Phase 18 C3), so weapons, creature attacks, items and spells all obey them. They apply when a hit lands on a living, standing victim with health.

1. **Grudge.** If the victim is not hostile toward the attacker and does not regard it as an ally, it gains a grudge against the attacker's faction. That is a neutral being hit, including by friendly fire from a neutral. One grudge per entity; a new one replaces the old. An attacker with no faction gives no grudge.
2. **Retaliation (closes gap G2).** If the victim has `acquisition`, has no target, and is now hostile to the attacker, it targets the attacker at once, without waiting for sight.

**Pacify** (Phase 14) also clears the grudge.

**Acquisition change.** A target is also dropped as soon as it is no longer `hostile` to the acquirer, checked on the same staggered scan. A pacified, yielded or bribed enemy stops fighting within a tenth of a second.

### 4.5 Save

| What | Where |
| --- | --- |
| Runtime grid changes | `relations: { a; b; is }[]` on the save, only cells that differ from the authored grid |
| Grudges | `grudge?: Id<'faction'>` in the entity's saved state: full state on the current map, a `changed` patch for placements elsewhere |

Standing-driven cells are not saved; they are recomputed from standing on load.

---

## 5. Friendly fire (19A)

### 5.1 The chain

When a hit from the attacker would land on a victim the attacker regards as an ally (`ally(attacker, victim)`, the attacker's own view):

```
weapon hit:      weapon.friendlyFire ?? attack.friendlyFire ?? project.friendlyFire
creature attack: attack.friendlyFire ?? project.friendlyFire
item damage:     item.friendlyFire ?? project.friendlyFire
'on'  → the hit lands as on anyone else
'off' → no hit: no damage, no knockback, no hitstop, no onHit
```

The most specific source wins, in both directions: a game with friendly fire off can author one cleaving axe that hits allies, and a game with it on can author a healer's staff that never does.

**Dual-wield.** Contact decides once per swing whether a victim is hit at all, using the main-hand weapon (Phase 7 R.5's one activation). The off-hand instance follows that decision.

### 5.2 Spells and abilities follow their targeting (E)

A Phase 10 skill has no friendly-fire field, and the universal toggle does not apply to it. Its `affects` is its toggle:
- `'enemies'` never touches allies.
- `'all'` touches everyone in its shape, allies included.
- `'allies'` and `'self'` never deal damage to anyone else.

Projectiles pass through entities their skill does not affect. A friendly-fire field on skills would be a second field for what `affects` already says.

### 5.3 What friendly fire is not

- **Healing and buffs** are not friendly fire; they follow `affects` (Roadmap v0's rule).
- **Self-damage** is Phase 10's `includeCaster`.
- **Damage over time** from a status hits the entity carrying it, which its source already chose.
- **Terrain damage** has no attacker.
- **Neutrals** are always hittable. Hitting one gives it a grudge (§4.4).

---

## 6. Interactions settled in 19A

| Interaction | Rule |
| --- | --- |
| Phase 14 `provoke` | Writes a grudge against the provoker's faction (D213). Built with Phase 14. |
| Phase 14 `pacify` | Clears the grudge; a timed pacify restores it when it ends. Acquisition then drops the player (§4.4). |
| Phase 14 `propagateToFaction` | Without standing: every current member gets the grudge (Phase 14). **With standing (19B, D213):** the player's standing with the faction drops to the top of the Hostile band, or stays lower if it already is, and the band makes the whole faction a fight. Pacifying that NPC lifts standing to the next band's minimum, the same rule as an accepted yield or bribe (§9). One mechanism for group hostility. |
| Phase 13 incapacitation | An incapacitated entity is never struck (corpse rule), so it gains no grudge. Recovering keeps any grudge it had. |
| Phase 13 combat state | Retaliation and mutual hostility start combat through the same targets the tracker reads. |
| Phase 18 practice | "Hostile counterpart" means `hostile` (§3.2), so fighting an NPC with a grudge trains proficiencies. |

---

## 7. Standing (19B)

### 7.1 Where it lives

- **Storage.** Standing with faction F is Phase 12's save-scoped variable `favor_<F>`, which already exists. Every write goes through the variable store, whether it comes from `set-variable`, `change-standing`, harm or spillover.
- **Bounds.** `VariableDef` gains optional `min` and `max`, which the store clamps on every write. They are general, but standing is the first user. When a faction enables standing, its favor variable gets `min: 0, max: 100`.
- **Starting value.** It is the variable's `initial`, which the editor sets to 50 when standing is enabled and the author can change.
- **Scale.** 0–100 is fixed (E's scale). The bands are authored.

### 7.2 Data

```ts
interface FactionDef {
  // ...F §4.5
  standing?: {                         // opt-in; absent = this faction has no standing
    drivesRelation: boolean;           // the band sets this faction's stance toward the player's faction
    harm: { attack: number; kill: number };   // standing lost when witnessed; ≥ 0
    rivalSpill: number;                // 0..1: share of each gain lost with every faction hostile to this one
  };
}

interface StandingRules {              // Project.standingRules — NEW
  bands: StandingBand[];               // 2..8, ascending by min; the first min is 0
  yield: {
    levelStep: number;                 // chance per level of gap; default 0.05
    levelCap: number;                  // the gap term's limit either way; default 0.3
    bribeBase: number;                 // price at chance 0 for a level-1 NPC; default 100
    bribeCurrencyId: Id<'currency'>;
  };
}

interface StandingBand {
  name: string;                        // 'Hostile', 'Unfriendly', 'Neutral', 'Friendly', 'Allied'
  min: number;                         // inclusive lower bound
  relation: 'hostile' | 'neutral' | 'ally';   // used when drivesRelation
  priceFactor: number;                 // × buy prices at its merchants (§8)
  yieldBase: number;                   // 0..1, the curve's base (§9)
}
```

**Default bands:**

| Band | Min | Relation | Price factor | Yield base |
| --- | --- | --- | --- | --- |
| Hostile | 0 | hostile | 1.5 | 0.05 |
| Unfriendly | 20 | neutral | 1.2 | 0.25 |
| Neutral | 40 | neutral | 1.0 | 0.5 |
| Friendly | 60 | neutral | 0.9 | 0.75 |
| Allied | 80 | ally | 0.8 | 0.95 |

A faction that is hostile by authoring (bandits) simply starts with an `initial` in the Hostile band.

**Vocabulary:**

```ts
// Actions
| { type: 'change-standing'; factionId: Id<'faction'>; amount: number }   // a deed: gains spill to rivals
// Conditions
| { type: 'standing-band'; factionId: Id<'faction'>; comparator: Comparator; band: string }  // by band order
// Events
| { type: 'standing-band-changed'; factionId?: Id<'faction'> }   // the new band's index is the event's number
```

Raw numbers still work through Phase 12's `variable` condition and `set-variable`.

### 7.3 Bands drive hostility

- **Recompute on every write.** The variable store notifies `Standing` synchronously when a favor variable changes. It recomputes the band, and on a change raises `standing-band-changed` and a toast presentation event.
- **The owned cell.** For a faction with `drivesRelation`, the band's `relation` becomes the faction's stance toward the player's faction, in the runtime grid. That cell is owned by standing (§4.3). Through mutual hostility (§3.2), a Hostile band makes the whole faction a fight, and a better band ends the fight; acquisition drops the player on its next scan.
- **The player's faction** is the player entity's faction. A player with no faction makes standing drive nothing; the validator warns.
- **On load** the owned cells are recomputed from the saved variables.

### 7.4 Harm, only if witnessed (E)

**What counts.** The player attacks a member of standing faction F (a hit lands), or kills one. "Member" means the victim's current faction.

**Only harm against the peaceful counts.**
- **An attack** is charged only if the victim was not hostile to the player when the hit landed.
- **A kill** is charged if the victim was not hostile, or was hostile only through a grudge against the player's faction. That grudge means the player started it.

So self-defense costs nothing, and hitting one guard ten times charges once, because the first hit gave it a grudge.

**Witnessed means one of these:**
- **The victim**, if it survives the act. Incapacitation counts as surviving.
- **Another living, standing member of F** that has a `sight` component, is within its sight range of the player, and passes F's sight test (the same `canSee` acquisition uses) at that tick.

Candidates are found with the spatial hash and tested nearest first, at most 16 per act, in ascending index on ties (L5).

**Charge.** If witnessed, F's standing drops by `harm.attack` or `harm.kill`, through the store, so it is clamped and band-checked. Harm does not spill.

### 7.5 Rival spillover (E)

- **The trigger.** `change-standing` with a positive amount on faction F is a deed. Every faction R that has standing and that F regards as hostile in the runtime grid loses `amount × F.standing.rivalSpill`.
- **One step only.** Spillover is a plain write: it never spills further, and losses never spill.
- **Ordering.** Rivals are processed in faction order (L5).
- **Raw writes don't spill.** `set-variable` on a favor variable is a raw write and does not spill; spillover belongs to deeds.

---

## 8. Shop prices (19B, E)

- **Which standing applies:** the merchant's faction, from `ShopDef.merchantId`'s entity. With no merchant, no faction, or no standing, the factor is 1.
- **What it scales:** a shop's buy prices, what the player pays, are multiplied by the band's `priceFactor` and rounded to the shop's currency. **Sell payouts are not scaled.**
- **No-arbitrage (Phase 8's rule).** The validator requires every band's `priceFactor` ≥ the largest `sellRateMultiplier` of any shop, so no standing makes buying cheaper than what any merchant pays back. With the defaults, 0.8 ≥ 0.5.
- **Refusing to trade.** A Hostile merchant is a fight, not a shop. A merchant who refuses below some band uses Phase 14's `openConditions` with `standing-band`.

---

## 9. Yield and bribe odds (19B, E)

Phase 14 §6.2c's curve, now that standing exists. Both are actions for the hostile dialogue tree, so they sit beside the authored choices rather than replacing them.

```
chance(npc) = clamp( band(F).yieldBase
                   + clamp(levelStep × (playerLevel − npcLevel), −levelCap, +levelCap), 0, 1 )
bribePrice(npc) = round( bribeBase × (1 − chance(npc)) × npcLevel )
```

- **The inputs:** F is the NPC's faction. A faction without standing uses the Neutral band. `npcLevel` is the NPC's fixed `progression.level`, or 1 without one. A stronger player is a surrender worth accepting.
- **`attempt-yield { onAccepted: Action[]; onRefused: Action[] }`** rolls `chance` once with the seeded RNG. Each NPC allows one attempt per fight; the flag resets on `combat-ended`.
- **`bribe { onPaid: Action[]; onRefused: Action[] }`** takes `bribePrice` in `bribeCurrencyId` if the player can afford it, and refuses otherwise.
- **Dialogue shows the price** through one text token, `{bribe-price}`, which Phase 14's runner substitutes for the NPC being spoken to (§18).
- **On acceptance or payment:**
  1. The NPC is pacified, so its grudge clears.
  2. If its faction drives relations and is in the Hostile band, standing rises to the next band's minimum, because the fight is called off.
  3. `onAccepted` or `onPaid` runs.

---

## 10. Save

| What | Where |
| --- | --- |
| Standing | Phase 12's favor variables, already saved |
| Runtime grid changes | §4.5 |
| Grudges | §4.5 |
| Yield attempts this fight | A per-entity flag in full current-map entity state; cleared on `combat-ended` |

A save without the new blocks loads with the authored grid and no grudges. No version bump.

## 11. Validation and lint

**Errors:**
- Bands: 2–8, ascending, the first `min` 0, unique names, `yieldBase` in 0..1, `priceFactor` > 0.
- Any `priceFactor` below the largest `sellRateMultiplier` (§8).
- `harm` values < 0; `rivalSpill` outside 0..1.
- `set-relation` in a map trigger that targets a standing-owned cell, or a faction with itself.
- `standing-band` naming no band, or a faction without standing.
- `change-standing` on a faction without standing.
- `bribeCurrencyId` missing when any `bribe` action exists.
- A variable's `min` > `max`, or `initial` outside them.

**Lint warnings:**
- The player archetype has no faction while any faction drives relations.
- A standing faction with `harm` 0 and 0 and `rivalSpill` 0: it moves only by script, which may be intended.
- `{bribe-price}` in a dialogue with no `bribe` action.

## 12. UI

**Editor:**
- **Faction form:** a Standing section with the opt-in, drives-relation, harm, spillover, and the starting value, which edits the favor variable's `initial`.
- **F's relation grid:** standing-owned cells are marked "set by standing".
- **Project settings:** the band table, with a strip showing the bands across 0–100, and the yield parameters with a small chance-by-level-gap preview.
- **Equipment, attack and item forms:** gain the tri-state friendly-fire field: "Project default / On / Off".
- **Variables editor (Phase 12):** shows `min` and `max`.

**Playtest:** the watch panel lists standing per faction with its band. A relations overlay tints each entity by its stance toward the player, with grudges marked.

**Player:**
- **Factions screen**, a Character-screen tab: every standing faction with its band name and a bar.
- **Toasts:** "Dawnguard: Friendly".
- **Witnessed harm** shows a short "Seen by the Guards" line, so the cost is never invisible.

## 13. Resource budgets

| System | Cost | Memory | Allocation |
| --- | --- | --- | --- |
| Resolver | O(1): one Int16 compare and one grid read. Same call count as today plus the mutual check. | Grid ≤ 256 × 256 bytes; grudge Int16 per entity (16 KB at 8,192) | None |
| Grid changes | On `set-relation` only | Diff list ≤ one per pair | None per tick |
| Standing | On favor writes only: O(bands) | Nothing beyond the variables | None |
| Witness | Per charged act only: ≤ 16 sight tests | Preallocated candidate buffer | None |
| Acquisition change | One `hostile` check per held target per scan | — | None |

**Caps:** 256 factions; 2–8 bands; 16 witness tests per act. The 300-entity tick bench must stay within F's 4 ms budget with the resolver in place. A bench variant has 64 factions and frequent `set-relation`.

**Lifetimes:** the grid and standing hooks belong to the session; grudges belong to entities.

---

## 14. Emberfall

A fixture that exercises every rule:
- **Factions:** **Villagers** (neutral to the player, standing on, harm 10 and 40, no spill); **Guards** (standing on, drives relation, harm 15 and 50, spill 0); **Bandits** (standing on, initial 5 so Hostile by band, spill 0); **Wolves** (no standing, hostile by grid).
- **Rivals:** Guards regard Bandits as hostile, with rival spill on Guards 0.5, so helping the Guards costs standing with the Bandits.
- **Friendly fire:** the universal toggle is off. The test greataxe has `friendlyFire: 'on'`. A test fire flask has no override.
- **Shop:** the Guards' quartermaster runs a shop with `sellRateMultiplier` 0.5.
- **Yield and bribe:** a bandit's hostile tree offers `attempt-yield` and `bribe`, showing `{bribe-price}`.
- **Levels:** the bandit captain carries `progression.level` 5.

## 15. Build order

| Chunk | Contents | Seam |
| --- | --- | --- |
| **Built earlier, with Phase 14 (D213)** | The resolver's grudge and grid layers and its three call sites; mutual hostility; acquisition drops non-hostile targets; grudges in entity state and the save; `provoke` writes a grudge; `pacify` clears it; `stance-changed`. | Phase 14 is the first consumer. |
| **19A Relations and friendly fire** | Runtime grid and diff save; `set-relation`, `relation-changed`; struck-neutral grudges and retaliation in the hit step; per-source friendly fire on weapons, attacks and items; spells through `affects`; editor fields; relations overlay; tests. | Useful alone: wars between factions, bystanders who fight back, friendly fire per source. |
| **19B Standing** | Variable bounds; `FactionDef.standing`, `StandingRules`; bands, owned cells and their events; harm with witnesses; rival spillover; `propagateToFaction` through standing; shop prices; `attempt-yield`, `bribe`, `{bribe-price}`; `change-standing`, `standing-band`; Factions screen, toasts, watch panel; Emberfall factions; tests. | Builds on 19A's owned-cell rule and resolver. |

Each chunk passes F §9.6's gates.

## 16. Testing

### 16.1 ★ Signature tests

1. **★ The bystander** (19A). A bandit's swing at the player clips a neutral villager. The villager gains a grudge against Bandits and attacks the bandit at once; Guards and other villagers are untouched. `pacify` on the villager ends it, and acquisition drops the target within one scan. Everything survives save and load.
2. **★ Friendly fire, most specific wins** (19A). With the universal toggle off: a normal sword swing passes through an ally with no damage, knockback or hitstop; the greataxe (`'on'`) hits the ally. With the universal toggle on, an attack set `'off'` passes through. A fireball with `affects: 'enemies'` never hurts an ally in its blast, whatever the universal toggle says; `affects: 'all'` does.
3. **★ A faction turns** (19B). The player attacks a guard while another guard watches: standing with Guards drops by 15. The first guard holds a grudge; hitting it again charges nothing. Killing a guard unseen charges nothing; killing one in sight of another charges 50. Standing crosses into Hostile: `standing-band-changed` fires, every guard acquires the player, and clicking a guard attacks. Raising standing back to Unfriendly with `change-standing` ends the fight on the next scan.
4. **★ Standing in the economy** (19B). The quartermaster's prices at Friendly are 0.9 × list and at Allied 0.8 × list; selling pays 0.5 × value at every band. `change-standing +20` with Guards costs Bandits 10. A bribe's price shown through `{bribe-price}` equals what `bribe` takes. `attempt-yield` gives the same outcome on a replay with the same seed, allows one attempt per fight, and on acceptance lifts Bandits to the next band's minimum.

### 16.2 Behavior tests

The resolver, mutual-hostility and acquisition tests are written with Phase 14, which builds those pieces (D213); this phase extends them with the standing layer.

- **Resolver:** the order of the three layers; mutual `hostile` against one-way `ally`; no faction is neutral to all; the diagonal is always ally.
- **`set-relation`:** one cell and mutual; refused on standing-owned cells and on the diagonal; the diff list round-trips the save; `relation` condition reads it.
- **Retaliation:** only with `acquisition`, only with no current target, only while hostile; incapacitated victims gain nothing.
- **Friendly fire:** dual-wield follows the main hand; an item's damage effect obeys its own field; damage over time and terrain are unaffected.
- **Variable bounds:** `set-variable add 500` on a favor variable stores 100; bounds on a non-favor variable work the same.
- **Witnesses:** a member out of sight range, behind a cliff, incapacitated or dead does not witness; the 16-candidate cap holds; ties resolve by index.
- **Spillover:** first-order only; raw `set-variable` does not spill; losses do not spill.
- **Shops:** no `merchantId`, a merchant without standing, and a validator test that refuses a `priceFactor` below a shop's sell rate.
- **Yield:** the chance formula at both level-gap caps; a faction without standing uses Neutral.
- **Propagation with standing:** provoking a guard with `propagateToFaction` on a standing faction drops standing to the top of Hostile, or leaves it lower; no per-member grudges are written; pacifying lifts standing to the next band's minimum.
- **Validation and lint:** one test per rule in §11.

### 16.3 Determinism, isolation, budgets

- The Emberfall replay with fights, witnesses, yields and bribes reproduces identical state.
- `relations.ts` and `standing.ts` live in `runtime` and import no client package.
- The bench and zero-allocation gates (§13).

### 16.4 Reader manifest

| Field | Reader | Test id |
| --- | --- | --- |
| `EquipmentDef.friendlyFire`, `AttackDef.friendlyFire`, `ItemDef.friendlyFire` | `runtime/combat`, `runtime/hits` | `19A.ff.chain` |
| `FactionDef.standing.drivesRelation` | `runtime/standing` | `19B.standing.bands` |
| `FactionDef.standing.harm` | `runtime/standing` | `19B.standing.harm` |
| `FactionDef.standing.rivalSpill` | `runtime/standing` | `19B.standing.spill` |
| `StandingRules.bands` (each field) | `runtime/standing`, `runtime/shops`, `runtime/yield` | `19B.standing.bands`, `19B.shop.prices`, `19B.yield.curve` |
| `StandingRules.yield` | `runtime/yield` | `19B.yield.curve`, `19B.yield.bribe` |
| `VariableDef.min`, `VariableDef.max` | `runtime/variables` | `19B.variables.bounds` |

### 16.5 Non-regression

Every earlier test passes. The intended behavior changes, each with its own test:
- Hostility is mutual for fighting.
- Acquisition drops non-hostile targets.
- Struck neutrals now fight back.

No Emberfall faction was one-way hostile before this phase; if the fixture audit finds one, it is logged in `DECISIONS_LOG.md` when 19A is built.

---

## 17. Decisions locked

- Relations resolve in one function, in three layers: grudge, then standing band, then the runtime grid. Each layer has one writer. The grudge and grid layers, mutual hostility and the acquisition change are built with Phase 14.
- `provoke` writes a grudge; `provokedFaction` is gone. On a faction with standing, `propagateToFaction` drops standing into Hostile, and pacifying lifts it to the next band.
- No player difficulty option and no faction-level override for friendly fire. Crime and bounty is its own later phase, Phase 23.
- Hostility is mutual for fighting; alliance stays one-way.
- `set-relation` changes the grid in play; only differences from the authored grid are saved. Standing owns its cells.
- A neutral struck by anyone gains a grudge against the attacker's faction. A victim with no target retaliates at once. Acquisition drops targets that are no longer hostile.
- Friendly fire: the universal toggle, overridden by `'on'` or `'off'` on weapons, attacks and damaging items; most specific wins. Spells follow `affects` and ignore the toggle.
- Standing is Phase 12's favor variable, bounded 0–100 by new variable bounds. Bands are authored: name, min, relation, price factor, yield base.
- Bands drive hostility (opt-in per faction), buy prices (never below any sell rate), and yield and bribe odds.
- Standing moves by authored deeds, by witnessed harm against the peaceful, and by first-order rival spillover on gains. There is no decay.
- Witnesses: the surviving victim, or a member with sight of the player at that tick, at most 16 tested.

## 18. Amendments this requires elsewhere

**Applied in this change** (design documents):

| Document | Section | Change |
| --- | --- | --- |
| `ROADMAP_GAP.md` | G1, G2; Phase 19 | G2 closed by §4.4. v1 added Phase 19's questions; v2 closes them (D213) and updates G1 now that `ROADMAP.md` exists. |
| Phase 14 | R.3 note, §3.6b, §6.1, tests, decisions | `provoke` writes a grudge; `provokedFaction` removed; `pacify` clears grudges; propagation by grudge, and from 19B by standing; `faction-changed` renamed `stance-changed`; the resolver's grudge and grid layers, mutual hostility and the acquisition change are built with Phase 14 (D213). |
| `ROADMAP.md` | New | The LoreEngine roadmap, with Crime & Bounty after Phase 22 (D213). |
| `DECISIONS_LOG.md` | D212, D213 | E's answers. |
| `PROGRESS.md`, `README.md` | Status row; folder index | This design; `ROADMAP.md`. |

**Outstanding**, to apply when the code lands:

| Document | Amendment | When |
| --- | --- | --- |
| F §7.7 | Relations resolve through grudge, standing and the runtime grid. Hostility is mutual for fighting. Acquisition also drops a target that is no longer hostile. | With 19A |
| F §4.5 | `AttackDef.friendlyFire`; `VariableDef.min` and `max`; `set-relation`; `relation-changed`; grudges in entity state. F's line "Phase 18 adds per-source overrides" becomes this design. | 19A, 19B |
| F §7.8 | Contact's friendly-fire check uses the chain in §5.1. | With 19A |
| Phase 7 | `EquipmentDef.friendlyFire`. The hit-application step (Phase 18 C3) hosts grudges, retaliation and the item friendly-fire check. | With 19A |
| Phase 8 | `ItemDef.friendlyFire`. Shop buy prices use the band factor. | 19A, 19B |
| Phase 10 | `affects: 'enemies'` uses `hostile` and `'allies'` uses `ally` (§3.2). Projectiles pass through entities their skill does not affect. | With 19A |
| Phase 12 | The Variables editor shows bounds; favor variables of standing factions get 0–100. | With 19B |
| Phase 14 | The runner substitutes `{bribe-price}`. `attempt-yield` and `bribe` join the hostile tree's actions. `propagateToFaction` switches to standing on standing factions. | With 19B |

## 19. Questions

All of v1's questions are answered (D213, §0.1).

| # | Question | Answer |
| --- | --- | --- |
| Q1 | Should `provoke` write a grudge instead of swapping the faction? | **Yes.** Built with Phase 14. |
| Q2 | Friendly fire as a player difficulty option? | **No.** |
| Q3 | Faction-level friendly-fire override? | **No;** universal and per source only. |
| Q4 | Crime and bounty? | **A separate phase,** after Phase 22 in `ROADMAP.md`. |
| Q5 | `propagateToFaction` on a standing faction drops standing into Hostile? | **Yes** (§6). |

Nothing outstanding for E in this document.
