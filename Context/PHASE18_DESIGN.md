# Phase 18 — Proficiencies: Skills That Grow by Use (TEA) · Technical Design (v2)

*Numbered by D231 (G1), in build order. In Roadmap v0 numbering, and in decision-log entries before D231, this was Phase 17.*

**Status:** v2 — design (no code yet). Every open question answered (D211). Written on 6 Dec 2026 against *LoreEngine Foundation — Phases 1–5* (cited as **F**) and the designs of Phases 6–17. Phase numbers follow the build order (D231); `ROADMAP_v0.md` calls this phase "TEA (Tie EXP to Action)" and numbers it 17.

**Depends on:**
- **F:** §5.4 tick order, §5.5 events, §5.6 the one evaluator and executor, §5.10 the save boundary, dodge and i-frames (§7.9), attack contact.
- **Phase 6:** contributions and `deriveStats` (§6), sprint and block (R.4).
- **Phase 7:** `EquipmentDef.tags`, `kind`, `bonuses.physDef`; the loadout; `deal-damage` and `resolveDamage` (R.3).
- **Phase 9:** the `progression` component, the character EXP curve, `level-up`, EXP once per entity (R.4, R.5, D209).
- **Phase 10:** skills, their `school`, and their effects.
- **Phase 11:** the persistent player entity in the save; the Character screen; character creation's allocation step.
- **Phase 13:** `in-combat`, used by the real-use rule (§5.2).

All of them are built before this phase: Phases 6–17, in build order (D209, D231).

**Blocks:** Phase 24 (Perk Trees, §2), which spends proficiency levels.

**Stage:** Stage 1 · **Effort:** High · **Chunks:** two. 18A Runtime; 18B Authoring and presentation.

### Revision history

| | Change | Why |
| --- | --- | --- |
| v1 | First design. Authored proficiencies trained by six measured acts plus a script action. Real use only; armor trains split by share. Levels give stat bonuses and fire unlock actions. Kills and proficiency growth both feed the character level. Perk trees are a separate phase. | E's answers, 6 Dec 2026 (§0.1). |
| v2 | Q1–Q4 answered. Players can spend points on starting proficiencies at character creation (§7.3). A weapon proficiency's damage bonus lands only on that weapon's hits (§7.1). Milestones at or below starting levels now run once when a new game begins, so bought levels unlock what they should (§7.2). No decay; no engine limits on trainers and books. | E's answers, 6 Dec 2026 (§0.1). |

---

## 0. Decisions and findings this design is built on

### 0.1 E's decisions (6 Dec 2026)

| Question | E's decision | What it means here |
| --- | --- | --- |
| How skill growth relates to the character level | **Both feed the level.** | Kill EXP (Phase 9) and proficiency level-ups both add character EXP. Each game sets the mix with two numbers (§6.3). Setting either to 0 gives Skyrim's model or separate tracks. |
| What a higher level does | **Stat bonuses, unlocks and perk trees. Perk trees go to a separate phase.** | Each level adds authored stat bonuses, and reaching a level can fire actions (§7). Perk trees are a later phase; nothing here reserves fields for them. |
| Armor training with mixed armor | **Split by share.** | Each armor type trains in proportion to its share of the worn armor (§5.4). |
| Grinding | **Real use only.** | Only real practice trains: hits that land on hostiles, hits actually blocked or evaded, spells that do something real. No rate cap (§5.2). |

Follow-up answers, 6 Dec 2026 (v1's open questions):

| Question | E's decision | What it means here |
| --- | --- | --- |
| Q1 Choose starting proficiencies at character creation | **Yes, if cheap.** | Cheap: Phase 11's creation already has a point-allocation step for attributes, and proficiencies reuse it (§7.3). |
| Q2 Decay from disuse | **No.** | Not built. |
| Q3 Engine limits on trainers and books | **No; author them with variables.** | Not built. |
| Q4 Per-weapon bonuses when dual-wielding | **Yes, if cheap.** | Cheap for damage: a weapon-gated `physDamage` bonus is added to that weapon's own hit, the way Phase 7 already adds each weapon's `baseDamage`. Other weapon-gated bonuses stay entity-wide while the weapon is wielded (§7.1). |

### 0.2 Is this the right phase?

Yes. Roadmap v0's Phase 17 is TEA, after Phase 10 (spell schools) and Phase 11 (a Character screen). Roadmap v0 listed three things this phase "must build". None of them needs building any more:

| Roadmap v0 said this phase must build | Now |
| --- | --- |
| A dodge mechanic | **Exists.** F Phase 4 ships dodge with i-frames. |
| Weapon-type and armor-type taxonomies | **Not needed as engine code.** Phase 7's `EquipmentDef.tags` are authored; a game tags its swords `sword` and its plate `heavy`. An engine taxonomy would be one game's list hard-coded. |
| The jump input | **Decided away.** F Q7: no jump input, only scripted jumps. Speed trains from sprinting alone. |

### 0.3 Findings from source

| # | Verified | Where | Consequence |
| --- | --- | --- | --- |
| 1 | Phase 10 already uses "skill" for active abilities: `ActiveSkillDef`, the `skills` component, the Skill Database, `skill-cast`, `learn-skill`. | `PHASE10_DESIGN.md` §5.1, R.5 | A second meaning of "skill" would be one name for two things. This phase's identifiers say **proficiency**; a game's players can still see "Skills" (§3.2). |
| 2 | Phase 9 named E's six TEA triggers and reserved `ProgressionRules.mode: 'general' \| 'tea'` "so this needs no migration". | `PHASE9_DESIGN.md` §7.1, §7.2 | The mode toggle is replaced by two numbers (§6.3). Phase 9 must not ship `mode`, since nothing would read it before this phase (§18). |
| 3 | Gear and buffs reach stats only as contributions, merged in two passes by `deriveStats(base, { equipment, buffs })`. The stat cache is invalidated by attribute, loadout and equipment-database changes. | `PHASE6_DESIGN.md` §6, R.7; `PHASE7_DESIGN.md` 392 | Proficiency bonuses are a third contribution bag. A level-up invalidates the cache like a loadout change does (§7.1). |
| 4 | `resolveDamage` is pure and returns `final`, `immune`, `blocked`, `type`. Phase 7's `deal-damage` applies it and raises `entity-damaged`. Phase 10 calls `resolveDamage` "from a completely different code path". | `PHASE7_DESIGN.md` R.3, §5 | Two paths apply hits. Training must see both, so both must apply through one step (§5.3, amendment in §18). |
| 5 | A weapon hit is built inside `deal-damage { hits: 'weapon' }` from the attacker's loadout, one instance per wielded weapon. The executor context carries only `subject` and `other`. | `PHASE7_DESIGN.md` R.3, R.5; `runtime/src/match.ts` 10–15 | The weapon behind each instance is known where the hit is built, so no new context field is needed. |
| 6 | Attack contact skips a victim carrying the invulnerable flag. Dodge i-frames are an engine-owned effect (`FX_IFRAMES`); a scripted jump uses a different engine effect. | `runtime/src/combat.ts` 203–205, 356–357; F §7.9c | The one place an evasion can be seen. Only dodge i-frames count, so a scripted jump does not train evasion (§5.3). |
| 7 | Phase 10's `school` is a creator-defined string, marked "RESERVED" for TEA, with no reader before this phase. | `PHASE10_DESIGN.md` §5.1 | An authored field with no reader fails the reader manifest (`schema/src/readers.ts`). Phase 10 must give it a reader (§18). |
| 8 | Phase 10 effects: `damage`, `restore`, `restore-percent`, `apply-status`, `cure-status`, `buff`, `learn-skill`, `pacify`, `script`. | `PHASE10_DESIGN.md` §5.2 | The real-use rule for a cast is defined per effect (§5.2). |
| 9 | Level, EXP and unspent points are the `progression` component on the player's persistent entity. EXP is awarded once per entity (D209). | `PHASE9_DESIGN.md` R.4, R.5; `PHASE11_DESIGN.md` 52 | Proficiency state rides in the same persistent entity. Character EXP from proficiencies goes through Phase 9's one award function. |
| 10 | Conditions compare with F's `Comparator`. | F §4.5 | `proficiency-level` uses it. |
| 11 | Phase 13's `in-combat` exists before this phase. | `PHASE13_DESIGN.md` §5, D209 | Support magic trains only in combat (§5.2). |

---

## 1. Goal

At the end of this phase a game can define its own skills, called proficiencies in the engine. One-Handed, Heavy Armor, Evasion, Athletics, Destruction and Fire Resistance are examples. Each grows only from real use of what it names: landing sword hits on hostiles, taking hits in heavy armor, evading attacks, sprinting, casting fire that hurts something, surviving fire spells. Each level gives authored stat bonuses and can unlock things: a spell, an item, a dialogue line. Proficiency growth and kills both raise the character level, in proportions each game sets.

## 2. Non-goals

| Deferred | Owner |
| --- | --- |
| **Perk trees** (Skyrim-style perks bought with points at proficiency thresholds) | **Phase 24 (Perk Trees), a separate phase before Phase 26** (E, 6 Dec), unplaced until the LoreEngine `ROADMAP.md` places it. No perk points or perk fields are reserved here; milestones (§7.2) are the seam it will build on. |
| An engine skill list (Skyrim's eighteen) | Never. Proficiencies are content. Emberfall's set is a test fixture (§14). |
| Weapon and armor taxonomies in the engine | Never. `EquipmentDef.tags` carry them (§0.2). |
| Jump training | Never; there is no jump input (F Q7). |
| A rate cap or diminishing returns on training | Not built (E: real use only). |
| Proficiency decay through disuse | Not built (D211). |
| Limits on trainers and skill books (such as five paid trainings per level) | Not built (D211). Authored with variables and conditions. |
| Per-weapon bonuses other than damage (attack speed or stamina for one weapon's swings) | Not built. Only `physDamage` is added per hit; the rest stays entity-wide (§7.1). |
| Majors and minors (Morrowind's faster-training chosen proficiencies) | Not built. Creation buys starting levels only (§7.3). |
| NPCs gaining proficiency | Never. Only the player earns EXP. NPCs may have **fixed** authored levels, which give them the same bonuses (§4.1). |

## 3. The central design decision

### 3.1 The engine measures acts; games author skills

The engine measures a small, fixed set of **practice** acts, each at the one place it is decided: a hit applied, an attack evaded, a stride sprinted, a spell that did something. Everything a game calls a skill is authored data that subscribes to those acts through **training rules**.

| Practice | Measured at | Who decides it already |
| --- | --- | --- |
| `weapon-hit` | Phase 7's hit application | Phase 7 |
| `armor-hit`, `block`, `skill-taken` | Phase 7's hit application, defender side | Phase 7 |
| `evade` | F's attack contact, invulnerable branch | F |
| `sprint` | F's movement step, with Phase 6's sprint state | F, Phase 6 |
| `skill-use` | Phase 10's effect application | Phase 10 |
| Anything else | The `train-proficiency` action, from triggers | The author |

The alternatives lose:
- **Triggers alone** (when `attack-hit`, given a weapon condition, then give EXP). A trigger cannot see which weapon struck, the armor share, whether a hit was blocked, evaded or immune, or which cast a hit belongs to. Every game would rebuild the same plumbing, and a trigger evaluated on every hit costs more than a precompiled rule table.
- **A fixed skill list.** It hard-codes one game's design into the engine, which F Q15 ruled out for attributes.

### 3.2 One word, one meaning: "proficiency"

Phase 10 owns "skill": a learned, castable ability. This phase's growable competence is a **proficiency** in every identifier, document and editor label.
- Players see whatever the game calls them. `ProgressionRules.proficiencyLabel` defaults to **"Skills"**.
- That does not clash in play, because Phase 11 shows Phase 10's skills on the **Spells** screen (Phase 11 R.8).
- In the editor, the two databases are **Skills** (Phase 10) and **Proficiencies** (this phase).

---

## 4. Data model

All additions are minor, additive schema revisions (L3), behind the E-gated hot file (L4).

### 4.1 Authored

```ts
interface ProficiencyDef {                 // Project.proficiencies — at most 64
  id: Id<'proficiency'>;
  key: string;                             // 'one-handed'
  name: string;                            // 'One-Handed'
  description?: string;
  icon?: AssetRef;
  group?: string;                          // 'Combat', 'Magic'… groups the Character screen
  max: number;                             // level cap, 1..1000; default 100
  training: TrainingRule[];                // at most 8; may be empty (trained only by action)
  perLevel?: GatedContribution;            // stat bonuses, multiplied by the level (§7.1)
  milestones?: { level: number; actions: Action[] }[];   // at most 32 (§7.2)
}

/** What this proficiency learns from. One variant per measured act (§5). */
type TrainingRule =
  | { practice: 'weapon-hit';  exp: number; weaponTag: string }   // 'unarmed' when no weapon
  | { practice: 'armor-hit';   exp: number; armorTag: string }    // 'unarmored' when no armor; split by share
  | { practice: 'block';       exp: number }
  | { practice: 'evade';       exp: number }
  | { practice: 'sprint';      exp: number; perHexes: number }    // exp per perHexes sprinted
  | { practice: 'skill-use';   exp: number; school: string }      // once per cast
  | { practice: 'skill-taken'; exp: number; school?: string; damageType?: DamageType };

/** Phase 6's StatContribution, optionally gated by what is equipped. */
interface GatedContribution {
  contribution: StatContribution;          // Phase 6 §6: attributeBonuses, bonuses, resistBonuses
  whenWeaponTag?: string;                  // only while a wielded weapon carries it ('unarmed' allowed);
                                           // its bonuses.physDamage goes to that weapon's hits only (§7.1)
  whenArmorTag?: string;                   // scaled by that tag's share of worn armor (§5.4)
}

interface ComponentData {
  // ...F §4.5 and later phases
  proficiencies?: {                        // NEW. Starting levels for the player; fixed levels for NPCs
    levels: Record<Id<'proficiency'>, number>;   // a missing id means level 0
  };
}

interface ProgressionRules {               // Phase 9 §7.1; `mode` is removed (§18)
  // ...expCurveBase, expCurveGrowth, attributePointsPerLevel
  levelExp: {                              // NEW. What feeds the character level (§6.3)
    fromKills: number;                     // × Phase 9's expReward; default 1, 0 turns kill EXP off
    fromProficiency: number;               // × the level reached, per proficiency level-up; default 1
  };
  proficiencyCurve: { base: number; growth: number };   // NEW. EXP from level L to L+1 (§6.1)
  proficiencyLabel: string;                // NEW. What players call them; default 'Skills'
}

interface CharacterCreationRules {         // Phase 11 §8
  // ...allowNameEntry, defaultNames, allowAttributeAllocation, startingPoints
  allowProficiencyAllocation: boolean;     // NEW. Default false (§7.3)
  proficiencyPoints: number;               // NEW. Levels to spend; default 0
  proficiencyPointCap: number;             // NEW. Most levels bought in one proficiency; default 10
}
```

`Id<'proficiency'>` is a new id brand. Placement overrides can set `proficiencies` per placement, as for every component.

### 4.2 Played (save)

```ts
// The player's persistent entity (Phase 11), beside Phase 9's `progression`:
proficiencyState: {
  levels: Record<Id<'proficiency'>, number>;
  exp: Record<Id<'proficiency'>, number>;            // progress toward the next level
  sprintCarry: number;                                // hexes sprinted, not yet awarded
}
```

**Rules on load:**
- An id the project no longer has is dropped, with a diagnostic (F §5.10's content-changed rule).
- A proficiency added since the save starts at the player's archetype level, or 0.
- A saved level above a lowered `max` is clamped.
- A save without the block loads with the archetype's starting levels. No version bump.

### 4.3 Runtime state and owners

| State | Owner (only writer) | Readers |
| --- | --- | --- |
| The player's levels, EXP and sprint carry | `Proficiencies` system (18A), session scope | Conditions, stat derivation, the Character screen, the save |
| NPC levels | Authored data, never written at run time | Stat derivation |
| The compiled rule table and tag masks | `Proficiencies`, built at session start from project data | Practice notes |
| Character EXP and level | Phase 9's `progression`, unchanged. This phase calls its one award function. | Phase 9 |

---

## 5. Practice: what trains

### 5.1 Who trains

Only the player. Every practice note checks first that the acting entity is the player and returns at once otherwise. NPCs never train.

### 5.2 Real use, defined once

E's rule: only real practice counts. Concretely:
- **The other side must be hostile.** The counterpart must be an entity the player's faction regards as hostile (F §7.7), alive, and not incapacitated. Neutrals and allies teach nothing, so a game's practice dummy should be neutral.
- **The act must do something.**
  - An immune hit trains nothing on either side.
  - A blocked hit trains Block.
  - Armor trains only on damage that got through (`final > 0`).
- **Support magic trains only in combat.** A `restore`, `buff`, `cure-status` or `apply-status` on yourself or an ally trains only while Phase 13's `in-combat` holds, and only if it changed something: health actually restored, a status actually applied or removed. That is what stops "cast a heal at full health in town for an hour".
- **Hostile-targeted magic** (`damage`, `pacify`, `apply-status` on a hostile) trains anywhere, as long as it lands.

There is no rate cap and no diminishing return.

### 5.3 The six measured acts

| Practice | Counts when | EXP | Where it is noted |
| --- | --- | --- | --- |
| `weapon-hit` | A weapon instance of the player's lands on a hostile and is not immune. Off-hand instances count separately (Phase 7 R.5). | `exp` to each proficiency whose `weaponTag` the weapon carries. A hit with no weapon carries the reserved tag `unarmed`. | Phase 7's hit application |
| `armor-hit` | A hostile's hit lands on the player with `final > 0`. | `exp`, split by armor share (§5.4) | The same, defender side |
| `block` | A hostile's hit lands on the player with `blocked: true`. | `exp` | The same |
| `evade` | A hostile's active hitbox reaches the player while dodge i-frames (`FX_IFRAMES`) are active: the hit F's contact skips because of the invulnerable flag. At most once per attack activation. Other invulnerability, such as a scripted jump's, does not count. | `exp` | F's attack contact (`combat.ts`, the invulnerable branch) |
| `sprint` | The player moves while sprinting. Distance is real displacement, so pushing against a wall earns nothing. | `exp` for each whole `perHexes` hexes; the remainder carries over | F's movement step |
| `skill-use` | A cast of a Phase 10 skill with that `school` passes §5.2 on at least one target. Once per cast, however many targets it hits. | `exp` | Phase 10's effect application |
| `skill-taken` | A hostile's skill damages the player (`final > 0`, not immune), matching the rule's `school` and/or `damageType`. A rule with neither matches any skill. | `exp` | Phase 7's hit application, with the skill as source |

**Why the two hit paths matter:** Phase 7's `deal-damage` and Phase 10's damage effect both apply resolved hits (§0.3 #4). This phase requires them to apply through **one** step that knows the hit's source: a weapon instance, a skill, or something else such as poison or lava. That is F law L6 (one pipeline per concern). The practice note sits in that step (§18).

**Damage over time** from a status effect has no weapon or skill as its source, so it trains nothing. A poison does not train Resist Poison tick by tick. A `skill-taken` rule trains on the hit that applied it, if that hit dealt damage.

**Bookkeeping:**
- **Evade once per activation:** a 16-entry ring of recently evaded activations (attacker, activation start tick).
- **`skill-use` once per cast:** a 32-entry ring of trained cast ids.

Both are fixed-size and allocate nothing.

### 5.4 Armor: split by share

When `armor-hit` counts, the rule's `exp` is shared out across the armor the player wears:

```
worn armor = equipped items with kind 'armor' (Phase 7's head, torso, hands, feet)
weight(piece) = max(0, piece.bonuses.physDef ?? 0)
                — if every worn piece weighs 0, each weighs 1
share(tag) = Σ weight(pieces carrying tag) / Σ weight(all worn armor pieces)
a rule with armorTag T gains exp × share(T)
no armor worn → the reserved tag 'unarmored' has share 1
```

A heavy chest and light boots therefore train Heavy Armor more than Light Armor, in proportion to what each piece contributes. Mixing is neither punished nor a shortcut. Shields (`kind: 'shield'`) are not armor here; they train Block. The same `share(tag)` scales armor-gated bonuses (§7.1), so the rule that trains a type is the rule that rewards it.

### 5.5 Training by script

`train-proficiency { proficiencyId, exp?, levels? }` adds EXP or whole levels to the player. It covers everything the engine does not measure: lockpicking, speech, smithing, a trainer who takes gold, a skill book. Real use is the author's responsibility here; a book read twice should be authored with a variable or `once`.

---

## 6. Levels

### 6.1 The curve

```
expToNext(L) = round(curve.base × curve.growth ^ L)        // from level L to L + 1
```

`proficiencyCurve` is project-wide. Phase 9's character curve has the same shape, so authors tune one kind of curve. Individual proficiencies learn faster or slower through their rules' `exp`, not through a second curve.

### 6.2 When levels resolve

- **Notes** add EXP to the player's state at once, which costs one addition.
- **Level-ups resolve once per tick** in a new tick slot, `progression`, right after Phase 13's `combat` slot. The tick reads: … 8 health · 8b combat and encounters · **8c progression** · 9 terrain contact · …
- **Notes raised during event dispatch** (step 12, such as `train-proficiency` from a trigger) resolve in the next tick's slot.

In the slot, for each proficiency with `exp ≥ expToNext(level)`, until it is below:
1. Level up and subtract the cost.
2. Run that level's milestones (§7.2).
3. Raise `proficiency-leveled`, with the new level.
4. Award character EXP (§6.3).
5. Invalidate the stat cache.

**At `max`** the EXP is discarded. Several levels in one tick resolve in order.

### 6.3 What feeds the character level (E: both)

- **Kills:** Phase 9 awards `expReward × levelExp.fromKills`, once per entity, on incapacitation or death (D209).
- **Proficiencies:** each proficiency level reached awards `levelExp.fromProficiency × L` character EXP, where L is the new level. Higher proficiency levels are worth more, as in Skyrim.

Both go through Phase 9's one award function, which owns the curve, `level-up` and attribute points. Setting `fromKills: 0` gives Skyrim's model; setting `fromProficiency: 0` gives separate tracks.

---

## 7. What a level does

### 7.1 Stat bonuses

- **A third contribution bag.** `deriveStats` gains a third bag beside `equipment` and `buffs`: `proficiencies: StatContribution[]`. For each proficiency with `perLevel`, the bag holds its contribution × the entity's level, folded in by Phase 6's two-pass rule. An attribute bonus per level, such as Athletics giving Agility, raises everything that attribute derives.
- **`whenWeaponTag`** applies only while a wielded weapon carries the tag. `unarmed` applies with no weapon. Its damage is per weapon (below).
- **`whenArmorTag`** is multiplied by `share(tag)` from §5.4, so half-heavy armor gives half the Heavy Armor bonus.
- **The player** reads levels from its state; **an NPC** reads them from its `proficiencies` component. Both use the same code (§2).
- **The cache** is invalidated by a level-up as well as by Phase 7's existing triggers (loadout change, attribute change, database edit). A loadout change already re-evaluates the gates.

**Per-weapon damage (E, Q4).** A weapon-gated contribution's `bonuses.physDamage` is **not** added to the entity's derived `physDamage`. `buildAttackHits()` adds it to the hit of each weapon that carries the tag, exactly as Phase 7 already adds each weapon's own `baseDamage` per hit.
- A sword-and-axe dual-wielder's sword bonus lands on the sword's hits only, and the axe bonus on the axe's.
- With one weapon, or two of the same type, the result is the same as an entity-wide bonus.
- The weapon's extra `bonusDamage` hit does not get it, since that hit is the enchantment's, not the swing's.
- **Everything else** in a weapon-gated contribution (attribute bonuses, other core stats, resistances) stays entity-wide while any wielded weapon carries the tag. Per-swing attack speed or stamina would need per-swing stats in Phase 7, which is not cheap (§2).

### 7.2 Unlocks: milestones

`milestones: { level, actions }[]` run in the progression slot when the player **reaches** that level. They run with the player as subject. Typical uses:
- `learn-skill` (Phase 10): Firebolt at Destruction 15.
- `give-item`, `set-variable`, or a `show-message` toast line.

Rules:
- **Starting levels unlock too, once.** When a new game begins, after creation and before save #1, every milestone at or below each starting level runs once, in level order. Starting levels include the preset archetype's and any bought at creation. This raises no `proficiency-leveled` and gives no character EXP, since nothing was earned in play. Loading a save never runs them. So a player who starts at Destruction 15 knows Firebolt, whether the author set that level or the player bought it.
- **NPC levels never change,** so NPC milestones never fire.
- **`proficiency-leveled`** is raised for every level, so global triggers and Phase 15 quests can react without a milestone.

Phase 24 (Perk Trees) builds on this seam (§2).

### 7.3 Choosing starting proficiencies (E, Q1)

Phase 11's creation flow gains one optional step, built from the same allocation control as its attribute step:

```
gender  →  preset  →  name  →  [attributes]  →  [proficiencies]  →  begin
```

- **When it appears:** only when `allowProficiencyAllocation` is true.
- **What it does:** the player spends `proficiencyPoints` levels across the proficiencies, at most `proficiencyPointCap` in any one. Bought levels add to the preset archetype's starting levels, capped at each proficiency's `max`.
- **Layout:** grouped by `group`, with a live readout of what each level gives, read from `perLevel`, beside the attribute step's derived-stats readout.
- **Begin** writes the result into `proficiencyState` as starting levels, then runs the starting milestones (§7.2).

Nothing about bought levels is remembered apart from the levels themselves, so there is nothing new in the save.

---

## 8. Vocabulary added

The owner of a feature adds its vocabulary (Phase 12 §R). F §8.6's generated forms make each authorable.

| Kind | Added |
| --- | --- |
| Event | `proficiency-leveled { who: EntityMatch; proficiencyId?: Id<'proficiency'> }`; the new level is the event's number. With no id it matches any. |
| Condition | `proficiency-level { who: EntityMatch; proficiencyId; comparator: Comparator; value: number }`: dialogue gates ("One-Handed 50"), trainer checks, quest stages. True when any matched entity compares true. |
| Action | `train-proficiency { proficiencyId; exp?: number; levels?: number }`: the player only; exactly one of `exp` and `levels`. |

---

## 9. Save

As §4.2. The state lives in the player's persistent entity, so it crosses maps with the player and is written by every save kind in Phase 11. NPC levels are authored and never saved.

---

## 10. Validation and lint

**Validator errors:**
- More than 64 proficiencies, 8 rules on one proficiency, or 32 milestones on one proficiency.
- `max` outside 1..1000.
- A rule's `exp` ≤ 0, or `perHexes` ≤ 0.
- A milestone level outside 1..`max`, or two milestones on the same level.
- `proficiencyCurve.base` ≤ 0, or `growth` < 1.
- `levelExp` values < 0.
- More than 64 distinct tags used in rules and gates. They compile to bit masks (§12).
- `train-proficiency` with both or neither of `exp` and `levels`.
- A `proficiencies` level outside 0..`max`.
- `proficiencyPoints` < 0, or `proficiencyPointCap` < 1.

**Lint warnings:**
- A `weaponTag` or `armorTag` that no equipment carries (except `unarmed` and `unarmored`).
- A `school` that no skill uses.
- A proficiency with no training rule. This is fine if it is trained by script; the note says so.
- `allowProficiencyAllocation` is on but `proficiencyPoints` is 0.

---

## 11. Provider split

| Runtime | Clients |
| --- | --- |
| Practice notes, levels, milestones, character EXP, stat contributions, conditions and events | The `panels` Character screen (Phase 11) reads the levels from the view; the HUD shows a toast on the presentation event `proficiency-leveled` |
| The practice log for playtests (§13.2) | The editor's playtest bar shows it |

---

## 12. Resource budgets

| System | Per tick | Memory | Allocation |
| --- | --- | --- | --- |
| Practice notes | O(matching rules) per note. Rules are indexed by practice kind, and tags are tested as bit masks, so a weapon hit costs a mask test per rule of that kind. | Rule table ≤ 64 × 8 entries | None |
| Sprint | One subtraction and a compare per tick, player only | One number | None |
| Level resolution | O(proficiencies) compare per tick, ≤ 64 | Two numbers per proficiency for the player | None |
| Stat bag | Rebuilt only when the cache is invalidated: O(proficiencies with `perLevel`) | Preallocated bag of ≤ 64 contributions per entity that has levels | None per tick |
| Rings | — | 16 evaded activations, 32 trained casts | None |

The tick bench gains a variant with 64 proficiencies and a player in a 60-entity fight. The added cost must stay under 0.05 ms against F's 4 ms tick budget (F §9.1), and the zero-allocation gate covers every note path.

**Lifetimes:** the rule table, masks, rings and the player's state belong to the session. Nothing is map-scoped.

---

## 13. UI

### 13.1 Editor (18B)

- **Proficiencies database,** beside Attributes, from F §8.6's generated forms:
  - name, key, icon, group, max;
  - training rules: practice picker, then the filter that practice takes. Tag pickers are filled from the tags the Equipment database uses; the school picker from the Skills database; damage types from Phase 7.
  - per-level bonuses with their gate;
  - milestones as level → action list.
- **Progression settings:** the two `levelExp` numbers, the proficiency curve, the label. A small preview shows the EXP needed for levels 1, 10, 25, 50 and `max`.
- **Archetype and placement inspector:** a `proficiencies` section listing every proficiency with a level field.

### 13.2 Playtest (18B)

A **practice log** in the playtest bar shows the last 20 notes ("One-Handed +2, sword hit on Bandit"), so an author can see why something trained or didn't while tuning. The playtest readout shows the current levels.

### 13.3 Player (18B)

- **Character screen** (Phase 11's `panels`): a tab named by `proficiencyLabel`, grouped by `group`, each row with icon, name, level and a progress bar to the next level. It ships in the interim skin until the v0.3 UI redesign.
- **Level-up toast:** "One-Handed 35". When a milestone ran, its `show-message`, if any, follows.
- **Character creation** (Phase 11): the optional proficiency step of §7.3.

### 13.4 Editor additions for v2

- Character creation settings gain the toggle, the points and the cap, beside the attribute allocation fields.

---

## 14. Emberfall

A test set covering every practice, authored on the fixture project:

| Proficiency | Trains on | Per level |
| --- | --- | --- |
| One-Handed | `weapon-hit`, tag `sword` | +0.5 `physDamage` while a `sword` is wielded |
| Unarmed | `weapon-hit`, tag `unarmed` | +0.5 `physDamage` while unarmed |
| Heavy Armor / Light Armor | `armor-hit`, tags `heavy` / `light` | +0.3 `physDef` × share |
| Block | `block` | +0.002 `blockReduction` (Phase 6's cap of 0.85 still applies) |
| Evasion | `evade` | +0.01 `moveSpeed` |
| Athletics | `sprint`, 1 exp per 5 hexes | +0.5 `maxStamina` |
| Destruction | `skill-use`, school `fire`; milestone 10 → `learn-skill` Firebolt | +0.5 `spellPower` |
| Restoration | `skill-use`, school `restoration` | +0.5 `maxMana` |
| Fire Resistance | `skill-taken`, damage type `fire` | +0.5 fire resist |
| Lockpicking | none; `train-proficiency` from the chest trigger | none |

- **Tagging:** the fixture's equipment is tagged `sword`, `heavy` and `light`.
- **NPC levels:** the bandit captain gets fixed levels of One-Handed 30 and Heavy Armor 20, to test NPC bonuses.
- **Character EXP:** `levelExp` stays at defaults (1, 1), so both feeds are exercised.
- **Creation:** `allowProficiencyAllocation` on, 10 points, cap 5.
- **Dual-wield:** a test loadout holds a `sword` in the main hand and an `axe` in the off hand. The fixture adds an Axe proficiency (`weapon-hit`, tag `axe`, +0.5 `physDamage` while an `axe` is wielded).
- These numbers exist to test, not to balance.

---

## 15. Build order

| Chunk | Contents | Seam |
| --- | --- | --- |
| **18A Runtime** | Schema; the compiled rule table; the six practice notes and their hooks in Phase 7's hit application, F's contact and movement, and Phase 10's effect application; the shared apply step (§18); armor share; the `progression` slot; the curve, milestones and character EXP through Phase 9; the `proficiencies` contribution bag and its gates; per-weapon damage in `buildAttackHits()`; starting milestones at new-game begin; the vocabulary; save; reader-manifest rows; headless tests. | Complete and testable headless: an Emberfall replay trains, levels, unlocks and saves. |
| **18B Authoring and presentation** | The Proficiencies database and the archetype section; progression settings with the curve preview; the creation-settings fields and the creation step (§7.3); the practice log; the Character screen tab; the toast; lint; Emberfall's set; UI tests. | Builds on 18A only. |

Each chunk passes F §9.6's gates.

---

## 16. Testing

### 16.1 ★ Signature tests

1. **★ Real use only** (18A). In a scripted Emberfall replay:
   - Sword hits on a hostile train One-Handed. Hits on a neutral dummy, an immune target or an incapacitated bandit train nothing.
   - A dodge that a hostile swing passes through trains Evasion once. Dodging in empty space, or a scripted jump through the same swing, trains nothing.
   - A heal at full health, or any heal out of combat, trains nothing; a heal that restores health in combat trains Restoration once per cast, however many allies it reaches.
   - Pushing against a wall while sprinting trains nothing.
2. **★ Armor by share** (18A). Hit while wearing a heavy chest with `physDef` 30 and light boots with `physDef` 10, with both rules at `exp` 4: Heavy Armor gains exactly 3 and Light Armor exactly 1. Unequip everything: `unarmored` gains 4. The same shares scale the armor bonuses.
3. **★ Both feed the level** (18A). With `levelExp` (1, 1), a proficiency reaching level 12 awards 12 character EXP through Phase 9's function and can trigger `level-up`. With `fromKills: 0`, a kill awards none; with `fromProficiency: 0`, a proficiency level-up awards none.
4. **★ Levels change play and unlock** (18A). Destruction reaching 10 runs `learn-skill` Firebolt exactly once and raises `proficiency-leveled` with 10. Swapping a sword for an axe removes the One-Handed bonus from derived `physDamage` at once. Everything survives save and load: levels, EXP, sprint carry, no milestone run twice.

### 16.2 Behavior tests

- One test per row of §5.3 and per filter, including the off-hand instance, `unarmed`, and `skill-taken` with school only, damage type only, both, and neither.
- Curve values against §6.1; several levels in one tick resolve in order; EXP at `max` is discarded.
- **Starting milestones:** a new game whose archetype starts Destruction at 15 runs the level-10 milestone once at begin, with no `proficiency-leveled` and no character EXP. Loading that save does not run it again. `train-proficiency { levels: 3 }` crossing two milestones fires both, in order.
- **Creation:** spending 10 points with cap 5 adds to the archetype's levels, refuses a sixth point in one proficiency, never exceeds `max`, and the result reaches `proficiencyState`. A level bought past a milestone unlocks it at begin.
- **Per-weapon damage:** sword in the main hand and axe in the off hand, with One-Handed 20 and Axe 0. The sword's hit carries the One-Handed bonus; the axe's hit and the sword's `bonusDamage` hit carry none; derived `physDamage` excludes it. With a sword in each hand, both hits carry it.
- NPC fixed levels give bonuses and never change.
- Load rules of §4.2: removed id, added proficiency, lowered `max`, missing block.
- Damage over time trains nothing; a `skill-taken` rule trains on the hit that applied a damaging status.
- One validation test per error in §10, and one lint test per warning.

### 16.3 Determinism, isolation, budgets

- The Emberfall replay with training produces identical state on every run (F's replay gate).
- `proficiencies.ts` lives in `runtime` and imports no client package.
- The bench variant and the zero-allocation gate (§12).

### 16.4 Reader manifest

| Field | Reader | Test id |
| --- | --- | --- |
| `ProficiencyDef.key name max` | `runtime/proficiencies` | `18A.proficiency.levels` |
| `ProficiencyDef.description icon group` | `panels/character` | `18B.panel.proficiencies` |
| `ProficiencyDef.training` (each variant and filter) | `runtime/proficiencies` | `18A.practice.<kind>` |
| `ProficiencyDef.perLevel` (and both gates) | `runtime/stats` | `18A.proficiency.bonuses` |
| `ProficiencyDef.milestones` | `runtime/proficiencies` | `18A.proficiency.milestones` |
| `ComponentData.proficiencies.levels` | `runtime/proficiencies`, `runtime/stats` | `18A.proficiency.start-levels` |
| `ProgressionRules.levelExp` | `runtime/progression` | `18A.progression.level-exp` |
| `ProgressionRules.proficiencyCurve` | `runtime/proficiencies` | `18A.proficiency.curve` |
| `ProgressionRules.proficiencyLabel` | `panels/character` | `18B.panel.label` |
| `CharacterCreationRules.allowProficiencyAllocation proficiencyPoints proficiencyPointCap` | `panels/character-creation`, `runtime/proficiencies` (begin) | `18B.creation.proficiencies` |
| Phase 10 `ActiveSkillDef.school` | `runtime/proficiencies` (and Phase 10's own reader, §18) | `18A.practice.skill-use` |

### 16.5 Non-regression

Every earlier test passes unchanged. The only behavior change outside this phase's code is the shared hit-application step (§18), which is a refactor: Phase 7's and Phase 10's hit tests must pass untouched across it.

---

## 17. Decisions locked

- Proficiencies are authored per game; the engine ships none and has no weapon or armor taxonomy.
- The engine word is "proficiency", because Phase 10 owns "skill". Players see `proficiencyLabel`, "Skills" by default.
- Six measured practices (`weapon-hit`, `armor-hit`, `block`, `evade`, `sprint`, `skill-use`, plus `skill-taken` on the defender's side), and `train-proficiency` for everything else.
- Only the player trains. NPCs may have fixed authored levels, which give them bonuses.
- Real use only, defined once (§5.2): hostile and standing counterparts, effects that did something, support magic only in combat. No rate cap.
- Evasion means a hostile swing passed through dodge i-frames, once per activation.
- Armor trains, and armor bonuses scale, by each tag's share of worn armor, weighted by `physDef`.
- One project-wide proficiency curve. Level-ups resolve once per tick in a `progression` slot after Phase 13's `combat` slot.
- Kills and proficiencies both feed the character level through Phase 9's one function: `expReward × fromKills` and `level × fromProficiency`.
- Each level adds a contribution × level, optionally gated by weapon tag or scaled by armor share. A weapon-gated `physDamage` bonus lands only on that weapon's hits; the rest of a weapon-gated contribution is entity-wide.
- Milestones fire on reaching a level in play, and once at new-game begin for starting levels, without events or character EXP.
- Character creation can let players buy starting levels, reusing Phase 11's allocation step.
- No decay; no engine limits on trainers or books.
- Perk trees are a separate phase, Phase 24. Nothing is reserved for them.

## 18. Amendments this requires elsewhere

**Applied in this change** (design documents only):

| Document | Section | Was | Now |
| --- | --- | --- | --- |
| Phase 9 | §7.1 | `mode: 'general' \| 'tea'`, "reserved now so no future migration is needed" | `mode` is removed; nothing would read it before Phase 18. Phase 18 adds `levelExp`, `proficiencyCurve` and `proficiencyLabel` (additive). |
| Phase 9 | §7.2 heading | "TEA — confirmed out of scope" | Points to `PHASE18_DESIGN.md`; the six triggers are answered there (§0.2, §5.3). |
| Phase 7 | R.5 (v2) | "On contact, `buildAttackHits()` adds the off-hand weapon's instance" | Each instance also carries the weapon-gated proficiency `physDamage` for the tags its weapon carries (Phase 18 §7.1). |
| Phase 11 | §8 (v2) | `gender → preset → name → [attributes] → begin` | An optional `[proficiencies]` step after attributes, with `allowProficiencyAllocation`, `proficiencyPoints` and `proficiencyPointCap`; begin runs starting milestones (Phase 18 §7.2, §7.3). |
| `ROADMAP_GAP.md` | Phase 18 section; G6; Closed | — | v1: this phase's questions and the unplaced perk-tree phase. v2: P18-Q1 to Q4 closed with D211. |
| `DECISIONS_LOG.md` | D210, D211 | — | E's answers of 6 Dec. |
| `PROGRESS.md`, `README.md` | Status row; folder index | — | This design. |

**Outstanding**, to apply when the code lands or the phase is reconciled:

| Document | Amendment | When |
| --- | --- | --- |
| Phase 7 R.3 and Phase 10 §5.2 (the `damage` effect) | **One hit-application step.** Phase 10's damage effect applies through Phase 7's apply step (final damage, stamina cost, guard break, `entity-damaged`), with the hit's source: a weapon instance, a skill, or other. L6. Phase 18's practice notes sit in that step. | At Phase 10's build; Phase 18A depends on it |
| Phase 10 §5.1 | `school` needs a reader in Phase 10's own build, or the reader manifest fails. Proposed: the Skill Database groups and filters by school. | At Phase 10's build |
| Phase 10 | A projectile fired by a weapon attack, if Phase 10 or a later phase adds bows, carries that weapon as its hit's source. | When ranged weapons are designed |
| Phase 6 §6 | `DerivationInputs` gains `proficiencies?: StatContribution[]`, without weapon-gated `physDamage`, which goes per hit (§7.1). The stat cache is also invalidated by a proficiency level-up. | With 18A |
| Phase 7 | Where Phase 7's panels show a weapon's damage, they count that weapon's proficiency bonus. | With 18B |
| Phase 9 R.4 | Kill EXP is multiplied by `levelExp.fromKills`; the award function is shared with Phase 18. | With 18A |
| Phase 11 R.8 | The Character screen gains the proficiency tab. The persistent entity carries `proficiencyState`. | With 18B |
| F §5.4 | The `progression` slot after Phase 13's `combat` slot. | With 18A |
| F §9.2 | Caps: 64 proficiencies, 8 rules and 32 milestones each, 64 filter tags. | With 18A |
| `ROADMAP_v0.md` | Nothing. It is frozen. | — |

## 19. Questions

All of v1's questions are answered (D211, §0.1).

| # | Question | Answer |
| --- | --- | --- |
| Q1 | Choose starting proficiencies at character creation? | **Yes,** reusing Phase 11's allocation step (§7.3). |
| Q2 | Decay from disuse? | **No.** |
| Q3 | Engine limits on trainers and skill books? | **No;** authored with variables. |
| Q4 | Per-weapon bonuses when dual-wielding? | **Yes, for damage:** a weapon-gated `physDamage` bonus lands only on that weapon's hits (§7.1). |

Nothing outstanding for E in this document.
