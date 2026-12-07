# Phase 20.18 — Crime & Bounty · Technical Design (v2)

**Status:** v2 — design (no code yet), every question answered. Written on 7 Dec 2026 against *LoreEngine Foundation — Phases 1–5* (cited as **F**), the runtime on `main`, and the designs of Phases 6–20.5. Uses Roadmap v0 numbering; 20.18 comes after 20.5 (D218).

**Depends on:**
- **F:** factions, regions, brains, sight (`canSee`), spawning, the map switch (§6.5), the save boundary (§5.10).
- **Phase 8:** items, value, inventories, wallets, pickups.
- **Phase 11:** HUD, Character screen, prompts.
- **Phase 12:** variables (`favor_` sugar), conditions, actions, events.
- **Phase 13:** dialogue runner, hostile trees and parley (§6.2b), shops, `pacify`.
- **Phase 14:** `skipTime`, `game-hour-changed`.
- **Phase 16:** incapacitation, the player's rule order, the combat state, the `Music` owner.
- **Phase 17:** proficiency progress.
- **Phase 18:** the relation resolver, standing bands, witnessed harm, bribe odds.
- **Phase 19:** `speak`, captions, emitters.
- **Phase 20:** anchors, schedules, patrols, crowds.
- **Phase 20.5:** the party, the controlled character, Story Mode.

All of them are built before this phase.

**Blocks:**
- Phase 21 (mounted chases; stealing a horse is a custom crime until then).
- Phase 23 (Economy & Trade: fences and fines in a market economy).
- Phase 24, NPC Crime & Gang Wars (§2, D224).

**Stage:** Stage 1 · **Effort:** Extra High · **Chunks:** three. 20.18A Law and bounty; 20.18B Heat and response; 20.18C Disguises and hunters.

### Revision history

| | Change | Why |
| --- | --- | --- |
| v2 | Q1–Q7 answered (D223). **Busy streets** (E's note on Q1): an unseen crime no longer gets reported by crowd count, which never said who did it. It raises the **suspicion** of the watched area it happened in, and lingering there while suspicion is high identifies the party and files the crimes; the suspicion-to-detection ratio is authored, and 0 turns it off (§6.3). **Jail** (E's note on Q3) can cost proficiency progress and character level progress, each with its own setting, and listed proficiencies are exempt (§7.6). | E, 7 Dec 2026 |
| v1 | First design. Four separate dials a game combines: standing (Phase 18), bounty (a debt), heat (a chase), hunters. Crimes are authored; witnesses report with a call that can be interrupted; guards confront, arrest and jail; heat spawns escalating responders that lose you when unseen; theft and trespass; disguises; bounty collectors and hit squads. Five editor presets reproduce E's five models. | E, 7 Dec 2026 (§0.1) |

---

## 0. Decisions and findings this design is built on

### 0.1 E's brief (7 Dec 2026)

E asked for a crime phase modeled on five games, with two Cyberpunk mods as inspiration for its dynamics. What each contributes here:

| Model | What it brings | Where |
| --- | --- | --- |
| **Oblivion**, the most basic bounty | One realm-wide bounty in gold per crime; guards confront you; pay, go to jail, or resist; attack on sight above a threshold | §5, §7 |
| **GTA San Andreas**, the most basic tiered bounty | Wanted stars that escalate the response (police up to the army at six stars); lose them by hiding, bribes, Pay 'n' Spray, a change of clothes; "Busted" | §8 |
| **Skyrim**, bounty per faction | A separate bounty per hold, only where the crime happened; persuading or bribing a guard on small bounties; bounty collectors who find you anywhere | §5.3, §7, §10.2 |
| **Fallout: New Vegas**, faction relations instead of bounty | Crime as reputation with each faction; faction armor as a disguise that officers see through; hit squads when you are hated | Phase 18; §10 |
| **Cyberpunk 2077**, both | NCPD's five-star heat with MaxTac at the top, plus faction relations with gangs | §8, Phase 18 |
| **Mod: NCPD Prevention Police Enhancement** (Nexus 9863) | The escape timer starts only when police lose you (gray stars) and resets if they see you again; escape time grows per star; districts answer with different forces, and one force can hand over to another at higher stars | §8.3, §8.5 |
| **Mod: Reinforcements – Gang vs Gang** (Nexus 24243) | Each gang has its own heat, raised by calling reinforcements; higher heat brings stronger reinforcements; a wait between calls; police take part | §8.4 |

Notes on sources:
- E's message linked Nexus 9863 twice. If a third mod was meant, this design has not seen it.
- The Nexus page for 24243 could not be opened from here. Its description above comes from a third-party mod index whose summary is marked as AI-generated and unverified. Its call mechanics also draw on the separate **Reinforcements System** mod as reported in the press: a call of about 20 s with a phone icon over the caller, then about 60 s before the next call. I have not verified these against the mods themselves.

**v1's open questions (E, 7 Dec 2026, D223):** E accepted every lean, with two notes.

| Question | E's decision | Where |
| --- | --- | --- |
| Q1 Busy streets report unseen crimes | **Yes, but connected to the player:** an area-wide heat map, as in Need for Speed: Hot Pursuit and Carbon. Unseen crimes in an area raise its heat; if it is high, staying there too long connects you to the crime. The heat-to-detection ratio can be toggled. The area depends on how busy streets are defined. | §6.3 |
| Q2 Disguises now | **Yes.** | §10.1 |
| Q3 Jail costs progress | **Yes, and both skill and level progress, each with a toggle; some skills are never reduced by jail time.** | §7.6 |
| Q4 Unseen theft marks goods stolen | **Yes.** | §9.2 |
| Q5 Bounty fades | **No.** | — |
| Q6 NPC crime and gang wars | **Later:** Phase 24 (G9, placed by D224). | §2 |
| Q7 Raise the star cap in play | **Yes.** | §11 |

**A naming call on Q1.** This design already uses *heat* for the star chase (§8). E's area heat is a different number: it belongs to a place, it rises with crimes nobody saw, and it never spawns anyone. To keep one name for one thing, it is called **suspicion** here. The HUD can still label it "Heat" if the game prefers; the label is authored.

### 0.2 Is this the right phase?

Yes. `ROADMAP.md` §3 scopes Crime & Bounty as consequences beyond standing: fines and bounties per faction or region, guards who demand payment or make an arrest, and jail or another penalty. It builds on Phase 18's witnesses and standing, Phase 13's dialogue, Phase 16's knockouts, and Phase 20's guards. Every dependency exists by this point, and nothing earlier needs crime, so there is no sequencing inversion.

### 0.3 Findings from source

| # | Verified | Where | Consequence |
| --- | --- | --- | --- |
| 1 | **Phase 18's witness test** finds candidates with the spatial hash, nearest first, at most 16 per act, using `canSee`. Only the victim or a member of the victim's faction counts. Harm is charged only against the peaceful, so self-defense is free. | `PHASE18_DESIGN.md` §7.4 | Crime reuses the same search with a wider set of witnesses (§6.1) and the same harm rule (§5.2). One search, two consumers. |
| 2 | **Nothing in any design or the code owns property.** No ownership, no stolen flag, no openable containers, no locks, no trespass. Pickups are collected when the player's collider overlaps them, unless `autoCollect` is false. | `PHASE8_DESIGN.md` R.5, §4.1; Phase 13 | Theft needs ownership on placements and a stolen flag on stacks (§9). An owned pickup must never be collected by walking over it, or players would steal by accident. |
| 3 | **No action lets an NPC start a conversation.** Phase 13's runner opens when the player interacts. | `PHASE13_DESIGN.md` §4 | A guard confronting the player needs `start-dialogue` (§7.5), a small generic action this phase adds to Phase 13's vocabulary. |
| 4 | Standing is Phase 12's variable `favor_<faction>`, auto-created with the faction; Phase 18 recomputes the band whenever the store notifies it. | `PHASE12_DESIGN.md` §4; `PHASE18_DESIGN.md` §7.1, §7.3 | **Bounty follows the same pattern** (§7.2): a variable with one owner, the store, that authors already know how to read and write. |
| 5 | The player's zero-health rule order: encounter, region, own component, then die. Knockout rules on encounters and regions must recover. Phase 20.5 adds Story Mode as step 4. | `PHASE16_DESIGN.md` §6.1; `PHASE20.5_DESIGN.md` §7.2 | "Busted" is a knockout that sits right after the encounter (§8.6). |
| 6 | Phase 20 left crowd witnesses to this phase: "Agents are not entities and witness nothing. Phase 20.18 may decide that crowd density near an act counts." | `PHASE20_DESIGN.md` §8.7 | Decided (E, Q1): crowd agents still witness nothing. A busy street is a watched region whose suspicion rises with unseen crimes (§6.3). The editor offers to watch every crowd spawner's region. |
| 7 | **A map being left captures its non-persistent spawned entities** into `MapDelta.spawned`. | `runtime/src/sim.ts` `leaveMap()`; `PHASE20.5_DESIGN.md` §0.3 #11 | Responders and hunters would stay behind on the old map. They are dismissed first, like summons (§8.7). |
| 8 | `skipTime` exists and walks `game-hour-changed` events in order. | `PHASE14_DESIGN.md` §R, line 275 | Jail time is a skip (§7.6). Hunters must not roll once per skipped hour (§10.2). |
| 9 | Parley: block, then interact with a hostile NPC, opens its `hostileDialogueTreeId`. | `PHASE13_DESIGN.md` §6.2b | Surrendering to a guard mid-fight needs nothing new: the guard's hostile tree is the arrest tree (§7.7). |
| 10 | The party's witnessed harm counts as the player's; conversations are the protagonist's. | `PHASE20.5_DESIGN.md` §6.6, §10 | Party crimes go on the protagonist's record; the guard arrests the protagonist (§12). |
| 11 | Phase 19 anticipated guards shouting and alarm bells through `speak`, positional `play-sfx` and emitters. `speak` is `{ who, sound, subtitle?, cooldownMs }`. | `PHASE19_DESIGN.md` §2.2, §8 | Every bark here is a `speak` (§13). |

---

## 1. Goal

At the end of this phase, Emberfall can be set up five ways from the editor's presets, and each plays like its model:
- **Single realm:** steal a loaf, get a 5-gold bounty, and a guard walks up and asks you to pay or go to jail.
- **Wanted stars:** shoot at a citizen and earn a star; patrols converge; break line of sight, watch the stars turn gray, and lose them, or get busted and wake up in a cell.
- **Bounty per hold:** a bounty in the village does not follow you to the fort, but a bounty collector does.
- **Reputation only:** killing a guild member costs standing with the guild, and wearing their colors lets you walk past their gate.
- **Stars and reputation:** five stars bring an elite squad, and a gang's members call for backup unless you silence the caller first.

## 2. Non-goals

| Deferred | Owner |
| --- | --- |
| NPCs committing crimes; gangs fighting each other with their own heat | **Phase 24, NPC Crime & Gang Wars** (D224), after Phase 20.20, Crowd Scripting. Heat is held against the party only (§8.2); the shape is keyed by faction so a later phase can key it by opponent too. |
| Pickpocketing, lockpicking, sneaking, detection modifiers | A stealth phase (not on the roadmap). Authored versions work now through `commit-crime` (§5.2). Witnessing is sight only. |
| Openable containers and an evidence chest | When containers exist, they reuse `owned` (§9.1). Confiscated goods are removed for now (§7.6). |
| Fallout: New Vegas's two-axis fame and infamy | Phase 18 decided one standing scale (0–100). |
| Vehicle pursuit, roadblocks, stealing horses as a built-in crime | Phase 21. A custom crime covers horse theft now. |
| Bounty that decays by itself | Not planned (Q5). Heat is what cools off. |
| Crowd agents that step out and report in person | Phase 20.20, Crowd Scripting (D224). Here, a busy street is a watched region (§6.3); no agent acts. |

## 3. Considering future phases: the seams

| Phase | Needs | Seam here | That phase adds |
| --- | --- | --- | --- |
| 20.19 Perk Trees | Perks such as cheaper fines or faster escapes | Bribe rate, escape time and sentence length are authored numbers a perk can scale through Phase 6 stats | The perks |
| 21 Traversal | Mounted chases; horse theft | Responders use their own movement modes; `commit-crime` custom crimes | Mounts, vehicles, roadblocks |
| 22 Weather | Rain hiding the player | Escape counts unseen time from `canSee` (§8.5) | Weather sight modifiers |
| 23 Economy | Fences in a regional economy; fines as a money sink | `ShopDef.fence` (§9.3); fines paid through the wallet | Market rules |
| 25 Localization | Barks and arrest lines | All text is authored | Locales |
| 20.20, 24 | Crowds that report in person; NPC crime and gang wars | Calls (§6.2), heat keyed by faction (§8.2), watched regions (§6.3) | Their designs |

---

## 4. The central design decision: four dials, one ledger

Every model E named is a mix of four separate things. Games tend to merge them into one number, and that is why each game's system feels different. LoreEngine keeps them apart so a game picks which to turn on.

| Dial | What it is | Lives | Lasts | Cleared by | Drives |
| --- | --- | --- | --- | --- | --- |
| **Standing** (Phase 18) | What a faction thinks of you | `favor_<faction>` | Until it changes | Deeds | Hostility by band, prices, bribe odds |
| **Bounty** | A debt the law holds against you | `bounty_<faction>` (§7.2) | Until paid, served, or cleared | Pay, jail, bribe, script | Guards confronting you; attack on sight above a threshold |
| **Heat** | A chase in progress | Runtime state, saved (§8) | Until you escape | Staying unseen; `clear-heat` | Stars, spawned responders, busting |
| **Hunters** | Someone sent after you | Rolled each game hour (§10.2) | While their condition holds | Paying, or the condition ending | Collectors and hit squads anywhere |

Three blocks on `FactionDef` switch the dials on, and one ledger, the crime record (§5), feeds them:

```ts
interface FactionDef {
  // ...F §4.5, Phase 18 `standing`
  territory?: TerritoryDef;   // NEW: where this faction's law and response apply (§5.3)
  law?: LawDef;               // NEW: it files crimes, holds bounty, arrests, jails (§7)
  response?: ResponseDef;     // NEW: it answers trouble with escalating units (§8)
  hunters?: HunterDef[];      // NEW: it sends someone after you (§10.2)
}
```

**The five presets** (the editor fills these in; the names in the editor describe the model, not the game):

| Preset | Model | Standing | Law + bounty | Response (stars) | Hunters | Territory |
| --- | --- | --- | --- | --- | --- | --- |
| Single realm | Oblivion | Optional | Yes; attack on sight at 1,000 | — | — | Every map |
| Wanted stars | GTA San Andreas | — | Law without bounty, with a jail | 6 stars; tiers 1–4 arrest, 5–6 lethal | — | Every map |
| Bounty per hold | Skyrim | Optional | One law per hold; persuade or bribe at ≤ 100 | — | Collector at > 1,000, demands 1.2 × | One per hold |
| Reputation only | Fallout: New Vegas | Yes, drives relations | — | — | Hit squad at the Hostile band | — |
| Stars and reputation | Cyberpunk 2077 | Gangs, drives relations | Police law without bounty | Police 5 stars, the top tier lethal; gangs 3 stars with calls | — | City; districts by region |

**Why not one "wanted" number.**
- A debt you can pay later and a chase you can escape now behave differently. Merging them forces one of them to be wrong. Oblivion has no chase; GTA has no debt.
- Opinion already has an owner, Phase 18. Crime writes to it through the same path harm does, never a copy.

---

## 5. Crimes (20.18A)

### 5.1 Data

```ts
interface CrimeDef {                         // Project.crimes — NEW, at most 64
  id: Id<'crime'>;
  name: string;                              // 'Theft', 'Assault', 'Murder', 'Forging a ledger'
  kind: 'assault' | 'murder' | 'theft' | 'trespass' | 'resist' | 'custom';
  bounty: number | { valueFactor: number };  // theft: × the stolen value (§9.2)
  heat: number;                              // heat points with a law that has a response (§8.2)
  standing?: number;                         // lost with the owner's or victim's faction; non-harm crimes only (§5.2)
  suspicion: number;                         // added to a watched region when the crime goes unseen there (§6.3)
  violent: boolean;                          // violent crimes cannot be bribed away (§7.5)
}
```

**Seeded defaults** (authors change them):

| Crime | Kind | Bounty | Heat | Suspicion | Violent | Note |
| --- | --- | --- | --- | --- | --- | --- |
| Assault | assault | 40 | 1 | 20 | Yes | Oblivion's bounty |
| Murder | murder | 1,000 | 3 | 50 | Yes | Oblivion's bounty |
| Theft | theft | 0.5 × value | 1 | 10 | No | Oblivion's bounty |
| Trespassing | trespass | 5 | 0 | 0 | No | Oblivion's bounty |
| Resisting arrest | resist | 50 | 2 | 0 | No | My numbers |

Heat, suspicion and "Resisting arrest" are my own starting numbers, not taken from any of the five games.

**Per law,** `law.multipliers?: Record<Id<'crime'>, number>` scales a crime's bounty in that jurisdiction, so one hold can punish theft harder than another (Skyrim mods do this per hold).

### 5.2 What raises a crime

| Kind | Detected by |
| --- | --- |
| `assault`, `murder` | **Phase 18's harm rule, unchanged** (§7.4 there): a hit or kill on a victim who was not hostile to the party, or hostile only through a grudge the party started. One extra condition: the place's law protects the victim, meaning the law faction does not regard the victim's faction as hostile in the runtime grid. Killing a bandit is no crime. |
| `theft` | Taking an owned pickup (§9.2) |
| `trespass` | Staying in a restricted region after a warning (§9.4) |
| `resist` | Refusing arrest, attacking an enforcer, or running from one (§7.7) |
| `custom` | Only `commit-crime` (§11): pickpocketing, lockpicking, jailbreak, forging, horse theft, anything authored |

**Standing has one owner.** Harm crimes (`assault`, `murder`) change standing only through Phase 18's `harm` numbers, exactly as today; their `standing` field must be empty (validation). Non-harm crimes carry `standing`, written through the variable store without spill, like harm.

**Every crime raises `crime-committed`,** witnessed or not. Filing it with a law is §6.

### 5.3 Which law owns a place

```ts
interface TerritoryDef {
  maps: Id<'map'>[];                                   // whole maps
  regions: { mapId: Id<'map'>; regionId: Id<'region'> }[];   // districts inside a map
  priority: number;                                    // higher wins where territories overlap
}
```

- **The law of a cell** is the law faction whose territory contains it with the highest priority. A region match beats a whole-map match at equal priority; remaining ties go to faction order (L5).
- **That law files crimes committed there.** A crime outside every law's territory is still committed: it changes standing, and witnesses who are members of a faction with a response may call for help, but no bounty is filed.
- This gives Skyrim's holds (one law per map group), Cyberpunk's districts (a gang's region inside the police's city), and Oblivion's realm (one law on every map).

### 5.4 The party commits crimes

A crime by any party member or a party member's summon is charged as the protagonist's (Phase 20.5 §6.6). Skyrim also holds you responsible when a follower commits a witnessed crime.

---

## 6. Witnesses and calls (20.18A; calls for help in 20.18B)

### 6.1 Who can witness

Phase 18's search, generalized to take a set of eligible factions. For a crime filed with law L at a place:

- **The victim** if it survives (incapacitated counts as surviving), as in Phase 18.
- **L's own members**, whether placed, resident, or spawned responders.
- **Members of L's `reporters` factions:** citizens who report to that law.
- **For theft and trespass, members of the owning faction.**

Each candidate must be living, standing, not hostile to the party, have `sight`, be within its sight range of the offender, and pass `canSee` at that tick. Candidates come from the spatial hash, nearest first, at most 16 per act, ascending index on ties (L5). This is one search shared with Phase 18 (amendment, §21), not a second one.

### 6.2 A report is a call

**Who files at once:** a witness who is a member of L, the law itself, files the crime the moment it sees it.

**Everyone else calls.** The first eligible non-member witness becomes the caller:

1. **Start.** It stops, faces away from the offender, and starts a call that lasts `law.report.callMs` (default 4,000 ms). A call icon shows over it, and it barks through `speak` (the law's `report.bark`, for example "Guards!").
2. **Interrupt.** The call ends without filing if the caller dies or is incapacitated before it finishes. That is the counterplay: silence the witness. Silencing is itself a crime, and anyone else who sees it can report that.
3. **File.** When the call completes, the crime is filed with L, and `crime-reported` is raised.

**Limits.** One caller per crime. At most 16 calls in flight, and a caller who finishes waits `law.report.cooldownMs` (default 10,000 ms) before it can call again. Calls in flight are saved (§14).

**Faction members calling for backup** use the same call (§8.4).

### 6.3 Busy streets: suspicion (E, Q1)

E's question was the right one: an anonymous report counted from the crowd says a crime happened, but not who did it. So an unseen crime on a busy street does not file anything at once. It makes the street **suspicious**, and a party that stays where suspicion is high gets **identified**.

**What a busy street is.** A region the author marks `watch`:

```ts
interface RegionDef {
  watch?: {                     // NEW: a busy street
    gain: number;               // × each crime's suspicion; default 1
    threshold: number;          // 0..100; below it, lingering is safe; default 25
    detectionRatio: number;     // how fast suspicion becomes identification; 0 = never; default 1
    lingerMs: number;           // time to be identified at suspicion 100 and ratio 1; default 60,000
    decayPerHour: number;       // suspicion lost per game hour; default 10
  };
}
```

- **Crowds suggest busy streets.** Crowd agents still witness nothing (Phase 20 §8.7). The editor offers to watch every region that holds a crowd spawner, and authors add markets, docks or a whole district by hand.
- **A whole map** is watched by authoring a region that covers it.
- **The law** that files is the law of the region's cells (§5.3). A watched region outside every law's territory is linted.

**Suspicion.**
- **Range and owner.** Each watched region holds a number from 0 to 100 against the party.
- **What raises it.** A crime by the party inside the region with no entity witness (§6.4) adds `crime.suspicion × watch.gain`, capped at 100. The crime goes on the region's list of **pending crimes** (at most 8; beyond that, the smallest bounty is dropped).
- **What lowers it.** It falls by `decayPerHour` each game hour, through `skipTime` too, and a region whose suspicion reaches 0 forgets its pending crimes: the case goes cold.

**Exposure: being identified.**
- **When it rises.** While a party member stands in the region and its suspicion is at or above `threshold`, exposure rises from 0 to 1. Over `dt` milliseconds:

  ```
  exposure += detectionRatio × (suspicion / 100) × dt / lingerMs
  ```

  At suspicion 100 and ratio 1, a full `lingerMs` (60 s) identifies the party. At suspicion 50, it takes twice as long. Ratio 2 halves it, and ratio 0 never identifies: that is the toggle E asked for.
- **When it falls.** Outside the region, or below the threshold, exposure falls at the same rate. Stepping out for a moment does not wipe it.
- **At 1, the party is identified.** Every pending crime of that region is filed with its law as if witnessed: bounty, heat and enforcers follow as usual (§7, §8). Then the list empties, exposure and suspicion reset to 0, and `identified` is raised.
- **No sight tests.** It is "being around" that identifies, so the cost is one region lookup per party member per 0.5 s.

**What the player sees** (§13). Inside a watched region with suspicion above 0, a meter shows the region's suspicion, and above the threshold, the exposure filling. Leaving is the way to cool off.

**Why this shape.**
- It connects the crime to the player through presence, without inventing a witness.
- It gives the Need for Speed feel E described: a district that remembers, and a reason to lie low elsewhere.
- It is deterministic and cheap.

### 6.4 Unwitnessed crimes

They raise `crime-committed` and add no bounty or heat at once. Inside a watched region, they raise its suspicion and wait as pending crimes (§6.3). Anywhere else they are never filed. A theft still marks the goods stolen (§9.2, Q4).

---

## 7. Bounty and arrest (20.18A)

### 7.1 Data

```ts
interface LawDef {
  reporters: Id<'faction'>[];                 // citizens who report to this law (§6.1)
  report: {
    callMs: number;                           // default 4,000
    cooldownMs: number;                       // default 10,000
    bark?: { sound: SoundRef; subtitle?: string };
  };
  bounty?: {                                  // absent: crimes raise heat only (the wanted-stars preset)
    currencyId: Id<'currency'>;
    confrontAt: number;                       // default 1: any bounty
    killOnSightAt: number | null;             // default 1,000; null: never
    bribe?: { maxBounty: number; rate: number };   // e.g. ≤ 100, at 1.0 × the bounty
  };
  multipliers?: Record<Id<'crime'>, number>;  // §5.1
  enforcerBrainId: Id<'brain'>;               // §7.4
  dispatch: { count: number; radiusHexes: number; giveUpMs: number };   // default 2, 30, 60,000
  arrestDialogueId: Id<'dialogue'>;           // §7.5
  escapeMs: number;                           // a resisting player escapes after this long unseen; default 30,000
  jail?: JailDef;                             // §7.6; absent: no jail, pay or resist only
}
```

### 7.2 Bounty is a variable

- **Sugar, as Phase 12 does for standing.** Giving a faction `law.bounty` auto-creates `bounty_<factionId>`: a number, save-scoped, `min: 0`, initial 0, in the "Bounty" category.
- **One owner.** Filing a crime adds to it through the store; paying, serving, bribing and authored `set-variable` all write it the same way.
- **The law listens.** On every write, as Phase 18's standing does, the law recomputes its **wanted state** for the party:

| Wanted state | When | Law members do |
| --- | --- | --- |
| `clear` | Bounty < `confrontAt`, no heat, not resisting | Nothing |
| `confront` | Bounty ≥ `confrontAt` | Send enforcers to arrest (§7.4) |
| `hostile` | Bounty ≥ `killOnSightAt`, or heat ≥ 1 star (§8), or resisting (§7.7) | Treat the party as hostile |

When the state drops to `clear`, the law pacifies its members on the current map (Phase 13's `pacify` clears their grudges), ends every enforcement, and raises `bounty-cleared`. A Skyrim quest that clears a hold's bounty is one `set-variable`.

**Hostility comes from state, not from grudges.** The wanted state is a new layer in Phase 18's resolver, after the grudge and disguise layers (§10.1; amendment, §21): a member of a faction with `law` or `response`, observing a party member while that faction's wanted state is `hostile`, is hostile. When the bounty is paid, the layer stops saying so, with no grudges to clean up on maps the player is not on.

### 7.3 Thresholds

- **Confront** (default: any bounty): guards walk up and talk. This is Oblivion's and Skyrim's normal arrest.
- **Kill on sight** (default 1,000): guards attack. Oblivion's guards try to arrest on sight above 1,000. A "dead or alive" setting is the author's to choose: with the threshold, the parley route (§7.7) still lets a player surrender.

### 7.4 Enforcers

**Who is sent:**
- When a crime is filed, the law sends up to `dispatch.count` of its members on the current map, within `dispatch.radiusHexes` of the crime, nearest first. Only members not in combat and not already enforcing go.
- While the wanted state is `confront`, any member that sees the protagonist also becomes an enforcer, up to the same count.

**What they do.** A sent member's brain is swapped for `law.enforcerBrainId`, as Phase 20.5 swaps a follower's brain:
- Its schedule waits.
- The editor's template brain uses a new F behavior, `{ kind: 'apprehend' }`: path to the protagonist, bark "Stop!" once, and at 2 hexes run `start-dialogue` with the law's arrest tree (§7.5).

**When it ends:**
- **Triggers:** the arrest resolves, the wanted state becomes `clear`, or `dispatch.giveUpMs` passes without the protagonist in sight.
- **On ending,** the member gets its own brain back, and Phase 20's interruption rule returns it to its current activity.

**Running away:** if the protagonist gets more than 8 hexes from an enforcer after its "Stop!", that is a `resist` crime, once per enforcement.

### 7.5 The arrest conversation

```ts
| { type: 'start-dialogue'; speaker: EntityMatch; dialogueId: Id<'dialogue'> }   // NEW in Phase 13's vocabulary
```

- **What it does.** It opens Phase 13's runner with the matched NPC as speaker. It waits while the player is in another conversation or a menu, and it is refused in combat.
- **Who it serves.** The arrest is its first user, and Phase 20.5's companions can use it to start a conversation.

**The arrest tree** is an ordinary dialogue tree the editor generates per law, with these actions and conditions on its choices:

| Choice | Action | Shown when |
| --- | --- | --- |
| "Pay the bounty" | `pay-bounty` | `can-pay-bounty` |
| "Go to jail" | `serve-sentence` | The law has a jail |
| "Bribe" | `bribe-law` | Bounty ≤ `bribe.maxBounty` and no violent crime on record since the last clear |
| "Persuade" (authored) | A Phase 12 check on an attribute or proficiency, then `set-variable bounty_<F> 0` | As authored (Skyrim lets you persuade at ≤ 100) |
| "Resist" | `resist-arrest` | Always |

The text tokens `{bounty}` and `{bribe-law-price}` are substituted for the speaker's law, as Phase 18 does for `{bribe-price}`.

**Actions** (each takes `lawFactionId?`; omitted, it is the speaker's faction):

| Action | Effect |
| --- | --- |
| `pay-bounty { rate? }` | Takes `bounty × rate` (default 1) in the law's currency from the wallet, confiscates stolen goods if the jail rules say so, and sets the bounty to 0. |
| `serve-sentence` | §7.6 |
| `resist-arrest` | Files `resist`, marks the law resisting (§7.7), and ends the conversation. |
| `bribe-law { onPaid; onRefused }` | Price `round(bounty × bribe.rate)`. Succeeds with Phase 18's `chance(npc)` (§9 there), rolled once with the seeded RNG. Paid: the bounty becomes 0 and the money is taken. Refused: nothing is paid, and the choice is spent until the next crime. |

### 7.6 Jail

```ts
interface JailDef {
  release: { mapId: Id<'map'>; anchorId: Id<'anchor'> };   // Phase 20 anchor: where the party walks out
  hours: { base: number; perBounty: number; perStar: number; max: number };
  fine?: { perStar: number };                // heat-only laws (GTA's "Busted" fine), taken up to the wallet
  confiscate: { stolen: boolean; weapons: boolean };
  loss?: {                                   // E, Q3: each part is off at 0
    proficiencyPerDay: number;               // 0..1 of each proficiency's progress toward its next level
    exempt: Id<'proficiency'>[];             // never reduced by jail time
    levelPerDay: number;                     // 0..1 of the character's EXP progress toward the next level
  };
}
```

**`serve-sentence`, in order:**
1. **The sentence.** `hours = min(max, base + perBounty × bounty + perStar × stars)`. The stars are the law's heat at arrest, if it has a response.
2. **Clear the record.** Dismiss responders and enforcers, set heat to 0, end resisting, and set the bounty to 0. Bounty and heat are cleared before the skip so hunters and wanted checks see a clean record.
3. **Confiscate** from the protagonist's and every companion's pack: stolen stacks if `confiscate.stolen`, weapons if `confiscate.weapons` (unequipped first). Then take `fine` if set. Confiscated goods are removed (§2).
4. **Move the party** to the release anchor, crossing maps through F's teleport. Companions and pets go with the protagonist and wait there; summons are dismissed (Phase 20.5 §9.1).
5. **Skip time** by `hours` with Phase 14's `skipTime`, so Phase 20's residents catch up on the release map.
6. **Progress loss (E, Q3).** For each full day served, applied once per day in order:
   - **Proficiencies:** each of the protagonist's proficiencies not listed in `loss.exempt` loses `proficiencyPerDay` of its progress toward its next level (Phase 17's `exp`).
   - **Level:** the protagonist's EXP above the current level's start loses `levelPerDay` of itself (Phase 9's `progression`).
   - **Limits.** Progress is lost, never a level: a character never drops below the start of its current level or proficiency level. This is an authored penalty, off at 0, so it stays clear of E's no-decay ruling (P17-Q2). Companions are not jailed and lose nothing.
7. Raise `jailed`, then `released`.

**Jailbreak** is authored: a jail map with a locked door and a trigger that runs `commit-crime { crimeId: 'jailbreak' }`. Serving a sentence never requires the player to sit in a cell.

**Without a jail,** "Go to jail" is hidden; paying or resisting remain, as with Skyrim's Orc strongholds.

### 7.7 Resisting, running, surrendering

- **Resisting sets `resisting` on the law:** the wanted state is `hostile` (§7.2) and members fight.
- **It ends three ways:**
  - **Escape:** no member of the law has seen any party member for `law.escapeMs`. The bounty stays.
  - **Surrender:** block, then interact with a law member (Phase 13 parley). A law member with no authored `hostileDialogueTreeId` uses the law's arrest tree as its hostile tree, so the player can still pay or go to jail.
  - **Clearing the bounty.**
- **Attacking an enforcer** during a confrontation is `resist` and, on a hit, `assault` as well, by the normal harm rule.

---

## 8. Heat and response (20.18B)

### 8.1 Data

```ts
interface ResponseDef {
  thresholds: number[];                 // heat points for stars 1..n; n ≤ 6, ascending
  tiers: ResponseTier[];                // one per star
  spawnRegions: { mapId: Id<'map'>; regionId: Id<'region'> }[];   // where waves may appear
  spawnMinHexes: number;                // default 12
  calls?: {                             // members call for backup in a fight (§8.4)
    callMs: number; cooldownMs: number; heat: number;     // default 10,000, 30,000, 2
    bark?: { sound: SoundRef; subtitle?: string };
  };
  music?: { assetId: Id<'asset'>; fadeMs: number };       // §8.8
}

interface ResponseTier {
  waves: { archetypeId: Id<'archetype'>; count: number }[];   // any faction's archetypes (§8.3)
  waveIntervalMs: number;
  maxAlive: number;                     // this faction's responders alive at once
  mode: 'arrest' | 'lethal';            // §8.6
  escapeMs: number;                     // unseen time to escape at this star
}
```

### 8.2 Heat and stars

- **Heat** is a number of points per faction with a response, held against the party. Stars are the thresholds it has passed, up to the tier count and the runtime cap (`set-max-stars`, Q7).
- **Raised by:**
  - a crime filed with a law whose faction has a response (`CrimeDef.heat`, scaled like bounty by `multipliers`);
  - a completed call for backup (§8.4);
  - harm against a responder, which is assault or murder against the law like any other.
- **Never lowered while seen.** Stars only fall by escaping (§8.5) or by authored actions.
- **Heat-only laws.** A law without `bounty` (the wanted-stars preset) turns crimes into heat alone. GTA keeps no debt after you escape.
- **Heat ≥ 1 makes the faction hostile** to the party through the wanted-state layer (§7.2). Its placed members join the chase.

### 8.3 Waves

**A wave spawns:**
- on reaching a new star;
- then every `waveIntervalMs`, while the faction's responders alive number fewer than the tier's `maxAlive`.

**Where:**
- **The spawn picker** chooses a cell in one of the faction's `spawnRegions` on the current map that is at least `spawnMinHexes` from every party member and out of their sight. At most 16 tries per wave, with the seeded RNG. With no such cell, the wave waits for the next interval.
- **Responders are always spawned out of sight,** as Cyberpunk 2.0 spawns police farther away. They path in from there.

**What:**
- **Any archetype, from any faction.** A district can escalate from gang members to police to an elite squad: the mod's JapanTown answers with Tyger Claws, then Claws and NCPD together, then MaxTac.
- **Spawned units carry a `responder` marker** naming the faction they answer for. Whatever their own faction, the wanted-state layer makes them hostile to the party while that faction's heat lasts.

### 8.4 Calls for backup (from the mods)

A faction with `response.calls` lets its members call for backup:

- **Who calls.** While a member is in a fight with a party member (Phase 16), the faction's first eligible member starts a call. Eligible means alive, not incapacitated, and not hit within the last 2 s. Only one member calls at a time per faction, and a new call waits for the faction's `cooldownMs` after the last one ended.
- **The call itself** is the same call as a witness report (§6.2): an icon, a bark, `callMs`, and interruption by death or incapacitation.
- **On completion,** the faction gains `calls.heat` points, so stars rise and stronger waves come.
- **Gang vs gang.** A gang with `calls` but no `law` gets the mod's behavior: fight Tyger Claws in their region, they call, their heat rises, more Claws arrive, and their standing (Phase 18) drops as you hurt them.

### 8.5 Escaping

| State | When | HUD |
| --- | --- | --- |
| **Seen** | A member of the faction (placed or responder) can see a party member | Stars lit |
| **Unseen** | None has for this tick | Stars gray; the escape timer runs |
| **Escaped** | Unseen for the current tier's `escapeMs` | Stars gone |

- **Seeing the party again resets the timer,** as the NCPD Prevention mod does.
- **On escape,** heat becomes 0, responders disengage (§8.7), and `heat-escaped` is raised. A bounty, if the law has one, stays.
- **Checks.** Every 0.5 s per pursuing faction, members within sight range of each party member are tested nearest first, at most 8 `canSee` calls.
- **Map changes.** Responders do not follow across maps, so going through a door means nobody sees you, and the timer runs. Coming back with heat left spawns new waves.

**Authored ways out** need no new mechanism; they are triggers:

| Model | Authored as |
| --- | --- |
| GTA's Pay 'n' Spray, Cyberpunk's stores and safe zones | `region-entered` → `clear-heat` |
| GTA's bribe stars | Pickup collected → `change-heat { stars: -1 }` |
| GTA's change of clothes | A wardrobe's `interacted`, given `heat { seen: false }` → `clear-heat` |
| The mod's "sleeping at your apartment escapes faster" | Rest at an anchor → `change-heat { stars: -2 }` |

### 8.6 Busted

**A tier in `arrest` mode means its responders fight to take you in.** The player's zero-health rule order (Phase 16 §6.1, with Phase 20.5 §7.2) gains one step:

1. The active encounter's `incapacitatePlayer` (unchanged).
2. **NEW: busted.** The hit that brought the protagonist to zero came from a member or responder of a faction whose current tier for the party is `arrest`. Guards fighting a resisting player under a law with no response are not an arrest: as in Oblivion and Skyrim, losing that fight is death.
3. A region's `incapacitatePlayer` (unchanged).
4. The protagonist's own `incapacitate` (unchanged).
5. Story Mode's party rule (unchanged).
6. Otherwise, die.

**Busted runs:**
1. The protagonist is incapacitated, and after 2 s the screen fades.
2. `serve-sentence` runs for that law, or, without a jail, its `fine` is taken and the protagonist stands where he fell at Phase 20.5's `party.recoverFraction`.
3. Raise `busted`.

Busted is decided by who struck the blow, so being downed by a gang while the police chase you in arrest mode is not an arrest. Authored encounters still come first.

**Lethal tiers** use the normal rules: death, Story Mode, or game over.

### 8.7 Responders

- **They are saved with the current map,** as spawned entities with their `responder` marker, so loading mid-chase restores the chase exactly.
- **They never travel.** Before `leaveMap()` captures a map, every responder on it is dismissed (§0.3 #7), as summons are.
- **Disengaging.** When the faction's heat reaches 0, responders stop fighting. Each despawns once no party member has seen it for 5 s.
- **Caps.** At most 24 responders alive across all factions.

### 8.8 Music

`response.music` plays while the faction has heat and the party is not in combat. In Phase 16's `Music` owner, the layers rank encounter, then combat, then **pursuit**, then map (amendment, §21). Each faction's music is optional; Cyberpunk has a mod that removes its police-chase music.

---

## 9. Property: theft and trespass (20.18A)

### 9.1 Ownership

```ts
interface ComponentData {
  owned?: { factionId: Id<'faction'> };   // NEW: set on placements through overrides (F §4.5)
}
```

- **Placements, not archetypes.** Ownership is set per placement, because the loaf in the bakery and the loaf in a field are the same archetype.
- **Owned pickups are never auto-collected** (§0.3 #2). Taking one needs an interaction, and the prompt reads "Steal" in red (Phase 11).
- **A faction, not a person.** A household or a shop is a small faction; a single owner can be modeled the same way.

### 9.2 Theft and stolen goods

**Taking an owned pickup** is theft by whoever takes it:
- **Value:** the item's `value` × quantity, in universal units (Phase 8 §5.1).
- **Bounty:** `round(value × valueFactor ÷ currency.baseValue)`, at least 1, in the law's currency.
- **Standing:** the crime's `standing`, lost with the owning faction.

**Stolen flag:**
- `InventoryStack.stolen?: true` marks the goods, witnessed or not (Q4).
- Stacks merge only with stacks of the same flag.
- Money from an owned currency pickup goes into the wallet, unflagged.
- Quest items are never flagged (lint, §15).

**Witnesses** for theft include the owning faction's members (§6.1).

### 9.3 Fences

- `ShopDef.fence?: boolean` (Phase 13). A fence buys stolen stacks.
- Every other shop leaves stolen stacks out of its sell list.
- The trade screen marks them.

### 9.4 Trespass

```ts
interface RegionDef {
  restricted?: {                          // NEW
    ownerFactionId: Id<'faction'>;
    hours?: { from: number; to: number }; // game hours, may wrap midnight; absent: always
    warnMs: number;                       // default 5,000
    warnBark?: { sound: SoundRef; subtitle?: string };
  };
}
```

**The warning:**
- **When it starts.** A party member is inside the region during its hours, and is seen by a member of the owner faction or of the place's law.
- **What happens.** The witness barks the warning, and a timer of `warnMs` starts. One timer runs per region.

**The crime:**
- **When.** At the end of the timer, a party member is still inside and still seen.
- **What is filed.** `trespass`, with that witness. Leaving the region cancels the timer.
- **Oblivion** gives 30 seconds. The default here is shorter; authors set it.

---

## 10. Disguises and hunters (20.18C)

### 10.1 Disguises (Fallout: New Vegas)

```ts
interface ItemDef { disguise?: { factionId: Id<'faction'> } }   // NEW: worn, the wearer passes as a member
interface ComponentData { seesDisguises?: boolean }              // NEW: officers
```

- **Passing as a member.** While a party member wears an equipped item with `disguise`, members of that faction treat it as one of their own: the observer's relation to the wearer is `ally`.
- **Where it sits.** Phase 18's resolver becomes: grudge, then **disguise**, then **wanted state** (§7.2), then standing band, then the runtime grid. The first layer with an answer wins.
- **Wanted state ignores a disguise:** law members do not confront or attack someone they take for a colleague.
- **Officers see through it.** Observers with `seesDisguises` skip the disguise and see the real standing and wanted state.
- **Crimes still count.** A crime committed in disguise is charged to real standing and real bounty; a fooled witness still reports it. In New Vegas too, actions taken in faction armor change your real reputation.
- **A personal grudge beats any disguise:** someone you just hit knows it was you.

### 10.2 Hunters (Skyrim's collectors, New Vegas's hit squads)

```ts
interface HunterDef {
  when: { bountyAtLeast?: number; bandAtMost?: string };   // this faction's bounty, or standing band
  group: { archetypeId: Id<'archetype'>; count: number }[];
  chancePerHour: number;                // 0..1
  where: 'outside-territory' | 'anywhere';
  dialogueId?: Id<'dialogue'>;          // a collector who talks first; absent: they attack
  payRate?: number;                     // the collector's demand, × bounty (Skyrim: 1.2)
}
```

**Rolling:**
- **When.** On each `game-hour-changed`, for each hunter whose condition holds and whose `where` matches the protagonist's cell, roll `chancePerHour` with the seeded RNG.
- **Time skips.** Inside a `skipTime` (rest, travel, jail), hunters roll once, when the skip ends, not once per hour skipped (amendment to Phase 14, §21).

**Spawning:**
- **Where.** A success spawns the group with the §8.3 spawn picker. On a map without spawn regions, the picker searches walkable cells 12–20 hexes away, out of sight, at most 16 tries.
- **What they are.** Hunters carry the `responder` marker, so they are saved and dismissed as responders are.

**A collector** opens its `dialogueId` through `start-dialogue`:
- "Pay" runs `pay-bounty { rate: payRate }`.
- "Refuse" runs Phase 13's `provoke` on the collector.

**Without a dialogue,** the hunters are hostile on spawn.

**At most one hunter group alive** at a time.

---

## 11. Vocabulary

```ts
// Actions
| { type: 'commit-crime'; crimeId: Id<'crime'>; victim?: EntityMatch; value?: number;
    witnessed: 'search' | 'filed' }                   // search: §6; filed: a frame-up, no witness needed
| { type: 'pay-bounty'; lawFactionId?: Id<'faction'>; rate?: number }
| { type: 'serve-sentence'; lawFactionId?: Id<'faction'> }
| { type: 'resist-arrest'; lawFactionId?: Id<'faction'> }
| { type: 'bribe-law'; lawFactionId?: Id<'faction'>; onPaid: Action[]; onRefused: Action[] }
| { type: 'change-heat'; factionId: Id<'faction'>; stars: number }   // ± stars; lowers to the lower threshold
| { type: 'clear-heat'; factionId?: Id<'faction'> }                  // all factions if omitted
| { type: 'clear-suspicion'; regionId?: Id<'region'> }               // the current map's region, or all; forgets pending crimes
| { type: 'set-max-stars'; factionId: Id<'faction'>; stars: number } // Q7
| { type: 'start-dialogue'; speaker: EntityMatch; dialogueId: Id<'dialogue'> }   // Phase 13's vocabulary

// Conditions
| { type: 'heat'; factionId: Id<'faction'>; comparator: Comparator; stars: number; seen?: boolean }
| { type: 'wanted-state'; lawFactionId: Id<'faction'>; state: 'clear' | 'confront' | 'hostile' }
| { type: 'can-pay-bounty'; lawFactionId?: Id<'faction'>; rate?: number }
| { type: 'in-territory'; factionId: Id<'faction'>; who: EntityMatch }
| { type: 'suspicion'; regionId: Id<'region'>; comparator: Comparator; value: number }   // the current map's region
// Bounty itself is read with Phase 12's `variable` condition on bounty_<faction>.

// Events
| { type: 'crime-committed'; crimeId?: Id<'crime'> }
| { type: 'crime-reported'; crimeId?: Id<'crime'>; lawFactionId?: Id<'faction'> }
| { type: 'heat-changed'; factionId?: Id<'faction'> }     // the event's number is the star count
| { type: 'heat-escaped'; factionId?: Id<'faction'> }
| { type: 'bounty-cleared'; lawFactionId?: Id<'faction'> }
| { type: 'busted' | 'jailed' | 'released'; lawFactionId?: Id<'faction'> }
| { type: 'call-completed'; factionId?: Id<'faction'> }   // alarm bells, sirens
| { type: 'identified'; regionId?: Id<'region'> }          // suspicion turned into filed crimes (§6.3)
```

## 12. The party (Phase 20.5)

- **Party crimes are the protagonist's** (§5.4). Only the protagonist is wanted, confronted and arrested; the arrest conversation is his, whoever the player controls.
- **During a confrontation** the party's companions and pets hold their stance at `passive` until it ends. Skyrim's followers attacking guards mid-arrest is the problem this avoids.
- **Busted beats Story Mode** (§8.6): an arrest is an authored outcome, like a knockout zone.
- **Jail moves the whole party;** companions' stolen goods are confiscated with the protagonist's (§7.6).
- **Escape counts any party member** being seen.

## 13. UI

**HUD (Phase 11):**
- **Stars,** one row per faction with heat, at most two rows, the higher first. Lit while seen, gray while unseen, with the escape timer as a thin bar.
- **Toasts:** a bounty added ("Bounty in Emberfall: +40"), a trespass warning, busted, released.
- **The "Steal" prompt** in red over owned pickups; stolen stacks marked in inventories and trade.
- **Call icons** over callers.
- **The suspicion meter** inside a watched region with suspicion above 0, with exposure filling above the threshold. Its label is authored ("Heat" by default, as E called it).

**Screens:**
- **Character screen:** a Bounties list, one line per law with a bounty, plus standing (Phase 18).
- **The arrest conversation** is a normal Phase 13 dialogue.

**Editor:**
- **Faction editor:**
  - Law, Response, Territory and Hunters tabs.
  - The five presets of §4.
  - A territory painter (maps and regions).
  - A tier table.
- **Crimes list** with the seeded defaults; the arrest tree and enforcer brain templates.
- **Region editor:** the `watch` settings, and a "Watch every crowd region" button.
- **Playtest overlay:** witnesses tested per act with their lines of sight, calls in progress, heat and escape timers, spawn picks, each watched region's suspicion, exposure and pending crimes.

## 14. Data model summary and save

| Addition | Where | Chunk |
| --- | --- | --- |
| `CrimeDef`, `Project.crimes` | F §4.5 | 20.18A |
| `FactionDef.territory`, `.law`; `JailDef` | F §4.5 | 20.18A |
| `bounty_<faction>` sugar | Phase 12 | 20.18A |
| `ComponentData.owned`; `InventoryStack.stolen`; owned pickups need interaction | F §4.5, Phase 8 | 20.18A |
| `RegionDef.restricted`; `RegionDef.watch`; `CrimeDef.suspicion` | F §4.5 | 20.18A |
| `ShopDef.fence`; `start-dialogue` | Phase 13 | 20.18A |
| `apprehend` brain behavior; enforcer brain swap | F §4.5 | 20.18A |
| `FactionDef.response`; `responder` marker | F §4.5 | 20.18B |
| Busted in the player's rule order; pursuit music layer | Phase 16 | 20.18B |
| `ItemDef.disguise`; `ComponentData.seesDisguises`; `FactionDef.hunters` | F §4.5, Phase 8 | 20.18C |
| The vocabulary of §11 | Phase 12's registry | A–C |

```ts
SaveState.crime: {                       // NEW
  heat: Record<Id<'faction'>, { points: number; maxStars: number; unseenMs: number; nextWaveAtTick: number }>;
  resisting: Id<'faction'>[];
  calls: { caller: EntityId; factionId: Id<'faction'>; crimeId?: Id<'crime'>; endsAtTick: number }[];   // ≤ 16
  watched: { mapId: Id<'map'>; regionId: Id<'region'>; suspicion: number; exposure: number;
             pending: { crimeId: Id<'crime'>; bounty: number; heat: number }[] }[];                  // ≤ 64; ≤ 8 pending each
  trespass: { regionKey: string; endsAtTick: number }[];                                               // ≤ 4
  bribeSpent: Id<'faction'>[];           // bribe refused since the last crime (§7.5)
  violentSinceClear: Id<'faction'>[];
}
```

**Where everything else is saved:**
- **Bounties** are Phase 12 variables.
- **Stolen flags** are on the stacks.
- **Responders and hunters** are spawned entities on the current map.
- **Enforcement** is the member's swapped brain, saved with the entity.

## 15. Validation and lint

**Errors:**
- `thresholds` not ascending.
- More than 6 stars.
- `tiers.length ≠ thresholds.length`.
- A crime with `kind` `assault` or `murder` and a `standing` value (§5.2).
- `killOnSightAt` < `confrontAt`.
- `bribe.maxBounty` < 0.
- `jail.release` naming a missing anchor.
- `dispatch.count` > 8.
- A region `restricted` by a faction that does not exist.
- `chancePerHour` outside 0..1.
- `watch.threshold` outside 0..100; `lingerMs` ≤ 0; `detectionRatio` < 0; `jail.loss` fractions outside 0..1.
- More than 4 `hunters` on one faction.

**Lint:**
- Two laws covering the same cell at the same priority.
- A law with no members placed anywhere.
- A response with no `spawnRegions`.
- An `arrest` tier on a faction with no jail and no fine (busted would cost nothing).
- An owned pickup holding a quest item.
- A `disguise` item for a faction with no members.
- A territory naming a region on a map it does not list.
- A watched region outside every law's territory.
- A crowd spawner's region that is not watched (a suggestion, not a warning).

## 16. Resource budgets

| Item | Budget |
| --- | --- |
| Witness search | ≤ 16 candidates per act (Phase 18's) |
| Calls in flight | ≤ 16 |
| Enforcers | ≤ 8 per law on the map |
| Responders and hunters | ≤ 24 alive in total; one hunter group |
| Escape checks | Per pursuing faction, ≤ 8 `canSee` per 0.5 s |
| Trespass checks | ≤ 8 `canSee` per 0.5 s, only while a party member is in a restricted region |
| Spawn picker | ≤ 16 tries per wave |
| Suspicion and exposure | One region lookup per party member per 0.5 s; ≤ 64 watched regions with suspicion above 0 |
| Law lookup | Territory index per map built at load: O(1) per cell |
| Save | Heat ≤ 32 factions; the lists above |

A bench variant has a five-star chase with 24 responders in a 60-entity fight, plus 2,000 crowd agents and an exposure meter filling, within F's 4 ms tick and with no new per-tick allocation.

## 17. Emberfall

The fixture gains, on top of Phase 20.5's:
- **The Watch,** a law faction with guards on Phase 20 patrols, a jail on the second test map, and a release anchor.
- **Villagers** as reporters, and a bakery faction owning loaves on its counter and a back room restricted from 20:00 to 6:00.
- **The market square,** a watched region over the village's crowd spawner.
- **A fence** among the shops.
- **A gang** with a region on the second map, a response of 3 stars with calls, and standing.
- **Spawn regions** on both maps.
- **Five project files,** one per preset (§4), each a copy of the fixture with that preset applied.

## 18. Build order

| Chunk | Contents | Seam |
| --- | --- | --- |
| **20.18A Law and bounty** | Crimes and detectors; territory; the shared witness search; calls; watched regions, suspicion and exposure; bounty variables and wanted state; the resolver layer; enforcers and `apprehend`; `start-dialogue`; the arrest tree and its actions; jail; ownership, theft, stolen flags, fences; trespass; party rules; tests | Single realm and bounty per hold play |
| **20.18B Heat and response** | Heat and stars; tiers, waves and the spawn picker; responders and dismissal; calls for backup; escape and gray stars; heat actions and conditions; busted; pursuit music; HUD stars; tests | Wanted stars plays; stars and reputation plays |
| **20.18C Disguises and hunters** | Disguises in the resolver; `seesDisguises`; hunters, collectors and hit squads; hourly rolls with the skip rule; tests | Reputation only gets its disguises and hit squads |

Each chunk passes F §9.6's gates.

## 19. Testing

### 19.1 ★ Signature tests

1. **★ Five presets** (A–C). Each preset's project plays its model's core loop:
   - **Single realm:**
     - A witnessed assault files 40.
     - A guard walks up, and paying clears the bounty.
     - A murder takes the bounty past 1,000, and guards attack on sight.
     - Surrendering by parley reopens the arrest tree.
     - Jail skips the sentence, confiscates stolen goods and releases the party at the anchor.
   - **Wanted stars:**
     - A crime brings a star, and waves spawn out of sight.
     - Breaking line of sight turns the stars gray, and being seen resets the timer.
     - A Pay 'n' Spray region clears the stars.
     - Being downed at 2 stars is busted: fine, confiscated weapons, jail.
     - At 6 stars, death is death.
   - **Bounty per hold:**
     - A bounty on one map does not exist on the other.
     - A bounty of 50 can be bribed and one of 500 cannot.
     - At 1,000+, a collector finds the party outside the hold and asks for 1.2 ×.
   - **Reputation only:**
     - Harm changes standing only.
     - The faction's uniform lets the party pass its guards, and an officer sees through it.
     - At the Hostile band, a hit squad arrives.
   - **Stars and reputation:**
     - Police heat reaches 5 stars and the elite tier is lethal.
     - In the gang's region, a member calls for backup and the gang's heat rises.
     - The gang's standing falls as its members are hurt.
2. **★ The interrupted call** (A).
   - A villager witnesses a theft and starts calling. Killing it before `callMs` files nothing for the theft.
   - The murder, seen by a second villager, is filed after that one's call completes.
   - Saving and loading mid-call keeps the timer.
3. **★ Busy streets** (A).
   - An unseen theft in the market square raises its suspicion by 10 and files nothing.
   - Two unseen assaults take it to 50, above the threshold, and the exposure meter starts.
   - Leaving the square makes exposure fall. Coming back after a game day finds suspicion lower.
   - Staying until exposure reaches 1 files all three pending crimes with the Watch: 80 for the assaults plus the theft's bounty, enforcers sent, `identified` raised.
   - With `detectionRatio` 0, the party is never identified.
   - Saving and loading keeps suspicion, exposure and pending crimes.
4. **★ Theft and trespass** (A).
   - Walking over an owned loaf does not take it; interacting does, and marks it stolen.
   - The theft is unwitnessed and the bakery is not watched, so it adds no bounty, but the loaf is still marked stolen.
   - The fence buys it, and the baker does not.
   - The back room warns at 20:00, files trespass when the timer runs out, and leaving first files nothing.
5. **★ The party** (A, B).
   - A companion's witnessed assault goes on the protagonist's bounty.
   - With Serana controlled, a guard confronts the hero, and the conversation is his.
   - Busted beats Story Mode.
   - Jail moves the party and confiscates from Serana's pack too.
   - Three days in jail with `loss` set cost the hero proficiency and level progress, never a level, and leave an exempt proficiency untouched.

### 19.2 Behavior tests

- Self-defense is never a crime; killing an NPC the law regards as hostile is not murder.
- Region-level law beats map-level law at equal priority.
- Calls: cooldown per caller; one caller per crime; incapacitated callers are interrupted.
- Suspicion: capped at 100; decays hourly, once per hour of a `skipTime`; at 0 the pending crimes are forgotten; the ninth pending crime drops the smallest; witnessed crimes add none.
- Paying or clearing the bounty with `set-variable` ends enforcement and pacifies members on the map.
- Bribe: refused once, it stays refused until the next crime; violent crimes hide it.
- Enforcers return to their current activity afterward.
- Escaping as a resisting player keeps the bounty.
- Responders are absent from the old map's delta after a map change, and present after a save and load on the same map.
- Hunters roll once for an 8-hour rest, not 8 times.
- A disguise is ignored by a member holding a grudge against the wearer.
- Validation and lint: one test per rule in §15.

### 19.3 Determinism, isolation, budgets

- Replays with crimes, calls, waves, busts and hunters reproduce identical state.
- `crime.ts`, `law.ts`, `response.ts` and `hunters.ts` live in `runtime`.
- The bench variant and zero-allocation gate (§16).

## 20. Decisions locked

- **Four dials:** standing (Phase 18), bounty (a variable per law), heat (a chase per faction with a response), and hunters. Games combine them; the editor's five presets reproduce E's five models.
- **Crimes are authored** (`CrimeDef`). Harm crimes reuse Phase 18's harm rule and change standing only through it.
- **Territory decides which law files a crime;** region beats map, then priority.
- **Witnessing is Phase 18's search, generalized.** Law members file at once; others call, and a call can be interrupted by killing or downing the caller. Unseen crimes on busy streets raise a watched region's suspicion, and lingering while it is high identifies the party and files them (E, Q1).
- **Bounty is the variable `bounty_<faction>`;** the law's wanted state follows every write, and hostility comes from that state through a resolver layer, not from grudges.
- **Arrests:**
  - **Enforcers** swap to an enforcer brain and start the arrest tree with `start-dialogue`.
  - **The choices:** pay, jail, bribe, persuade or resist.
  - **Jail** is a time skip with confiscation and a move to the release anchor. It can cost proficiency and level progress, never a level, with exempt proficiencies (E, Q3).
- **Heat and response:**
  - **Heat** gives stars; tiers spawn waves out of sight, with any archetype.
  - **Escaping** means staying unseen for the tier's time, and being seen resets it.
  - **Arrest tiers bust the player,** a step ahead of region knockouts and Story Mode.
- **Calls for backup** raise a faction's heat; gangs get the mods' reinforcement loop.
- **Theft and trespass:**
  - **Theft** needs ownership on placements; stolen goods are flagged and only fences buy them.
  - **Trespass** warns first.
- **Disguises** fool rank-and-file members but not officers; crimes in disguise still count.
- **Hunters** roll hourly, once per time skip.
- **Responders and hunters are saved** on the current map and dismissed before a map change.

## 21. Amendments this requires elsewhere

**Applied in this change** (design documents):

| Document | Change |
| --- | --- |
| `ROADMAP.md` | Phase 20.18 designed (v1), three chunks |
| `ROADMAP_GAP.md` | This phase's questions, closed in v2; gap G9 (NPC crime and gang wars) |
| `DECISIONS_LOG.md`, `PROGRESS.md`, `README.md` | D222, D223; status row; folder index |

**Outstanding**, to apply when the code lands:

| Document | Amendment | When |
| --- | --- | --- |
| F §4.5 | The additions of §14 | 20.18A–C |
| F §6.5 | Responders and hunters are dismissed before `leaveMap()` captures a map | 20.18B |
| Phase 8 R.5, §4.1 | `InventoryStack.stolen`, merging only with the same flag; owned pickups need interaction | 20.18A |
| Phase 11 | Stars, toasts, the "Steal" prompt, the Bounties list, call icons, the suspicion meter | 20.18A, 20.18B |
| Phase 12 | `bounty_<faction>` sugar; the vocabulary of §11 | 20.18A |
| Phase 13 | `start-dialogue`; `ShopDef.fence` and stolen stacks left out of other shops' sell lists; a law member with no authored `hostileDialogueTreeId` uses the arrest tree | 20.18A |
| Phase 14 | `game-hour-changed` raised inside a `skipTime` can be told apart, so hunters roll once per skip | 20.18C |
| Phase 16 §6.1, §5.6 | Busted as the player's step 2; a pursuit music layer between combat and map | 20.18B |
| Phases 9 and 17 | Jail's progress loss: character EXP above the current level's start, and proficiency `exp` except exempt ones; never a level | 20.18A |
| Phase 18 §7.4, §3.1 | The witness search takes a set of eligible factions; the resolver's order becomes grudge, disguise, wanted state, standing band, grid | 20.18A, 20.18C |
| Phase 19 | Report, call and warning barks through `speak`; `call-completed` for alarm emitters | 20.18A, 20.18B |
| Phase 20 §5.3, §8.7 | Enforcement as an interruption that returns to the current activity; crowd agents still witness nothing, and busy streets are watched regions (§6.3) | 20.18A |
| Phase 20.5 §6.6, §7.2 | Party crimes are the protagonist's; companions turn passive during a confrontation; busted precedes Story Mode | 20.18A, 20.18B |

## 22. Questions

All of v1's questions are answered (D223, §0.1).

| # | Question | Answer |
| --- | --- | --- |
| Q1 | Busy streets report unseen crimes? | **Yes, through suspicion:** unseen crimes raise a watched region's suspicion, and lingering while it is high identifies the party and files them. The ratio is authored, and 0 turns it off (§6.3). |
| Q2 | Disguises now? | **Yes** (§10.1). |
| Q3 | Jail costs progress? | **Yes: proficiency progress and level progress, each off at 0, with exempt proficiencies;** never a level (§7.6). |
| Q4 | Unseen theft marks goods stolen? | **Yes** (§9.2). |
| Q5 | Bounty fades? | **No.** |
| Q6 | NPC crime and gang wars? | **Later:** Phase 24 (D224). |
| Q7 | Raise the star cap in play? | **Yes,** `set-max-stars`. |

Nothing outstanding for E in this document.

---

## References

- Oblivion crime values and jail: UESP, *Oblivion:Crime* and *Oblivion:Jail* (en.uesp.net, app.uesp.net).
- Skyrim per-hold bounty, persuasion at ≤ 100, bounty collector at > 1,000 asking 1.2 ×: UESP, *Skyrim:Crime* and *Skyrim:Bounty Collector*.
- GTA San Andreas six-star wanted level, FBI at five, army at six; Pay 'n' Spray, bribes, clothes: gta.wiki, *Wanted Level in GTA San Andreas*; StrategyWiki.
- Fallout: New Vegas fame and infamy, disguises, officers seeing through them: The Vault Fallout Wiki, *Fallout: New Vegas reputations*; Steam community discussions.
- Cyberpunk 2077 2.0 heat, five stars, MaxTac, safe zones: cyberpunk.net, *What's coming in Update 2.0: Revamped Police*; game8.co guides.
- NCPD Prevention Police Enhancement: nexusmods.com/cyberpunk2077/mods/9863.
- Reinforcements – Gang vs Gang: cyberpunk2077.2game.info (third-party index of Nexus 24243; its summary is AI-generated and unverified). Reinforcements System: gamingbible.com report.
