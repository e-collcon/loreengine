# Phase 24 — Perk Trees · Technical Design (v2)

*Numbered by D231 (G1), in build order. In Roadmap v0 numbering, and in decision-log entries before D231, this was Phase 20.19.*

**Status:** v2 — design (no code yet); every open question answered (D226). Written on 7 Dec 2026 against *LoreEngine Foundation — Phases 1–5* (cited as **F**), the runtime on `main`, and the designs of Phases 6–23. Phase numbers follow the build order (D231).

**Depends on:**
- **F:** conditions (`all`, `any`, `not`), `EventPattern`, the executor, components and placement overrides, the save.
- **Phase 6:** attributes, `StatContribution`, `deriveStats` and its contribution bags.
- **Phase 7:** per-weapon damage.
- **Phase 9:** the `progression` component, `level-up`.
- **Phase 10:** skills, `knownSkills`.
- **Phase 11:** character creation, the Character screen, menus, the save.
- **Phase 12:** variables, `explain()`, the vocabulary registry.
- **Phase 18:** proficiencies, their levels, `GatedContribution`, milestones, the `progression` tick slot.
- **Phase 22:** companions as full characters.

All of them are built before this phase.

**Blocks:** nothing in Stage 1 waits on it. Every later phase that wants a perk-tunable number registers a modifier key (§7.3).

**Stage:** Stage 1 · **Effort:** Extra High · **Chunks:** three. 24A Perk core; 24B Tiers, challenges and slots; 24C Tracks.

### Revision history

| | Change | Why |
| --- | --- | --- |
| v1 | First design. One perk definition with three ways in (spend points, granted automatically, slotted), one requirement language (Phase 12 conditions), one effect pipeline (Phase 6 contribution bags plus a modifier registry), point pools with sources, and trees that are layouts, not logic. Optional tracks give classes and multiclassing. Seven editor presets: Oblivion, Kingdoms of Amalur, plain level perks, Skyrim, Fallout 4, Starfield, Neverwinter Nights. | E, 7 Dec 2026 (§0.1) |
| v2 | E took every lean (D226). Q3 became a toggle, off by default: Neverwinter Nights' multiclass experience penalty (§9.3). The answers are now settings: `ProjectSettings.perks` with `companionPerks` and `freeRespec` (§10.5). Found in review: companions on auto-build had no way to assign track levels, so `autoTracks` was added (§10.4). | E, 7 Dec 2026 |

---

## 0. Decisions and findings this design is built on

### 0.1 E's brief (7 Dec 2026)

E asked for one perk tree engine that combines:

| Model | How it works | Where |
| --- | --- | --- |
| **Oblivion**, perks by skill level | Each skill has mastery levels at 25, 50, 75 and 100, and reaching one grants that skill's perk automatically. Nothing is chosen. | §4, §12 |
| **Kingdoms of Amalur**, class-based | Ability points go into three trees (Might, Finesse, Sorcery). Points spent unlock **Destinies**, which act as classes: you pick one to be active, and points can be reset for a fee. | §5.3, §8 |
| **Plain level-based** | Perks at character levels, some granted automatically and some chosen. | §4, §12 |
| **Skyrim** | One perk point per character level; perks sit in a tree per skill, need a skill level and usually a prerequisite perk; some have ranks. | §4–§6, §12 |
| **Fallout 4** | One point per level; a chart of perks per attribute (SPECIAL); a perk needs the attribute at its row, and further ranks need character levels; a point can also raise an attribute. | §4–§6, §12 |
| **Starfield** | One point per level; skills in categories with four tiers that open after 4, 8 and 12 points in that category; rank 1 is bought, later ranks need a challenge done plus a point. | §8, §12 |
| **Neverwinter Nights**, the older comprehensive system | Feats every three character levels, class bonus feats, prerequisites on ability scores, attack bonus, skills, other feats and class levels; multiclassing; prestige classes with entry requirements. E asked how it fits. | §9, §13 |

E also asked to **optimize for a scalable design.** §14 sets the limits, and §6.3 keeps evaluation proportional to what changed.

Renumbering on the same day (D224): Crowd Scripting is Phase 25, NPC Crime & Faction Wars Phase 29 (renamed by D232), and Stage 3 follows Stage 2 (Phases 33–39 since D233).

### 0.2 Is this the right phase?

Yes. Phase 18 left perk trees to a separate phase (E, 6 Dec, D211), with milestones as the seam. Phase 10 left "passive skills / talent trees" as a sibling database it did not build. E placed this phase before Phase 26 (D216). Everything it needs exists by now.

### 0.3 Findings from source

| # | Verified | Where | Consequence |
| --- | --- | --- | --- |
| 1 | F's conditions already compose with `all`, `any` and `not`, and Phase 12 adds `explain()`, which Phase 14 uses to say why a dialogue choice is locked. | F §4.5 (line 504); `PHASE12_DESIGN.md` §R.2 | **Requirements are Phase 12 conditions** (§5). The tree screen explains a locked perk with the same function. No second requirement language. |
| 2 | `deriveStats` takes contribution bags: `equipment`, `buffs`, and Phase 18's `proficiencies`. `GatedContribution` gates a contribution by a weapon or armor tag, and a weapon-gated `physDamage` lands on that weapon's hits only. | `PHASE6_DESIGN.md` §6; `PHASE18_DESIGN.md` §4.1, §7.1 | Perk effects are a fourth bag, `perks`, of `GatedContribution`s (§7.1). Per-weapon perks ("+20% one-handed damage") reuse Phase 18's rule. |
| 3 | Phase 18's milestones fire actions once when a proficiency level is reached. They are one-shot: nothing is owned afterward. | `PHASE18_DESIGN.md` §7.2 | Oblivion's mastery perks are **persistent** bonuses, so they are automatic perks (§5.2), not milestones. Milestones stay for one-shot actions (Q4). |
| 4 | `knownSkills` is a component; learning is the `learn-skill` effect. Phase 10 left passive skills and talent trees to "a sibling database". | `PHASE10_DESIGN.md` R, §2 | A perk can grant a skill **while owned** (§7.1), so a respec takes it away. Learned skills stay in `knownSkills`, untouched. |
| 5 | Phase 9's `progression` holds `level`, `exp` and `unspentPoints` (attribute points) and raises `level-up`. | `PHASE9_DESIGN.md` §4, §7.1 | Perk points are **separate pools** (§6), not `unspentPoints`. Fallout 4's "a point can raise an attribute" is a perk whose effect is +1 to that attribute (§12). |
| 6 | No design has character classes. Phase 11's creation presets are an archetype plus base attributes. | Phases 6, 9, 11 | Classes arrive here as optional **tracks** (§9). Starfield's backgrounds are presets that own perks (§10.1). |
| 7 | Phase 22 made companions full characters, with proficiencies of their own, and required perk state to be per character. Phase 23 named perks that change bribe rates, escape times and sentences as a seam. | `PHASE22_DESIGN.md` §2, §6.6, §19; `PHASE23_DESIGN.md` §3 | Perk state lives on each character's entity (§10.3). Engine numbers other than core stats change through a **modifier registry** that each owning phase registers (§7.3). |

### 0.4 Sources for the models

- Oblivion: UESP, *Oblivion:Skills*; the Construction Set's `iSkillApprenticeMin` … `iSkillMasterMin` (25, 50, 75, 100).
- Kingdoms of Amalur: the Fextralife wiki, *Destinies* and *Abilities*; Amalur Wiki, *Destinies*.
- Skyrim: UESP, *Skyrim:Perk* and *Skyrim:Perks*.
- Fallout 4: Bethesda.net, *Fallout 4's Character System*; Fallout Wiki, *Fallout 4 perks*.
- Starfield: Starfield Wiki (starfieldwiki.net), *Starfield:Skills*; Fextralife.
- Neverwinter Nights: NWN Wiki (Fandom), *Feat*, *Class* and *Multiclass penalty*.

---

## 1. Goal

At the end of this phase, an author can build each of the seven systems from the editor's presets, with no code:
- **Oblivion:** Blade reaches 50, and its Journeyman perk switches on by itself.
- **Amalur:** points spent in Might unlock a destiny card; the player slots it, and a fee at an NPC resets every point.
- **Plain levels:** level 5 grants a perk; level 6 gives a point to spend on a list.
- **Skyrim:** a point per level goes into One-Handed's tree, where a ranked damage perk's third rank needs One-Handed 40.
- **Fallout 4:** Iron Fist needs Strength 1; its rank 4 needs level 31; a point can buy +1 Strength instead.
- **Starfield:** Security rank 2 opens after its lockpicking challenge; the Expert tier opens after 8 points in Tech.
- **Neverwinter Nights:** level 6 gives a feat and a class level; four levels of Fighter give a bonus feat from the fighter list; a prestige class opens once its prerequisites hold.

All of it is one engine whose cost grows with what changes, not with how many perks exist (§6.3, §14).

## 2. Non-goals

| Deferred | Owner |
| --- | --- |
| Neverwinter Nights' spell slots per caster level, and preparing spells | Not planned. Phase 10 casts from mana and cooldowns. Tracks can grant skills by class level (§9), which covers spell lists, but not Vancian slots. |
| Turn-based uses of feats (extra attacks per round, attacks of opportunity) | With turn-based combat, later (D209). |
| Perks for crowd agents | Phase 25 may promote an agent into an NPC, who can then carry fixed perks (§10.4). |
| A level cap or experience changes | Phase 9 owns the curve. Perks can scale experience gained through a modifier (§7.3). |

## 3. Considering future phases: the seams

| Phase | Needs | Seam here | That phase adds |
| --- | --- | --- | --- |
| 25 Crowd Scripting | Promoted crowd NPCs with abilities | Fixed perks on archetypes (§10.4) | Promotion rules |
| 26 Traversal | Riding and swimming perks | Modifier keys registered by Phase 26 (§7.3) | Its keys |
| 27 Weather | Cold resistance perks | `resistBonuses` already work; any weather number registers a key | Its keys |
| 28 Economy | Barter perks | Price modifiers already registered for shops (§7.3) | Market keys |
| 29 NPC Crime & Faction Wars | Gang leaders with perks | Fixed perks on archetypes | — |
| 33 Localization | Perk names and descriptions | All text authored | Locales |
| 39 Mobile & Touch | The tree screen on phones | Layouts are data (§8.1); the client picks the presentation | Touch layout |

---

## 4. The central design decision: everything is a perk; only the way in differs

Every model E named is the same thing underneath: **a named bundle of effects that a character comes to own, behind requirements.** The models differ in only four places:

| Differs in | Oblivion | Amalur | Plain levels | Skyrim | Fallout 4 | Starfield | NWN |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **How a perk is gained** | Automatically | Bought (abilities); unlocked, then slotted (destinies) | Both | Bought | Bought | Bought, then challenges | Bought (feats); automatic (class features) |
| **What gates it** | Skill level | Points in a tree | Character level | Skill level + a prior perk | Attribute + character level | Points in a category + a challenge | Attributes, skills, feats, class levels |
| **Where points come from** | — | 3 per level | Per level | 1 per level | 1 per level | 1 per level | Every 3 levels + class bonus feats |
| **How it is drawn** | A list per skill | Three trees + a card deck | A list | A constellation per skill | A chart, one column per attribute | Four tiers per category | A filtered list |

So LoreEngine has **one perk definition, three ways in, one requirement language, one effect pipeline, point pools with sources, and trees that are layouts.** Each model is data, built from a preset.

**The pieces:**

| Piece | What it is | § |
| --- | --- | --- |
| **Perk** | A bundle of effects, with 1–20 ranks. Each rank has requirements, a cost and effects. | §5 |
| **Way in** | `choose` (spend points), `auto` (granted when requirements hold), plus `slot` (owned, but active only while slotted) | §5.2 |
| **Requirements** | Phase 12 conditions, with a few new ones | §5.4 |
| **Pool** | A kind of point, with sources (levels, proficiency levels, class levels, actions) and a filter of what it can buy | §6 |
| **Effects** | Stat contributions (Phase 6), skills granted while owned, capabilities, modifiers, one-shot actions | §7 |
| **Tree** | A layout (graph, chart, tiers, list) and a scope for "points spent here" | §8 |
| **Track** | An optional leveled progression: a class. Feeds pools, grants perks, is a requirement. | §9 |

**What this rejects:**
- **A system per model.** Seven engines would drift, and a game could not mix Skyrim's skill trees with Amalur's destinies.
- **Trees as logic.** Skyrim's edges, Fallout 4's rows and Starfield's tiers are all requirements. Drawing them is a layout choice. Edges are derived from `has-perk` requirements, so there is one source of truth.

---

## 5. Perks (24A)

### 5.1 Data

```ts
interface PerkDef {                          // Project.perks — NEW, at most 1,024
  id: Id<'perk'>;
  key: string;                               // 'armsman'
  name: string;
  description?: string;
  icon?: AssetRef;
  treeId: Id<'perkTree'>;                    // drawn in exactly one tree (§8)
  acquire: 'choose' | 'auto';                // §5.2
  slotGroupId?: Id<'perkSlotGroup'>;         // owned perks of a slot group act only while slotted (§5.3)
  exclusiveGroup?: string;                   // owning one perk of the group hides the rest
  tags: string[];                            // 'fighter-bonus', 'metamagic', 'combat'… read by pool filters (§6)
  ranks: PerkRank[];                         // 1..20
}

interface PerkRank {
  requires: Condition[];                     // all must hold (§5.4); empty: none
  cost: number;                              // points, for `choose` perks; 0 for `auto`
  challenge?: { event: EventPattern; count: number; label: string };   // Starfield (§5.5)
  effects: PerkEffect[];                     // the perk at this rank (§7)
  text?: string;                             // what this rank does, for the screen
}
```

### 5.2 Three ways in

| Way | Gained by | Costs | Used for |
| --- | --- | --- | --- |
| `choose` | The player spends points from an eligible pool (§6), rank by rank, when the rank's requirements hold | `cost` points | Skyrim, Fallout 4, Starfield, Amalur abilities, NWN feats, a level list |
| `auto` | The engine grants each rank as soon as its requirements hold | Nothing | Oblivion's masteries, perks at fixed levels, NWN class features, Amalur's destinies (unlocked by points spent) |
| A `slotGroupId` on either | Owning makes it **available**; it **acts** only while slotted (§5.3) | — | Amalur's destinies; any "pick one active stance" design |

### 5.3 Slots (Amalur's destinies)

```ts
interface PerkSlotGroupDef {                 // Project.perkSlotGroups — NEW, at most 8
  id: Id<'perkSlotGroup'>;
  name: string;                              // 'Destiny'
  count: number;                             // slots; Amalur: 1
  swap: 'anytime' | 'out-of-combat' | 'by-action';   // by-action: only `slot-perk` from a trigger or dialogue
}
```

- **Owned is not active.** An owned slot-group perk gives no effects until it is in a slot.
- **Swapping:**
  - **When.** The player swaps from the Perks screen as `swap` allows: anytime, out of combat (Phase 22's party combat state), or only by `slot-perk`.
  - **How it applies.** Swapping is a command, so replays reproduce it.
- **The engine fills empty slots.** A slot that is empty when a perk of its group becomes owned is filled with it, so a new game's first destiny acts at once.
- **The player's prompt.** Amalur asks you to pick a destiny each level; the Perks screen does the same when a better slot-group perk is newly owned.

### 5.4 Requirements are conditions

`requires` is a list of Phase 12 conditions, all of which must hold, and F's `any` and `not` compose them. Skyrim's Smithing tree, where a perk can follow either of two neighbors, is one `any`.

**New conditions this phase adds:**

| Condition | True when | Models |
| --- | --- | --- |
| `character-level { who; comparator; value }` | The character's `progression.level` compares true | Plain levels, Fallout 4's ranks, NWN |
| `attribute { who; attributeId; comparator; value; permanent? }` | The attribute compares true. With `permanent` (the default inside perk requirements), only base, allocated, proficiency and perk contributions count, not equipment or buffs. | Fallout 4's SPECIAL, NWN's ability scores |
| `has-perk { who; perkId; rank? }` | The character owns that perk at that rank or higher | Skyrim's edges, NWN's feat chains |
| `perk-points-spent { who; treeId; comparator; value }` | Points spent on perks drawn in that tree compare true | Amalur's destinies, Starfield's tiers |
| `track-level { who; trackId; comparator; value }` | The character's level in that track compares true (§9) | NWN's class features and class feats |
| `has-capability { who; key }` | Some active perk grants that capability (§7.1) | Gating content on "can pick Expert locks" |

**Existing conditions that also work as requirements:**
- Phase 18's `proficiency-level`, for Skyrim, Oblivion and NWN's skill ranks.
- Phase 12's `variable`, for quest flags and counters.
- Phase 19's `standing-band`.
- Phase 6 derived-stat checks such as NWN's base attack bonus, read through `attribute` or a derived-stat condition if one exists by build time (checked at reconciliation).

**Only stable conditions are allowed.** A requirement must be a condition whose inputs the engine can index (§6.3): the ones above, `variable`, `standing-band`, and `all`, `any` and `not` over them. `chance`, `in-region`, `alive`, brain-local conditions and anything else that changes without an event are rejected by validation. This is what lets automatic perks be re-checked only when something they depend on changes.

**Requirements gate gaining, not keeping (Q2).**
- **The rule.** Once owned, a perk stays active even if a requirement later fails, as in Skyrim. A curse that drains Strength does not strip a Fallout 4 perk.
- **The exception: respec** (§5.6) re-checks everything it touches.
- **Slotting** re-checks the slotted perk's requirements when it goes into a slot.

### 5.5 Challenges (Starfield)

A rank may carry `challenge: { event, count, label }`:
- **When counting starts.** Counting begins once the previous rank is owned; for rank 1, as soon as the perk is visible.
- **What counts.** Each event matching `event`, Phase 12's `EventPattern` (the same shape a trigger listens for), adds 1, up to `count`.
- **What it gates.** The rank becomes buyable when the count is reached and its other requirements hold. The point is still spent, as in Starfield.
- **The screen** shows `label` and the progress: "Pick 5 locks (3/5)".
- **Saved** per character (§10.3). Counters for perks at their top rank are dropped.

A lockpicking challenge, for example, counts a `lock-picked` event if the game has one, or a `variable-changed` on an authored counter.

### 5.6 Respec

```ts
| { type: 'respec'; who: EntityMatch; scope: { treeId: Id<'perkTree'> } | { poolId: Id<'perkPool'> } | 'all' }
```

1. Every `choose` rank in scope is removed and its points go back to the pool that paid for them (§10.3 records it).
2. Any owned perk, in or out of scope, whose requirements no longer hold is removed too, and so on until nothing changes. Automatic perks come back if their requirements still hold.
3. Slots are re-checked.
4. Raise `perks-reset`.

Amalur's Fateweaver is a dialogue choice that takes a fee and runs `respec { scope: 'all' }`. Skyrim's Legendary skill is a trigger: `respec { treeId: one-handed }`, then `train-proficiency` down to 15, if the game wants it. Phase 18 has no way to lower a level, so a Legendary reset needs one more action, `set-proficiency-level`, added here (§11).

---

## 6. Points (24A)

### 6.1 Pools

```ts
interface PerkPoolDef {                      // Project.perkPools — NEW, at most 16
  id: Id<'perkPool'>;
  name: string;                              // 'Perk Points', 'Feats', 'Fighter Bonus Feats', 'Ability Points'
  sources: PointSource[];
  buys?: { treeIds?: Id<'perkTree'>[]; tags?: string[] };   // what it may pay for; absent: anything
  capUnspent?: number;                       // most points held unspent; default none
}

type PointSource =
  | { on: 'creation'; amount: number }                                         // NWN's first feat; Starfield's three
  | { on: 'character-level'; amount: number; every?: number; from?: number }  // Skyrim 1; Amalur 3; NWN every 3 from 3
  | { on: 'proficiency-level'; amount: number; proficiencyId?: Id<'proficiency'>; every?: number }
  | { on: 'track-level'; trackId: Id<'track'>; amount: number; levels: number[] };   // NWN fighter: 1, 2, 4, 6…
// Points from quests, books and trainers: the `grant-perk-points` action (§11).
```

### 6.2 Paying

- **Eligible pools.** A `choose` rank can be paid from any pool whose `buys` matches its perk: its tree is listed, or it carries a listed tag. Absent `buys` matches everything.
- **Which pool pays.** When several eligible pools have points, the screen lets the player pick; the default is the first in authored order. NWN's choice between a general feat slot and a fighter bonus slot is that choice.
- **The receipt.** The pool that paid is recorded with the rank, so a respec refunds the right one (§10.3).
- **Buying is a command,** `buy-perk { who; perkId; poolId }`, applied at F's step 1. It is refused, with the reason from `explain()`, if requirements fail, the challenge is not done, or the pool lacks points.

### 6.3 When automatic perks are checked: cost follows change

The engine compiles each requirement into the inputs it reads:
- character level;
- each proficiency id;
- each attribute id;
- each perk id;
- each tree's points spent;
- each track id;
- each variable id.

It builds an index from input to the automatic perks that read it.

- **When an input changes,** only the perks indexed under it are re-checked, at most once each per tick. Inputs change on a level-up, a proficiency level-up, an attribute allocation, a perk gained or lost, a track level, or a `variable-changed`.
- **When the checks run:** in Phase 18's `progression` tick slot (8c), after level-ups. A chain (perk A grants an attribute that perk B requires) resolves in the same slot, in perk order, at most 4 passes.
- **What never happens:** no perk is checked every tick, and project size does not change the per-tick cost. A project with 1,024 perks costs nothing while nothing changes.
- **On a new game,** after creation, every automatic perk is checked once.

---

## 7. Effects (24A)

### 7.1 Kinds

```ts
type PerkEffect =
  | { kind: 'stats'; gated: GatedContribution }               // Phase 18's shape: attribute, core-stat, resistance bonuses
  | { kind: 'skill'; skillId: Id<'skill'> }                    // usable while the perk acts (Phase 10)
  | { kind: 'proficiency-bonus'; proficiencyId: Id<'proficiency'>; levels: number }   // + levels while it acts
  | { kind: 'capability'; key: string }                        // read by `has-capability`
  | { kind: 'modifier'; key: ModifierKey; op: 'add' | 'multiply'; value: number }     // §7.3
  | { kind: 'on-gain'; actions: Action[] };                    // run once when this rank is gained
```

**Which rank's effects apply:**
- **The highest rank only.** The persistent effects (all but `on-gain`) are the highest owned rank's. Each rank describes the whole perk at that rank, the way a ranked perk's text restates its full bonus at each rank. The editor offers "copy the previous rank".
- **One-shot actions.** `on-gain` actions run once per rank when that rank is gained, never again on load.
- **Slot-group perks** apply their persistent effects only while slotted (§5.3).

### 7.2 Where effects go

- **Stats:**
  - **The perks bag.** `deriveStats` gains a fourth bag, `perks`, beside `equipment`, `buffs` and `proficiencies`. It holds every acting perk's `stats` effects, merged once per character whenever a perk changes, not per tick.
  - **Gated effects.** Weapon- and armor-gated effects follow Phase 18 §7.1 exactly, including per-weapon `physDamage`.
- **Skills.** Usable skills are `knownSkills ∪ perk skills`. A perk skill is never written into `knownSkills`, so a respec removes it cleanly and a skill learned from a book stays.
- **Proficiency bonuses** add to the level used for stat bonuses, conditions and requirements. They do not change trained levels or EXP, and they never fire milestones.
- **Capabilities** are a set per character, rebuilt with the bag.

### 7.3 Modifiers: engine numbers other than stats

Phase 6's derived stats cover combat. Many other numbers want perks: shop prices, bribe odds, escape time, how fast a proficiency learns. Rather than turning each into a stat, LoreEngine keeps **one modifier registry**:

```ts
type ModifierKey = string;                  // registered by the phase that owns the number
interface ModifierRegistration { key: ModifierKey; owner: string; base: 'additive' | 'multiplicative'; description: string }
```

- **One reader.** The owner reads its number through `modifiers.apply(entity, key, baseValue)`: `(baseValue + Σ add) × Π multiply`, over the entity's acting perks. Characters with no perks return `baseValue` with no work.
- **Registered keys.** A key exists only if its owner reads it, so it is in the reader manifest; validation rejects unknown keys.
- **Keys registered with this phase**, each an amendment to its owner (§20):

| Key | Owner | Reads |
| --- | --- | --- |
| `shop.buy-price`, `shop.sell-price` | Phases 8, 14, 19 | What the player pays and is paid, after standing's price factor. The runtime keeps a modified buy price at or above the modified sell price of the same item, so no perk combination breaks Phase 8's no-arbitrage rule. |
| `standing.bribe-price`, `standing.yield-chance` | Phase 19 §9 | Bribe price and yield chance |
| `crime.bribe-rate`, `crime.escape-time`, `crime.sentence` | Phase 23 | The seam named in its §3 |
| `proficiency.exp-rate` (optionally per proficiency id) | Phase 18 | EXP from practice |
| `character.exp-rate` | Phase 9 | Character EXP awarded |
| `travel.cost` | Phase 17 | Fast-travel price |
| `perk.cost` (optionally per tree) | This phase | Point cost of `choose` ranks; never below 1 |

Later phases add their own keys the same way (§3).

---

## 8. Trees and layouts (24A; tiers in 24B)

### 8.1 Data

```ts
interface PerkTreeDef {                      // Project.perkTrees — NEW, at most 64
  id: Id<'perkTree'>;
  name: string;
  icon?: AssetRef;
  group?: string;                            // a tab on the Perks screen: 'Combat', 'Might'
  about?: { proficiencyId: Id<'proficiency'> } | { attributeId: Id<'attribute'> } | { trackId: Id<'track'> };
  layout: 'graph' | 'chart' | 'tiers' | 'list';
  nodes: { perkId: Id<'perk'>; x: number; y: number }[];   // graph and chart positions
  tiers?: { name: string; spentAtLeast: number }[];        // tiers layout (§8.3)
}
```

**What `about` gives:**
- **The header.** The screen shows the proficiency's level, the attribute's value, or the track's level above the tree.
- **A shortcut.** The editor's requirement picker defaults to it.

**Layouts:**

| Layout | Draws | Models |
| --- | --- | --- |
| `graph` | Nodes at `(x, y)`; edges drawn from each `has-perk` requirement to a perk in the same tree | Skyrim's constellations, Amalur's trees |
| `chart` | Nodes in columns and rows; no edges | Fallout 4's chart (columns = attributes, rows = the attribute value needed) |
| `tiers` | Bands, one per tier, each locked until its points are spent | Starfield's categories |
| `list` | A filterable, sortable list: available, owned, locked; by tag | Oblivion's masteries, plain level perks, NWN's feats |

### 8.2 Points spent in a tree

`perk-points-spent` counts the points paid for `choose` ranks of perks drawn in that tree, read from the receipts (§10.3). Starting perks bought at creation count; automatic perks cost nothing and count nothing. Amalur's destiny requirements (points spent in Might) and Starfield's tiers both read it.

### 8.3 Tiers (Starfield)

`tiers` is sugar:
- **What it generates.** The tier at index *i* adds `perk-points-spent { treeId: this tree, ≥ spentAtLeast }` to the first rank of every perk placed in that band.
- **What the screen does.** It draws the bands and the progress toward the next one.
- **Starfield's numbers:** 0, 4, 8 and 12.

---

## 9. Tracks: classes and multiclassing (24C)

Tracks are optional. A game with no tracks never sees them.

### 9.1 Data

```ts
interface TrackDef {                         // Project.tracks — NEW, at most 64
  id: Id<'track'>;
  name: string;                              // 'Fighter', 'Weapon Master'
  description?: string;
  icon?: AssetRef;
  maxLevel: number;                          // NWN: 20 for base classes (more with epic levels), 10 for prestige
  prestige?: boolean;                        // a prestige track: never counts toward the multiclass penalty (§9.3)
  entry: Condition[];                        // prestige requirements; stable conditions only (§5.4)
  perLevel?: StatContribution;               // added per track level: hit points, attack bonus…
  levels?: { level: number; actions?: Action[] }[];   // one-shot actions at a track level; class features are auto perks
}

interface TrackRules {                       // ProjectSettings.tracks — NEW
  mode: 'off' | 'single' | 'multi';          // default 'off'
  maxTracks: number;                         // classes one character may hold; the NWN preset uses 3
  atCreation: 'choose' | 'preset';           // pick the first track at creation, or take the preset's
  multiclassPenalty?: {                      // absent: off, the default (D226). §9.3
    perTrack: number;                        // share of character EXP lost per track out of step; NWN: 0.2
    within: number;                          // a track is in step within this many levels of the top one; NWN: 1
    favored: 'highest' | 'preset' | 'none';  // which track never counts
  };
}
```

### 9.2 How tracks level

- **Each character level-up** gives one **track level to assign.** In `single` mode it goes to the only track automatically. In `multi` mode the player picks a track whose `entry` holds and that is below its `maxLevel`; a new track counts toward `maxTracks`.
- **Unassigned levels wait,** like unspent attribute points. The Character screen shows a badge until they are assigned. Assigning is a command, `assign-track-level { who; trackId }`.
- **On assigning:**
  1. The track's level rises by 1.
  2. Its `perLevel` stats are added to the perks bag (§7.2), once per track level.
  3. Its `levels[]` actions run.
  4. `track-level` sources pay points (§6.1).
  5. Automatic perks indexed under that track are re-checked (§6.3).
  6. `track-leveled` is raised.

**Class features are automatic perks** with `track-level` requirements, drawn in a tree whose `about` is the track. NWN's Sneak Attack, Evasion and Rage all become this.

### 9.3 Multiclass penalty: a toggle, off by default

E's call (D226): build Neverwinter Nights' rule as a project setting, off unless the author turns it on. It is cheap: one number per character, recomputed only when a track level changes.

**The rule, as NWN has it** (NWN Wiki, *Multiclass penalty*): a character loses 20% of experience for each class that is not within one level of their highest-level class. The favored class and prestige classes do not count.

**In LoreEngine:**
1. **Counted tracks** are the character's tracks, minus `prestige` tracks and minus the favored track.
2. **The favored track** comes from `favored`:
   - `highest`: the highest-level track that is not prestige, as for NWN's humans and half-elves. A tie goes to the track gained first.
   - `preset`: the track named by the character's `perks.favoredTrack` (§10.4). NWN ties it to race; LoreEngine has no races, so presets carry it.
   - `none`: every non-prestige track counts.
3. **Out of step:** a counted track whose level is more than `within` below the highest counted track.
4. **The multiplier** is `max(0, 1 − perTrack × tracks out of step)`. It multiplies character EXP awarded to that character (Phase 9), after the `character.exp-rate` modifier (§7.3). Proficiency EXP is untouched.
5. **Recomputed** when a track level is assigned, when a respec or an action changes tracks, and on load. It is cached on the character, never worked out per award.

**Who it reaches.** Only a character that earns its own character EXP. Companions' levels follow the protagonist's (Phase 22), so in practice it reads the protagonist's tracks.

**The player sees it.**
- **The Character screen** shows the penalty and which tracks are out of step.
- **The track-level prompt** (§9.2) shows what each choice would do to it: "Rogue 3: penalty becomes −20%".

## 10. Where perks live and who has them (24A)

### 10.1 Creation and presets

- **Preset perks.** A creation preset's archetype can own perks through the `perks` component (§10.4). That is Starfield's background granting three skills, or a class preset's starting features.
- **A Perks step at creation.** Phase 11's creation flow gains an optional step, after proficiencies: it shows when a pool has a `creation` source, and spends those points with the normal rules.
  ```
  gender → preset → name → [attributes] → [proficiencies] → [perks] → begin
  ```
- **The first track.** With tracks on and `atCreation: 'choose'`, the step opens with the track choice.

### 10.2 The Perks screen (Phase 11)

- **Where it is.** A Perks tab on the Character screen, per character (Phase 22's tabs). Tree groups are sub-tabs.
- **The header** shows the unspent points per pool, unassigned track levels, and the slots.
- **A selected perk** shows each rank's text, requirements with ✓ or ✗ and `explain()`'s reason, the challenge's progress, its cost and the pools that can pay.
- **A Reset button** appears only with `freeRespec` on (§10.5).
- **Opening it** pauses the game, as other Phase 11 menus do.

### 10.3 Save: per character

```ts
// On each character's persistent entity (protagonist and companions), beside `progression` and `proficiencyState`:
perkState: {
  owned: Record<Id<'perk'>, { rank: number; paid: { poolId: Id<'perkPool'>; points: number }[] }>;
  pools: Record<Id<'perkPool'>, number>;               // unspent
  slots: Record<Id<'perkSlotGroup'>, Id<'perk'>[]>;
  challenges: Record<Id<'perk'>, number>;              // progress toward the next rank's challenge
  tracks?: Record<Id<'track'>, number>;
  unassignedTrackLevels?: number;
}
```

**Rules on load:**
- **A perk id the project no longer has** is dropped, its receipts refunded to their pools, with a diagnostic (F §5.10's content-changed rule).
- **A rank above the perk's new rank count** is clamped, and the difference refunded.
- **A save without the block** loads with the archetype's starting perks and a fresh check of automatic perks. There is no version bump.

### 10.4 Companions and NPCs

- **Companions** (Phase 22) are full characters with their own `perkState`.
  - **Points.** They gain `character-level` points when their level follows the protagonist's, and `proficiency-level` points from their own training.
  - **Spending.** The player spends them in the companion's Perks tab.
  - **Auto-build.** When `companionPerks` is `auto` (§10.5), the authored `autoBuild` list (below) spends their points and `autoTracks` assigns their track levels. Without a list, points and track levels wait for the player.
- **NPCs** have fixed perks, like Phase 18's fixed proficiency levels:

  ```ts
  interface ComponentData {
    perks?: {                                // NEW. Starting perks for the player and companions; fixed perks for NPCs
      owned: Record<Id<'perk'>, number>;     // rank
      tracks?: Record<Id<'track'>, number>;
      autoBuild?: Id<'perk'>[];              // companions: spend points down this list (Q1)
      autoTracks?: Id<'track'>[];            // companions: each track level goes to the first listed track that can take it
      favoredTrack?: Id<'track'>;            // the favored track when the multiclass penalty uses `preset` (§9.3)
    };
  }
  ```

  NPC perks never change, act through the same derivation code, and cost nothing per tick. A guard with Shield Wall is data.

### 10.5 Project settings

```ts
interface PerkSettings {                     // ProjectSettings.perks — NEW
  companionPerks: 'manual' | 'auto';         // who spends companions' points and track levels; default 'manual' (D226, Q1)
  freeRespec: boolean;                       // a Reset button on the Perks screen; default false (D226, Q5)
}
```

- **`freeRespec`** adds a Reset button to each character's Perks tab. After a confirmation, it runs `respec 'all'` for that character.
- **With it off,** respec happens only through actions the author places: a fee at an NPC, a Legendary trigger, an item.
- **The multiclass penalty** lives with the other track rules (§9.1).

---

## 11. Vocabulary

```ts
// Actions
| { type: 'grant-perk'; who: EntityMatch; perkId: Id<'perk'>; rank?: number }       // free, ignores requirements
| { type: 'remove-perk'; who: EntityMatch; perkId: Id<'perk'> }                     // no refund
| { type: 'grant-perk-points'; who: EntityMatch; poolId: Id<'perkPool'>; amount: number }
| { type: 'respec'; who: EntityMatch; scope: { treeId: Id<'perkTree'> } | { poolId: Id<'perkPool'> } | 'all' }
| { type: 'slot-perk'; who: EntityMatch; perkId: Id<'perk'> | null; slotGroupId: Id<'perkSlotGroup'>; index?: number }
| { type: 'set-proficiency-level'; who: EntityMatch; proficiencyId: Id<'proficiency'>; level: number }   // lowers or raises; no milestones, no EXP

// Commands (from the UI)
buy-perk { who; perkId; poolId }  ·  assign-track-level { who; trackId }  ·  slot-perk (as the action)

// Conditions (§5.4)
character-level · attribute · has-perk · perk-points-spent · track-level · has-capability

// Events
| { type: 'perk-gained'; who: EntityMatch; perkId?: Id<'perk'> }       // the event's number is the rank
| { type: 'perk-points-gained'; who: EntityMatch; poolId?: Id<'perkPool'> }
| { type: 'perks-reset'; who: EntityMatch }
| { type: 'track-leveled'; who: EntityMatch; trackId?: Id<'track'> }
```

## 12. The seven models as presets

The editor's presets create the pools, trees, slot groups and tracks, plus a few example perks to copy. Each row below is everything a preset sets.

| Preset | Pools and sources | Trees | Perks | Other |
| --- | --- | --- | --- | --- |
| **Skill mastery** (Oblivion) | None | One `list` tree per proficiency, `about` it | `auto`; ranks at proficiency 25, 50, 75, 100 | — |
| **Ability trees and destinies** (Amalur) | Ability Points: 3 per character level | Might, Finesse, Sorcery: `graph` trees; Destinies: a `list` tree | Abilities `choose`, gated by `perk-points-spent` in their tree; destinies `auto`, gated by spent points across trees, in slot group Destiny | Slot group Destiny, 1 slot, `out-of-combat`; a Fateweaver dialogue template running `respec 'all'` for a fee |
| **Level perks** | Perk Points: 1 every 2 levels | One `list` tree | Some `auto` at character levels; the rest `choose` with level requirements | — |
| **Skill trees** (Skyrim) | Perk Points: 1 per level | One `graph` tree per proficiency, `about` it | `choose`; each rank needs a proficiency level, most need a prior perk | A Legendary trigger template: `respec { treeId }` and `set-proficiency-level 15` |
| **Attribute chart** (Fallout 4) | Perk Points: 1 per level | One `chart`, a column per attribute, rows 1–10 | `choose`; rank 1 needs the attribute ≥ its row, later ranks need character levels | A "+1 attribute" perk per column, 10 ranks, effect `attributeBonuses +1` |
| **Skill categories** (Starfield) | Skill Points: 1 per level | One `tiers` tree per category, tiers at 0, 4, 8, 12 | `choose`, 4 ranks; ranks 2–4 carry a challenge | Presets as backgrounds, each owning three starting perks |
| **Feats and classes** (NWN) | Feats: 1 at creation, then every 3 levels from 3; class bonus pools with `track-level` sources and `buys` filters by tag | Feats: a `list` tree; one `list` tree per class for its features | Feats `choose` with attribute, proficiency, `has-perk` and `track-level` requirements; class features `auto` | Tracks on, `multi`, `maxTracks` 3; prestige classes are tracks with `entry` and `prestige`; the multiclass penalty off, with NWN's numbers filled in for authors who switch it on (§9.3) |

**Mixing is the point.** A game can take Skyrim's skill trees and add Amalur's destinies: one more slot group and a few `auto` perks gated by spent points. No code changes.

## 13. How Neverwinter Nights fits

E asked how an older, more comprehensive system fits. Most of it is data; a few parts are out of scope on purpose.

| NWN feature | In LoreEngine | Fit |
| --- | --- | --- |
| A feat at creation and every 3 character levels | Feats pool: `creation 1`, `character-level 1 every 3 from 3` | Full |
| Class bonus feats (a fighter's from a fighter list) | A pool per class with `track-level` sources and `buys: { tags: ['fighter-bonus'] }`; the player picks which pool pays when both could | Full |
| Prerequisites: ability scores, base attack bonus, skill ranks, other feats, class levels | `attribute`, a derived-stat condition, `proficiency-level`, `has-perk`, `track-level`, composed with `all` and `any` | Full. Base attack bonus is a derived stat; tracks' `perLevel` builds it. |
| Class features (Sneak Attack, Evasion) | `auto` perks with `track-level` requirements | Full |
| Multiclassing | Tracks in `multi` mode, `maxTracks` as the game wants (the preset uses 3) | Full |
| Prestige classes | Tracks with `entry` conditions, `prestige` and `maxLevel` 10 | Full |
| Epic levels and feats | Tracks' `maxLevel` past 20; epic feats need `character-level ≥ 21` | Full, if Phase 9's curve allows the levels |
| Hit points, attack bonus and saves per class level | `TrackDef.perLevel` | Full for stats LoreEngine has. Saving throws exist only if a game authors them as attributes or resistances. |
| Alignment-restricted classes | `entry` with a `variable` condition | Full |
| Skill points bought per level, with rank caps | A pool buying perks whose effect is `proficiency-bonus +1`, with a `character-level` requirement per rank | **Partial.** LoreEngine proficiencies grow by use (TEA), so bought ranks add on top. Perks have at most 20 ranks. |
| Spell slots and preparation per caster level | — | **Not built** (§2). Tracks can grant skills by level, which covers spell lists. |
| The multiclass experience penalty: −20% per class more than one level below the highest, favored and prestige classes exempt | `TrackRules.multiclassPenalty` (§9.3) | **Full, as a toggle** that is off by default (D226). LoreEngine has no races, so a preset names the favored track. |
| Feats used in turn-based rounds (Cleave, attacks of opportunity) | — | **Later,** with turn-based combat (D209). Their action-combat versions are ordinary perk effects. |

---

## 14. Scalability and budgets

**Rules that keep cost tied to change:**
- **Indexed checks.** Automatic perks are re-checked only when an input they read changes (§6.3). No perk is checked per tick.
- **One bag per character.** Effects merge into one per-character bag on change, not per tick, and the stat cache follows Phase 6's existing invalidation.
- **Stable requirements only.** Requirements may only use stable conditions (§5.4), so every dependency is known when the project is loaded.
- **Derived edges.** Edges come from requirements, so a 1,024-perk project has no second graph to keep in step.
- **NPCs carry no state.** Their perks are fixed data.

| Item | Limit or budget |
| --- | --- |
| Perks | ≤ 1,024 per project; ≤ 20 ranks each; ≤ 8 conditions per rank at the top level |
| Trees | ≤ 64; ≤ 128 nodes each |
| Pools | ≤ 16; ≤ 8 sources each |
| Slot groups | ≤ 8; ≤ 4 slots each |
| Tracks | ≤ 64; `maxTracks` ≤ 8 |
| Owned perks | ≤ 512 per character |
| Re-checks | ≤ the perks indexed under the changed inputs, once each per tick; ≤ 4 passes for chains; target ≤ 0.2 ms for a level-up touching 100 perks |
| Bag rebuild | On a perk change only; ≤ 0.1 ms for 200 acting perks |
| `modifiers.apply` | O(perks with that key) per call; precomputed per character and key on change |
| Multiclass penalty | One cached multiplier per character, recomputed on a track change over ≤ 8 tracks; O(1) per EXP award |
| Save | `perkState` per character: owned perks with receipts, ≤ 16 pools, slots, challenges, tracks |

A bench variant has a project with 1,024 perks, a level-up that changes 3 proficiencies and the character level for a party of 4, all within F's 4 ms tick and with no new per-tick allocation.

## 15. Validation and lint

**Errors:**
- A requirement that is not a stable condition (§5.4).
- `has-perk` naming a perk with fewer ranks than asked.
- A `choose` rank with `cost` < 1, or an `auto` rank with `cost` ≠ 0.
- `count` < 1 on a challenge.
- A node naming a perk not drawn in that tree.
- `tiers` not ascending.
- A pool whose `buys` matches nothing.
- `maxTracks` > 8.
- A multiclass penalty with `perTrack` outside (0, 1], or `within` < 0.
- A `modifier` with an unregistered key.
- A track's `entry` or a perk's requirement that depends on itself through `has-perk` or `track-level` chains (a cycle).

**Lint:**
- A `choose` perk no pool can pay for.
- An `auto` perk with no requirements (granted at once; probably meant as a starting perk).
- A slot-group perk outside any slot group's trees.
- A tree with no perks.
- A perk not placed in its tree's nodes (it shows in lists only).
- An exclusive group with one member.
- A multiclass penalty with `favored: 'preset'`, and a creation preset with tracks but no `favoredTrack`.
- `companionPerks: 'auto'` with tracks on, and a companion with no `autoTracks`.

## 16. Emberfall

The fixture gains:
- **Skill trees** for One-Handed and Destruction (Skyrim preset), with a ranked damage perk and a perk that grants Firebolt while owned.
- **A mastery list** for Athletics (Oblivion preset), with automatic ranks at 25 and 50.
- **Destinies:** two slot-group perks gated by points spent in One-Handed's tree.
- **A Starfield-style Security perk** whose rank 2 counts a `variable-changed` on `locks_picked`.
- **Two tracks,** Fighter and a prestige Weapon Master with an `entry` condition, in a separate project file with tracks on.
- **One modifier perk** lowering `shop.buy-price` by 10%.

## 17. Build order

| Chunk | Contents | Seam |
| --- | --- | --- |
| **24A Perk core** | Perks, ranks, `choose` and `auto`; requirements as conditions and the new conditions; the stable-condition rule and the dependency index; pools, sources, paying, receipts; effects, the perks bag, perk skills, proficiency bonuses, capabilities; the modifier registry and its first keys; trees with `graph`, `chart` and `list`; respec and `set-proficiency-level`; per-character state, companions, NPC fixed perks; the Perks screen and its settings (§10.5); the creation step; presets for Oblivion, level perks, Skyrim and Fallout 4; tests | Four of the seven models play |
| **24B Tiers, challenges and slots** | `tiers` layout and its generated requirements; challenges; slot groups and swapping; presets for Starfield and Amalur; tests | Starfield and Amalur play |
| **24C Tracks** | Tracks, entry, `perLevel`, track levels to assign, `track-level` sources; companions' `autoTracks`; the multiclass penalty toggle; the NWN preset; tests | Neverwinter Nights plays |

Each chunk passes F §9.6's gates.

## 18. Testing

### 18.1 ★ Signature tests

1. **★ Seven presets** (A–C). Each preset's project plays its model:
   - **Oblivion:** Athletics reaching 25 grants its Apprentice perk with no point spent, and the stat appears.
   - **Amalur:** 3 points per level; 28 in Might unlock a destiny that slots automatically when the slot is empty; a fee-paying `respec 'all'` refunds every point and the destiny goes.
   - **Level perks:** level 5 grants an automatic perk; a point at level 6 buys one from the list.
   - **Skyrim:** a point per level; a ranked damage perk's rank 3 is refused below One-Handed 40 with `explain()`'s reason and bought above it; its effect is rank 3's, not ranks 1 to 3 added up.
   - **Fallout 4:** Iron Fist rank 1 needs Strength 1; rank 4 needs level 31; a point spent on "+1 Strength" opens the next row. A Strength-boosting helmet does not.
   - **Starfield:** tiers open at 4, 8 and 12 points spent; rank 2 of Security is refused until 5 locks are counted, then costs a point.
   - **NWN:**
     - Feats at creation and at 3, 6 and 9.
     - A fighter bonus feat from the fighter pool, with the general pool offered as the alternative.
     - A prestige track that opens once its entry holds.
     - `maxTracks` enforced.
     - With the multiclass penalty on (0.2, within 1, `highest`), Fighter 6 / Rogue 2 / Wizard 5 loses 20% of character EXP: Fighter is favored, and Rogue is out of step with Wizard. A prestige track at any level changes nothing. With the penalty off, nothing is lost.
2. **★ Mixing** (A, B). One project with Skyrim's skill trees and Amalur's destinies gated by points spent in those trees plays both, with no conflict.
3. **★ Scale** (A). The 1,024-perk bench: a level-up re-checks only indexed perks, and the tick stays within budget.
4. **★ Per character** (A).
   - The protagonist and a companion each gain points at level-up and own different perks.
   - The companion's perk skill is usable while controlled (Phase 22).
   - Save and load keep both.
   - A guard archetype with a fixed perk gets its stats with no state.

### 18.2 Behavior tests

- Requirements gate gaining only: draining an attribute keeps an owned perk; respec re-checks and removes dependents in a chain.
- A respec refunds to the pool on each receipt.
- A perk skill disappears on respec; a book-learned skill stays.
- Proficiency bonuses change stats and requirements but not trained levels, EXP or milestones.
- `modifiers.apply` with no perks returns the base value; `shop.buy-price` stays above the no-arbitrage floor.
- `auto` chains resolve in one tick, at most 4 passes.
- Loading a save with a removed perk refunds its points.
- Challenges count only after the previous rank, and stop at the top rank.
- Slots: swapping obeys `swap`; owned slot-group perks give nothing until slotted.
- Unassigned track levels wait; assigning pays `track-level` sources.
- The multiclass penalty: `preset` excludes the named track; it is recomputed on a track change, not per award; proficiency EXP is untouched.
- Companions on `auto` assign track levels down `autoTracks`, skipping tracks that are full or whose entry fails.
- `freeRespec` off hides the Reset button; on, the button refunds every point.
- Validation and lint: one test per rule in §15.

### 18.3 Determinism, isolation, budgets

- Replays with purchases, respecs, swaps and track assignments reproduce identical state.
- `perks.ts`, `pools.ts`, `tracks.ts` and `modifiers.ts` live in `runtime`.
- The bench variant and zero-allocation gate (§14).

## 19. Decisions locked

- **Everything is a perk.** One `PerkDef` with ranks. Three ways in: `choose` with points, `auto` by requirements, and slotting for perks in a slot group.
- **Requirements are Phase 12 conditions,** stable ones only, with six new conditions. They gate gaining, not keeping; respec re-checks.
- **Points come from pools** with sources (creation, character levels, proficiency levels, track levels, actions) and filters on what they buy. Receipts record which pool paid.
- **Effects:**
  - **Stats** go into a fourth contribution bag.
  - **Skills** are usable while the perk acts, never written into `knownSkills`.
  - **Proficiency bonuses** add without training.
  - **Capabilities** gate content.
  - **Other numbers** change through **one modifier registry** their owners register.
  - **Only the highest rank's effects apply.**
- **Trees are layouts** (graph, chart, tiers, list); edges come from requirements; tiers are generated requirements.
- **Tracks are optional classes:** `single` or `multi`, entry conditions for prestige, `perLevel` stats, class features as automatic perks.
- **Per character:** the protagonist and companions own their perks; NPCs have fixed perks.
- **Cost follows change:** a dependency index re-checks only what an input change touches.
- **E's answers (D226):**
  - Companions' points are the player's to spend unless `companionPerks` is `auto`.
  - Requirements gate gaining only.
  - Milestones stay beside automatic perks.
  - Respec is an action, with an optional free Reset button.
  - **The multiclass penalty is a toggle, off by default,** with NWN's rule: favored and prestige tracks exempt, a cached multiplier on character EXP.

## 20. Amendments this requires elsewhere

**Applied in this change** (design documents):

| Document | Change |
| --- | --- |
| `ROADMAP.md` | Phase 24 designed (v1, then v2 with every question answered), three chunks; D224's renumbering |
| `ROADMAP_GAP.md` | This phase's questions, added and then closed (D226); G7 and G9 closed as placed (D224) |
| Phases 20, 21, 22, 23; F | Forward references renumbered (D224) |
| `DECISIONS_LOG.md`, `PROGRESS.md`, `README.md` | D224, D225, D226; status row; folder index |

**Outstanding**, to apply when the code lands:

| Document | Amendment | When |
| --- | --- | --- |
| F §4.5 | The schema of §5–§10 | 24A–C |
| Phase 6 §6 | `deriveStats` gains the `perks` bag; `attribute` with `permanent` counts base, allocated, proficiency and perk contributions | 24A |
| Phase 9 | `level-up` pays `character-level` sources; `character.exp-rate` modifier; the multiclass penalty multiplies character EXP after it | 24A, 24C |
| Phase 10 §2, R | Passive abilities and talent trees are owned here; usable skills are `knownSkills ∪ perk skills` | 24A |
| Phase 11 | The Perks tab and its Reset button, the creation step, unassigned track levels and the multiclass penalty on the Character screen | 24A, 24C |
| Phase 12 | The vocabulary of §11 | 24A |
| Phases 8, 14, 19 | `shop.*` and `standing.*` modifiers | 24A |
| Phase 17 | `travel.cost` modifier | 24A |
| Phase 18 §7.1, §7.2 | Proficiency bonuses from perks count toward the level used for stats and conditions; `set-proficiency-level`; milestones stay one-shot (Q4) | 24A |
| Phase 22 | Companions' perk points, tabs, `autoBuild` and `autoTracks` (Q1) | 24A, 24C |
| Phase 23 §3 | Its perk seam becomes the `crime.*` modifiers, not stats | 24A |

## 21. Questions answered

E answered all five on 7 Dec 2026 (D226): "go with your lean", with one note on Q3. Nothing is open.

| # | Question | Answer |
| --- | --- | --- |
| Q1 | Who spends companions' perk points? | **The player,** in the companion's Perks tab. `companionPerks: 'auto'` hands it to the authored `autoBuild` and `autoTracks` lists (§10.4, §10.5). |
| Q2 | Do requirements gate gaining only, or must they keep holding? | **Gaining only;** respec re-checks (§5.4). |
| Q3 | Neverwinter Nights' multiclass experience penalty? | **A toggle, off by default.** E: "If it's cheap, make it a toggle with default No." It is cheap: one cached multiplier per character (§9.3). |
| Q4 | Keep Phase 18's milestones beside automatic perks? | **Yes.** The editor suggests an automatic perk when a milestone only adds stats. |
| Q5 | A free respec button? | **Not by default;** `freeRespec` adds it (§10.5). |
