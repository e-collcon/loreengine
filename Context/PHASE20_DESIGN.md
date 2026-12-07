# Phase 20 — Audio · Technical Design (v2)

*Numbered by D231 (G1), in build order. In Roadmap v0 numbering, and in decision-log entries before D231, this was Phase 19.*

**Status:** v2 — design (no code yet). Every open question answered (D215). Written on 6 Dec 2026 against *LoreEngine Foundation — Phases 1–5* (cited as **F**), the mixer in `packages/audio`, and the designs of Phases 6–19. Phase numbers follow the build order (D231); `ROADMAP_v0.md` calls this phase "Audio Playback" and numbers it 19.

**Depends on:**
- **F:** §6.9 feedback and presentation events, §6.10 the mixer, the animator's clip cues, regions.
- **Phase 11:** Options and player preferences, menus, the title screen.
- **Phase 14:** dialogue nodes and the runner.
- **Phase 16:** dawn, dusk, `is-night`.
- **Phase 17:** `interior` regions.
- **Phase 13:** the `Music` owner and its layers.

All of them are built before this phase.

**Blocks** (each has an audio need this phase prepares for; see §2):
- Phase 21: NPC schedules and crowds.
- Phase 22: companions.
- Phase 23: Crime & Bounty.
- Phase 26: traversal and mounts.
- Phase 27: weather.
- Phase 30: localization.
- Phase 36: mobile.

**Stage:** Stage 1 · **Effort:** Extra High. Roadmap v0 had High with one chunk, before the anticipation work in §2 and the memory problem in §0.3. · **Chunks:** two. 20A Playback core; 20B World audio.

### Revision history

| | Change | Why |
| --- | --- | --- |
| v2 | Q1–Q5 answered. Loudness is measured at import and evened out (§4.6). Footstep hearing range can scale with an authored proficiency or attribute, such as Perception (§6). Base music resumes within 2 minutes. Captions work like Half-Life 2's closed captions: one setting (off, subtitles, full captions), a caption box, speaker colors, sound captions in brackets, no repeats (§8). No intro-then-loop music. | E's answers, 6 Dec 2026 (§0.4) |
| v1 | First design. Mixer v2 with five buses, priority voices, positional sound, streamed music and a decoded-sound budget. Sound definitions with variation. Engine UI cues. Terrain footsteps from clip cues. Layered ambience with emitters and interior muffling. Region and night music in Phase 16's music owner. Dialogue voice, barks and subtitles. An audit of every phase's audio needs (§2). | E, 6 Dec 2026: "generate Phase 19 design… note everything that would require audio in the following phases… and anticipate them" |

---

## 0. Findings this design is built on

### 0.1 What the foundation already does

F absorbed most of Roadmap v0's Phase 19. Verified in `packages/audio/src/mixer.ts`, `render/src/feedback.ts` and `runtime/src/sim.ts`:

| Built | Where |
| --- | --- |
| Master, music and effects buses, set from `PlayerPrefs.volumes` | `mixer.ts` 57–113 |
| Suspended until the first user gesture, then resumed | `mixer.ts` 97–106 |
| Map preload: the map's music and every sound its archetypes' attacks and feedback use | `soundsForMap()`, `mixer.ts` 269–293 |
| An undecoded sound is skipped, never awaited | `mixer.ts` 143–151 |
| At most 24 voices; the oldest is stolen | `mixer.ts` 153–157 |
| `change-bgm` crossfades; a pending track starts once unlocked and decoded | `mixer.ts` 161–189 |
| `play-sfx` and `change-bgm` raise presentation events the feedback system plays | `sim.ts` 983–984; `feedback.ts` 127–131 |
| `FeedbackDef.sfx { assetId, volume }` plays on hits, deaths and attack windups | `feedback.ts` 109–169 |
| Animation clips carry cues, `{ frame, feedbackId }` for "footsteps, swooshes", raised by the animator | `schema/project.ts` 445; `animator.ts` 85–88 |
| A node count for the leak gate | `mixer.ts` 244–247 |

### 0.2 What nothing does yet

- **No position.** Every sound plays at the same volume everywhere on the map.
- **No variation.** Every hit plays the same file at the same pitch.
- **No priority.** A footstep can steal the boss's roar.
- **No ambience,** no positional sources such as a forge or a waterfall, and no indoor or outdoor difference.
- **No voice:** no dialogue lines, barks or subtitles.
- **No UI or system sounds:** menus, pickups, level-ups, quest jingles.
- **Music** changes only by map, combat and encounter; there is no region or night music.
- **Pausing** does not touch audio, and a hidden browser tab keeps playing.

### 0.3 Findings that change the design

| # | Verified | Consequence |
| --- | --- | --- |
| 1 | **Music is decoded whole.** `changeBgm` plays a buffer from `decodeAudioData` (`mixer.ts` 184). Decoded audio is 32-bit float per sample per channel: about 21 MB per minute of stereo at 44.1 kHz, so a 3-minute track is about 63 MB. Phase 13 preloads the map, combat and encounter tracks. | About 190 MB for three tracks: fine for Emberfall's test clip, not for a real game, and fatal on mobile (Phase 35). **Music and long ambience are streamed; only short sounds are decoded,** under a budget (§4.4). |
| 2 | Presentation randomness lives in the client (`feedback.ts` 99, "its randomness … particle"), never in the runtime. | Sound variation uses the client's random source, so audio can never change a replay (L1, L5). |
| 3 | Clip cues already exist and are raised as presentation `cue` events. | Footsteps need one more cue variant that picks its sound from the terrain underfoot (§6). No new channel. |
| 4 | Phase 13's `Music` is the only source of automatic music changes, with layers `map`, `combat` and `encounter`. | Region and night music are new **inputs** to that same owner, not a second music system (§7.4). |
| 5 | Phase 17's `interior` flag already changes cutaway, light, fast travel, weather and the area map. | Audio becomes one more reader: outdoor sound is muffled inside (§7.3). |
| 6 | **Cross-document inconsistency X2:** Phase 11 §9 lists `volumes: { master; music; sfx }` "reserved, no-op mixer", while F's `PlayerPrefs.volumes` is `{ master; music; effects }` and live (Phase 11 R.5). | Phase 11 is annotated to F's names (§18). This phase adds three more buses. |

### 0.4 E's decisions (6 Dec 2026, v1's open questions)

| Question | E's decision | What it means here |
| --- | --- | --- |
| Q1 Even out loudness at import | **Yes.** | §4.6 |
| Q2 Intro-then-loop music | **Not now.** | Loops baked into one file (§3). |
| Q3 Whose footsteps are heard | **Everyone within range. If cheap, tie the range to a skill such as Perception or Detection.** | Cheap: the client already reads the player's proficiency levels and attributes, so the range scales with one authored proficiency or attribute (§6). |
| Q4 Map music resumes after combat | **Yes, within 2 minutes.** | §7.4, unchanged. |
| Q5 Sound captions | **Yes, like Half-Life 2's closed captions.** | §8 |

---

## 1. Goal

At the end of this phase, sound sits in the world:
- A bandit's sword rings louder up close and to the left when he is on the left.
- Footsteps change with the ground underfoot.
- A forge hums near the smithy, and the forest has birds by day and crickets by night.
- Stepping into a tavern muffles the wind outside.

Music follows the map, then the district, then the night, under Phase 13's combat and boss music. Dialogue can be voiced and subtitled, NPCs can bark a line, and the menus, pickups, level-ups and quests each have an authored sound. Hours of music cost almost no memory. Every later phase that needs sound (crowds, companions, guards, mounts, weather, localized voice, phones) finds a seam ready for it (§2).

## 2. The audio audit: every phase's needs

E asked for every audio need in the roadmap, anticipated. **Built** means this phase builds it. **Seam** means this phase builds the mechanism, and the named phase only authors or toggles it.

### 2.1 Phases built before this one

| Phase | Audio need | Answer here |
| --- | --- | --- |
| F | Hits, deaths, windups; `play-sfx`; map music | Kept, and made positional (§5) |
| 6 Stats | Guard break; stamina running out | Feedback on their engine effects (§5.3); `combatFeedback` gains `guardBreak` |
| 7 Equipment | Glance and block sounds (`combatFeedback`) | Already feedback; made positional |
| 8 Items | Pick up, coins, equip, use an item | UI cues `item-pickup`, `coins`, `equip`, `use-item` (§5.4) |
| 9 Enemies | Growls, idle calls, death cries | Hurt and death feedback; idle calls are an intermittent **emitter** on the archetype (§7.2) |
| 10 Spells | Cast windup, impact, a projectile's hum in flight | Windup and impact feedback; **a projectile carries a looping emitter** (§7.2; amendment) |
| 11 Shell | Menus, the title screen, saving, Options | UI cues `menu-open`, `menu-close`, `hover`, `confirm`, `cancel`, `error`, `save`; `titleMusic`; Options gains three sliders and three toggles (§8) |
| 12 Variables | `fire-event` sounds | Authored with `play-sfx` |
| 14 Dialogue, shops | A line advancing; buying and selling; voiced lines; speaker blips | `dialogue-advance`, `shop-buy`, `shop-sell`; **dialogue voice and blips** (§7.5); captions (§8.1) |
| 15 Quests | Started, completed, failed | `quest-started`, `quest-completed`, `quest-failed`: stingers on the music bus (§4.2) |
| 16 Clock | Day and night | **Night music and night ambience**, crossfaded at dawn and dusk (§7.1, §7.4) |
| 17 World map | Travel, discovery, interiors | `travel`, `map-discovered`; **interior muffling** (§7.3) |
| 13 Combat | Combat music, boss music, knockouts | Streamed (§4.3); **world audio muffled while the player is knocked out** (§7.3) |
| 18 Proficiencies | Level-up | `proficiency-up` stinger |
| 19 Factions | Standing up and down; being seen | `standing-up`, `standing-down`, `witnessed` |

### 2.2 Phases after this one

| Phase | Audio need | Seam here | That phase does |
| --- | --- | --- | --- |
| 21 Schedules | The smithy's hammering only while the smith works | Emitters with `activeHours` and `set-sound-emitter` (§7.2) | Toggles emitters from schedule states |
| 21 Crowds | Market walla that grows with the crowd | **Ambience layers with intensity** (§7.1): layer `crowd` | Sets the `crowd` layer's intensity from agent density near the listener |
| 22 Companions | Barks in combat and travel; speaking up in other conversations | `speak` with subtitles and per-speaker cooldown; dialogue voice (§7.5) | Authors barks on companion events |
| 23 Crime & Bounty | Guards shouting; alarm bells | `speak`; positional `play-sfx { at }`; emitters | Authors the shouts and bells |
| 26 Traversal | Hooves, paws and boots; splashing; wings; cart wheels | Footstep **variants** per archetype and terrain (§6); emitters that follow a moving entity | Adds the `swim` and `fly` footstep cases and mount emitters |
| 27 Weather | Rain, wind, thunder, muffled indoors | Ambience layer `weather` with intensity; interior muffling applies to it (§7.1, §7.3) | Sets the layer and fires thunder one-shots in step with its lightning flash |
| 28 Economy | Trading sounds | UI cues `shop-buy` and `shop-sell` | Nothing new |
| 30 Localization | Voice in each language | All voice goes through `SoundDef` (§4.1), so one place swaps clips by locale | Adds per-locale clips to `SoundDef` |
| 33 Publishing | Audio is a game's largest asset type | Streaming by asset (§4.3) works as well from a URL as from local storage; the size lint (§11) | Hosts and serves audio |
| 35 Moderation | Uploaded audio is user content | — | Reviews it with other assets |
| 36 Mobile | Touch unlock; tab switching; less memory | Unlock on any gesture (F), suspend on a hidden tab (§4.5), budgets and voice caps as client settings (§13) | Lowers the client limits |

---

## 3. Non-goals

| Deferred | Owner |
| --- | --- |
| Occlusion by geometry (raycasts through walls and cliffs) | Not planned. Interiors use region muffling (§7.3), which costs nothing per frame. |
| 3D HRTF panning | Not planned. Stereo pan by screen position suits a fixed-angle hex view (§5.1). |
| Reverb and other effects per region | Not planned. A low-pass muffle is the only filter. |
| Dynamic or adaptive music (stems, layers that fade in with tension) | Not planned. Tracks switch whole, by Phase 13's layers. |
| Intro-then-loop music | Not built. Authors bake a track's loop into one file (Q2). |
| Transcoding audio on import | Not built. The import lint warns about uncompressed music (§11); Phase 33 may add transcoding. |
| A sound or music editor (waveforms, trimming) | Not planned. Authors bring finished files. |
| Text-to-speech | Not planned. |
| Per-material hit sounds (steel on plate versus steel on leather) | Not built. Hit feedback is per attack. |

## 4. The mixer, version 2 (20A)

### 4.1 Sound definitions

A raw asset id stays valid everywhere F uses one. A `SoundDef` adds what a game needs once it has more than a test map.

```ts
interface SoundDef {                       // Project.sounds — NEW, at most 1,024
  id: Id<'sound'>;
  name: string;
  clips: Id<'asset'>[];                    // 1..16; one at random, never the same twice in a row
  bus: 'effects' | 'ambience' | 'ui' | 'voice' | 'sting';
  volume: number;                          // 0..1
  pitchJitter: number;                     // 0..0.5: playback rate ± this fraction
  volumeJitter: number;                    // 0..0.5
  spatial: boolean;                        // positional when played at a place (§5)
  radius: { inner: number; outer: number };// hexes: full volume inside inner, silent beyond outer
  priority: number;                        // 0..255; higher survives voice stealing
  maxInstances: number;                    // copies playing at once; default 4
  minIntervalMs: number;                   // a restart within this is dropped; default 30
  caption?: { text: string; color?: string; lengthMs?: number; noRepeatMs?: number };   // §8.1
}

/** Everywhere a sound is chosen. The asset form is F's shape, kept as shorthand. */
type SoundRef = { soundId: Id<'sound'>; volume?: number } | { assetId: Id<'asset'>; volume: number };
```

`FeedbackDef.sfx` and `play-sfx` accept either form. A bare asset behaves as a one-clip sound on the effects bus: spatial, radius 2 to 20 hexes, priority 128, four instances, 30 ms interval.

### 4.2 Buses

```
master ─┬─ music ──── sting        (stingers duck the music track under them)
        ├─ effects                 (world one-shots and emitters)
        ├─ ambience ── outdoor     (beds and sprinkles; the outdoor sub-bus can be muffled, §7.3)
        ├─ ui                      (never muffled, never paused)
        └─ voice                   (ducks music and ambience while a line plays)
```

- **Volumes.** `PlayerPrefs.volumes` gains `ambience`, `ui` and `voice`, each defaulting to the old `effects` value when missing (§8).
- **Stingers** are short musical cues for level-ups and quest results. One plays on the `sting` bus and lowers the music track by 9 dB for its length.
- **Voice** lowers music and ambience by 6 dB while a line plays.

### 4.3 Music and long ambience are streamed

- **When to stream.** Assets longer than 20 seconds, judged by `AssetRef.durationMs`, are never decoded. They play through a media element feeding the mixer: `HTMLAudioElement` into `MediaElementAudioSourceNode` into the bus. Crossfades work exactly as now, on the gain nodes.
- **Cost.** Streaming keeps memory near the compressed file size instead of the decoded size.
- **Where the audio comes from.** The client hands the element an object URL of the stored blob. Phase 33 can hand it a network URL instead.
- **At most four streams:** music now and music fading, and ambience now and ambience fading.
- **The gap risk, stated rather than assumed.** Whether a media element loops one file without an audible gap differs by browser. 20A's browser check measures it on every supported browser. Where a loop gaps, a track under 60 seconds falls back to a decoded buffer, which loops without a gap.

### 4.4 Short sounds are decoded under a budget

- **Budget:** decoded buffers stay under **32 MB**, a client setting.
- **What stays.** The sounds the current map needs (`soundsForMap`, extended in §11) are pinned. Everything else is evicted least-recently-used.
- **Skipped, not awaited.** A sound evicted and played again is skipped once and reloaded, exactly F's rule for undecoded sounds.

### 4.5 Voices, priority, pausing

- **Pools:**
  - world: 24 voices, one-shots and emitters;
  - UI: 4;
  - voice: 2;
  - music and ambience beds: the streams of §4.3.

  World sounds can never take a UI or voice slot.
- **Stealing.** In a full pool, the lowest priority goes first, then the farthest from the listener, then the oldest. A new sound that ranks below everything playing is not started.
- **Per-sound limits:** `maxInstances` and `minIntervalMs` drop the excess before stealing is considered. Ten arrows landing in one tick play as four.
- **Pause and menus:**
  - when the client pauses or a menu opens, world buses (`effects`, `ambience`, `voice`) fall to −18 dB over 200 ms, and return when it closes;
  - `music` and `ui` continue.
- **A hidden tab** suspends the audio context; it resumes when the tab is visible again.

### 4.6 Loudness, evened out at import (E, Q1)

- **Measuring.** When an audio asset is imported, the editor decodes it once offline and measures its integrated loudness: K-weighted and gated, per ITU-R BS.1770. That is two biquad filters and a gated mean square. The result is stored on the asset: `AssetRef.loudness` (LUFS, new optional field).
- **Applying.** The mixer gives every sound and stream a normalization gain of `settings.audio.loudnessTarget − loudness`, clamped to ±12 dB, before the sound's own `volume`.
  - `loudnessTarget` defaults to −18 LUFS.
  - A quiet footstep recording and a loud explosion recording now start level; `volume` and the bus sliders are left for artistic balance.
- **Assets imported before this phase** have no measurement and get no correction. The editor offers "Measure loudness" over all of them at once.

---

## 5. Sound in the world (20A)

### 5.1 The listener

The listener is the player entity, or the camera target when there is no player, as in the editor's playtest without one.

- **Distance** is 3D in hexes, height included, so a sound on a plateau overhead is a little farther.
- **Attenuation:** full volume inside `inner`, then down to silence at `outer` along `(1 − t)²`, where t runs from 0 at `inner` to 1 at `outer`.
- **Panning** is stereo, by the source's horizontal screen offset from the listener, clamped to ±0.8 so nothing is fully one-sided.
- **Updates.** Gain and pan are updated once per frame for playing spatial voices, at most 24.
- **Culling.** A spatial sound beyond `outer` at the moment it would start is not started, and counts as culled in the debug overlay.

### 5.2 Where positional sounds come from

| Source | Position |
| --- | --- |
| Feedback (`hurt`, `death`, `attack-hit`, windups, `cue`) | The entity the event names, read from the view at that frame |
| `play-sfx { at }` (new optional `at: EntityMatch`) | Each matched entity, at most 8 per action |
| Emitters (§7.2) | The emitter's entity, every frame while it plays |
| Footsteps (§6) | The stepping entity |
| `play-sfx` with no `at` | Non-spatial, as in F |

### 5.3 New combat feedback

`ProjectSettings.combatFeedback` (Phase 7 R.7) gains `guardBreak?: Id<'feedback'>`, played on the guard-break engine effect (Phase 6 R.4).

### 5.4 UI and system cues

Engine systems raise **named cues**; the project maps each to a sound. The list is engine-owned, because the systems that raise the cues are engine code. The sounds are authored.

```ts
ProjectSettings.uiSounds: Partial<Record<UiCue, SoundRef>>   // NEW

type UiCue =
  | 'menu-open' | 'menu-close' | 'hover' | 'confirm' | 'cancel' | 'error' | 'save'      // Phase 11
  | 'item-pickup' | 'coins' | 'equip' | 'use-item'                                      // Phase 8
  | 'dialogue-advance' | 'shop-buy' | 'shop-sell'                                       // Phase 14
  | 'quest-started' | 'quest-completed' | 'quest-failed'                                // Phase 15
  | 'travel' | 'map-discovered'                                                         // Phase 17
  | 'level-up' | 'proficiency-up'                                                       // Phases 9, 18
  | 'standing-up' | 'standing-down' | 'witnessed';                                      // Phase 19
```

- **How they are raised:** each owning phase raises a presentation event, `ui-cue`, with the cue's name. Phases 8–19 are built before this one, so 20A adds the raise in each owner: one line per cue, listed in §18.
- **Unmapped cues** are silent.
- **Bus defaults:** quest, level-up and proficiency cues default to the `sting` bus; the rest to `ui`.

---

## 6. Footsteps from the ground (20A)

Clip cues gain one variant:

```ts
// ClipDef.cues (F), additive
| { frame: number; footstep: true }       // the sound comes from the ground under the entity
```

The animator already raises a `cue` when a clip enters a frame. A footstep cue is resolved by the client:

```
TerrainDef.footsteps?: Record<string, SoundRef>     // NEW: 'default', plus variants
ComponentData.footsteps?: { variant: string }       // NEW: 'boots' (default), 'hooves', 'paws'…

sound = terrain.footsteps[entity.variant] ?? terrain.footsteps.default ?? settings.defaultFootstep
```

- **Who is heard (E, Q3):** everyone within the player's **hearing range**, at most 6 footsteps playing at once, nearest first, at priority 16, the lowest. A crowd of feet never crowds out a sword.
- **The hearing range** is authored, and can grow with a skill:

  ```ts
  ProjectSettings.hearing: {                         // NEW
    baseHexes: number;                               // default 8
    maxHexes: number;                                // default 20
    scaling?: {
      by: { proficiencyId: Id<'proficiency'> } | { attributeId: Id<'attribute'> };   // Perception, Detection…
      hexesPerPoint: number;                         // + this many hexes per level or attribute point
    };
  }
  range = clamp(baseHexes + points × hexesPerPoint, 0, maxHexes)
  ```

  - **Where the points come from.** The client reads the player's level in a Phase 18 proficiency, or the player's effective attribute from Phase 6, from the same view the Character screen uses. That is one lookup per frame, so it is cheap.
  - **Attenuation.** A footstep fades from full at 1 hex to silence at the edge of the range, so a perceptive player hears distant steps faintly rather than loudly.
  - **Effect on play.** It changes what the player hears and nothing in the simulation. An enemy's footsteps are information, never a mechanic.
- **Airborne entities** are silent, which covers scripted jumps.
- **Phase 26** adds swimming and flying as variants keyed by movement mode, and mounts by their own variant. No new mechanism.

---

## 7. World audio (20B)

### 7.1 Ambience: beds, sprinkles and layers

```ts
interface AmbienceDef {                    // Project.ambiences — NEW, at most 128
  id: Id<'ambience'>;
  name: string;
  bed?: Id<'asset'>;                       // a looping track, streamed
  bedNight?: Id<'asset'>;                  // between dusk and dawn (Phase 16), crossfaded at each
  sprinkles?: {                            // at most 8: birds, distant dogs, a creaking sign
    sound: SoundRef;
    everyMs: [number, number];             // a random wait between plays
    around: number;                        // hexes: played at a random point this far from the listener
  }[];
  volume: number;
}

MapDef.ambienceId?: Id<'ambience'>;        // NEW
RegionDef.ambienceId?: Id<'ambience'>;     // NEW: replaces the map's while the listener stands inside
```

**One `Ambience` owner in the client mixes named layers.** Each layer is an `AmbienceDef` plus an intensity from 0 to 1:

| Layer | Set by | Intensity |
| --- | --- | --- |
| `place` | This phase: the listener's region's ambience, otherwise the map's, crossfaded over 1.5 s on region change | Always 1 |
| `crowd` | **Phase 21** | Agent density near the listener |
| `weather` | **Phase 27** | Storm strength |

Layers are a small fixed table. A later phase sets a layer; it never adds a second ambience system. Sprinkles are spatial one-shots, so they pan and attenuate like any other.

### 7.2 Emitters: places and things that sound

```ts
ComponentData.soundEmitter?: {             // NEW, on any archetype or placement
  sound: SoundRef;
  mode: 'loop' | { everyMs: [number, number] };   // a forge's roar, or a wolf's occasional howl
  activeHours?: [number, number];          // Phase 16 hours; silent outside them
  enabled: boolean;                        // default true; toggled by set-sound-emitter
}

| { type: 'set-sound-emitter'; target: EntityMatch; enabled: boolean }   // NEW action
```

- **Position.** An emitter plays at its entity's position and follows it as it moves. That covers a cart's wheels (Phase 26) and a projectile's hum (Phase 10).
- **Distance.** It starts when the listener comes within its sound's `outer` radius and stops beyond it.
- **Cost.** A looping emitter holds one world voice while in range. A world with 200 waterfalls costs only the few near the player.
- **State.** `enabled` is saved like any component change (F §5.10). The playing itself is presentation and is never saved.

### 7.3 Inside and outside, and being knocked out

**Interiors** (Phase 17's `interior` regions). While the listener stands in an interior region, two things are muffled with a 1,200 Hz low-pass and −10 dB, ramped over 300 ms:
- the **outdoor** ambience sub-bus, which carries the map's `place` layer, the `weather` layer and sprinkles;
- emitters standing outside interior regions.

While the listener is outside, emitters that stand inside an interior region are muffled the same way. That is a tavern's fire heard from the street. An emitter's inside or outside is decided by its cell when it starts.

Phase 17's interior table gains the row "Audio: muffles outdoor sound" (§18).

**Knockouts.** While the player is incapacitated (Phase 13), the world buses take the same low-pass and −6 dB, and lift as they stand up. Being knocked out sounds like being knocked out.

### 7.4 Music by region and by night

Phase 13's `Music` stays the only owner of automatic music. It gains two inputs.

```ts
MapDef.bgmNight?: Id<'asset'>;                          // NEW: played between dusk and dawn
RegionDef.music?: { assetId: Id<'asset'>; night?: Id<'asset'>; fadeMs: number };   // NEW
```

**The base track** is the music of the innermost region holding the listener, meaning the first in authored order, or else the map's, with the night version between dusk and dawn.

**Layer changes:**

| Transition | If | Change |
| --- | --- | --- |
| Region entered or left; dusk or dawn | The layer is `map` | Crossfade to the new base track |
| The same | The layer is `combat` or `encounter` | Remembered; played when the layer returns to `map` |
| Any return to `map` | — | Plays the current base track |

The combat and encounter rows of Phase 13 §5.6 are unchanged; this is one more column of inputs to the same table.

**Resuming.** A base track that was interrupted by combat or an encounter resumes where it left off, if it was interrupted less than 2 minutes ago; otherwise it starts over. Combat and encounter tracks always start from the beginning (Q4).

**`titleMusic?`** on `ProjectSettings` plays on Phase 11's title and load screens.

### 7.5 Voice

**Dialogue lines** (Phase 14):
```ts
DialogueNode.voice?: SoundRef               // NEW: a voiced line, on the voice bus, non-spatial
ComponentData.voice?: {                     // NEW: how a character sounds and is captioned
  blip?: SoundRef;                          //   a short "hm" when a node has no voice line
  captionName?: string;                     //   default: the archetype's name
  captionColor?: string;                    //   '#rrggbb'; default white
}
```
- A voiced line starts when its node shows and stops when the player advances.
- Music and ambience duck under it (§4.2).
- The dialogue window already shows the node's text, so it gets no caption.

**Barks** (companions, guards, enemies):
```ts
| { type: 'speak'; who: EntityMatch; sound: SoundRef; subtitle?: string; cooldownMs: number }   // NEW action
```
- The line plays positionally from the speaker, on the voice bus.
- Its `subtitle` goes to the caption box (§8) as "Name: text" in the speaker's color, whether or not the speaker is on screen.
- A per-speaker cooldown stops a guard from shouting every tick.
- The voice pool of 2 means a third line waits for neither: it is dropped, and its caption still shows.

**Localization (Phase 30).** All voice goes through `SoundRef`. Phase 30 swaps a `SoundDef`'s clips by locale in one place.

---

## 8. Captions and player options (20A, in Phase 11's Options)

### 8.1 Captions, as Half-Life 2 does them (E, Q5)

```ts
PlayerPrefs.volumes: { master; music; effects; ambience; ui; voice }   // three added, defaulting to effects
PlayerPrefs.audio: {                                                   // NEW
  captions: 'off' | 'subtitles' | 'closed-captions';   // default 'subtitles'
  mono: boolean;                                       // default false: a channel merge at the master bus
}

SoundDef.caption?: {                       // NEW shape (replaces the plain string)
  text: string;                            // 'Alarm bell'; shown in brackets as [Alarm bell]
  color?: string;                          // '#rrggbb'; default a neutral gray
  lengthMs?: number;                       // how long it shows; default the clip's length
  noRepeatMs?: number;                     // the same caption again within this is not shown; default 2000
}
```

**One setting, three levels,** like Half-Life 2's closed captions and subtitles:
- **`off`:** nothing.
- **`subtitles`:** speech only. `speak` lines show as "Name: text" in the speaker's color.
- **`closed-captions`:** speech, plus every sound that has a caption, as "[Alarm bell]" in the caption's color.

**The caption box:**
- **Place:** bottom center of the screen, over the HUD but under menus, on a translucent panel.
- **Lines:** at most 4. A new line pushes the oldest out.
- **How long a line stays:** its sound's length, or `lengthMs`, plus 0.5 s of linger.
- **No repeats:** the same caption text within its `noRepeatMs` is not added again, so ten arrows make one "[Arrow impact]".
- **Only sounds that play:** a sound culled for distance gets no caption. A sound that started and was later stolen keeps its caption to the end.
- **Authoring:** a caption is written once on the `SoundDef`. Authors caption only what matters, such as alarms, roars, footsteps behind you and a door unlocking, as Half-Life 2 did.

---

## 9. Data model summary

| Addition | Where | Chunk |
| --- | --- | --- |
| `SoundDef`, `Project.sounds`; `SoundRef` in `FeedbackDef.sfx` and `play-sfx`; `play-sfx.at` | F §4.5 | 20A |
| `ProjectSettings.uiSounds`, `defaultFootstep`, `titleMusic`; `combatFeedback.guardBreak` | F §4.5, Phase 7 | 20A, 20B |
| `ClipDef.cues` footstep variant; `TerrainDef.footsteps`; `ComponentData.footsteps` | F §4.5 | 20A |
| `AmbienceDef`, `Project.ambiences`; `MapDef.ambienceId`, `bgmNight`; `RegionDef.ambienceId`, `music` | F §4.5 | 20B |
| `ComponentData.soundEmitter`; `set-sound-emitter` | F §4.5 | 20B |
| `DialogueNode.voice`; `ComponentData.voice`; `speak` | Phase 14; F §4.5 | 20B |
| `PlayerPrefs.volumes` (three more), `PlayerPrefs.audio`; `SoundDef.caption` | F prefs; F §4.5 | 20A |
| `AssetRef.loudness`; `ProjectSettings.audio.loudnessTarget` | F §4.5 | 20A |
| `ProjectSettings.hearing` | F §4.5 | 20A |

All are minor, additive schema revisions (L3), behind the E-gated hot file (L4). **Nothing is saved except emitter `enabled`.** Audio is presentation. Phase 13's saved music layer already covers the music.

## 10. Never in the simulation

- **Presentation only.** Every rule in this phase lives in `audio` and `render`, or in the client, except two things: `set-sound-emitter` and `speak` are runtime actions that raise presentation events, and `soundEmitter.enabled` is component state.
- **Random choices** (clip, pitch, sprinkle timing and place) use the client's random source.
- **Audio state is never read by the runtime.** A replay with audio on and one with it off produce the same state hash (§16.1).

## 11. Validation and lint

**Errors:**
- A `SoundDef` with no clips, or more than 16.
- A clip that is not an audio asset.
- `inner` > `outer`.
- Jitters outside 0..0.5; volume outside 0..1.
- Caps: 1,024 sounds, 128 ambiences, 8 sprinkles per ambience.
- `everyMs` with min > max.
- `activeHours` outside 0..23.
- A `uiSounds` key that is not a known cue.
- A `bgmNight` or region music that is not audio.
- A caption or speaker color that is not `#rrggbb`; caption `text` empty.
- `hearing`: `baseHexes` < 0, `maxHexes` < `baseHexes`, a `scaling` source that does not exist, `hexesPerPoint` < 0.
- `loudnessTarget` outside −40..−6 LUFS.

**Lint warnings:**
- Music or ambience over 20 seconds stored as uncompressed WAV, or any audio asset over 10 MB. Compressed formats keep a game small.
- A `SoundDef` never referenced.
- A footstep cue on a clip whose archetype stands on terrains with no footsteps and no project default.
- A region ambience or music on a region nobody can enter.
- An audio asset with no `loudness` measurement (offers "Measure loudness").

**Preload.** `soundsForMap` (F) gains:
- the map's `SoundDef` clips from feedback, emitters, footsteps of its terrains, sprinkles, `play-sfx` in its triggers;
- Phase 13's combat and encounter tracks, as stream handles only;
- the map's and its regions' music and ambience beds, as stream handles.

## 12. UI

**Editor:**
- **Sounds database:** clips with a play button each, a "play as the game would" button with jitter, radius rings shown in the canvas when selected, priority and limits.
- **Ambiences database:** bed, night bed, sprinkles, an audition with a day and night toggle.
- **Map and region inspectors:** ambience, music and night music pickers.
- **Terrain form:** footsteps per variant.
- **Archetype:** footstep variant, emitter, voice blip.
- **Project settings:** UI sounds, as one table with a row per cue, default footstep, title music.
- **Dialogue editor:** a voice field per node with a play button.
- **Emitter placements** draw their radius in the map canvas.

**Playtest audio overlay:** active voices by pool, culled and skipped counts, decoded megabytes against the budget, live streams, and emitter radii on the map.

**Player:**
- Options gains the three volume sliders, the captions setting (off, subtitles, closed captions) and mono.
- The caption box of §8.1.

**Editor additions for v2:**
- Each sound's caption fields with a live preview of the box.
- Speaker caption name and color on the archetype's `voice` section.
- The hearing settings with a range preview ring around the player in playtest.
- Measured loudness shown on each audio asset.

## 13. Resource budgets

| Item | Budget | Notes |
| --- | --- | --- |
| Decoded sounds | 32 MB, LRU, the current map pinned | Client setting; Phase 36 lowers it |
| Streams | 4 | Two music, two ambience |
| Voices | World 24, UI 4, voice 2 | F's 24, kept; client settings |
| Per frame | Gain and pan for ≤ 24 spatial voices; emitter range checks with the spatial hash | No allocation per frame; voice objects pooled |
| Emitters | Checked in range by the spatial hash, at most 64 in range considered per frame | Nearest first |
| Footsteps | 6 playing; 8 hexes | Lowest priority |
| Audio nodes | Counted by F's `nodeCount`; the leak gate (100 map loads) returns to baseline | — |

The mixer's per-frame work must stay under 0.3 ms on the 300-entity bench with 24 voices and 20 emitters in range.

## 14. Emberfall

A fixture exercising every rule:
- **Sounds:** a three-clip sword `SoundDef` with jitter.
- **Footsteps:** grass and stone, plus a `hooves` variant on a test goat.
- **Emitters:** a looping forge emitter with `activeHours` 8–18, and an intermittent wolf howl.
- **Ambience:** a meadow ambience with a night bed and two sprinkles, and a tavern interior region with its own ambience.
- **Music:** a village district with region music and night music.
- **Voice:** a voiced dialogue node, and a guard who barks with `speak`.
- **UI:** every UI cue mapped to a tone.
- **Hearing:** a Perception proficiency, trained by script, scales hearing by 0.5 hexes per level (base 8, max 20).
- **Captions:** captions on the alarm bell, the wolf howl and the guard's bark, with the guard's speaker color.

Test audio is generated tones and noise, so the fixture ships no licensed audio. The memory test of §16.1 uses a long generated track to stand in for music.

## 15. Build order

| Chunk | Contents | Seam |
| --- | --- | --- |
| **20A Playback core** | `SoundDef` and `SoundRef`; buses and preferences; pools, priority, limits; positional voices and the listener; streaming and the decoded budget; loudness measured at import and applied; pause, menus, hidden tab; `play-sfx { at }`; UI cues and their raises in Phases 8–19; footsteps and the hearing range; the caption box and modes; `guardBreak`; the Sounds database; the audio overlay; Options; tests | Every existing sound gets better at once; nothing needs new content to work |
| **20B World audio** | Ambience defs and layers; emitters and `set-sound-emitter`; interior and knockout muffling; region and night music in Phase 13's `Music`; `titleMusic`; dialogue voice, the `voice` component, `speak` and its captions; the remaining editor forms; Emberfall's audio; tests | Builds on 20A's buses, pools and streaming |

## 16. Testing

All mixer tests use the fake `AudioContextLike` F's tests already use. A short browser check covers streaming and looping on each supported browser (§4.3).

### 16.1 ★ Signature tests

1. **★ Memory holds** (20A). A map with three 3-minute generated tracks and 200 short sounds:
   - decoded memory stays under 32 MB;
   - no track over 20 s is ever passed to `decodeAudioData`;
   - 100 map loads and unloads return audio nodes and streams to baseline.
2. **★ Sound has a place** (20A).
   - A sword hit at 1, 10 and 25 hexes plays at the gains of §5.1, and is culled at 25 with `outer` 20.
   - A sound left of the player pans left.
   - The footsteps of a goat on stone use the `hooves` clip.
   - With Perception 0 the player hears footsteps out to 8 hexes; at Perception 10, out to 13; never beyond 20.
   - With 24 world voices busy, a priority-200 roar steals a footstep and a priority-10 sound is not started.
3. **★ Never in the simulation** (20A, 20B). An Emberfall replay with audio on, with audio off, and with every jitter at its maximum produces the same runtime state hash on every tick.
4. **★ The world sounds right** (20B).
   - Walking into the tavern muffles the meadow bed and the wolf, starts the tavern ambience, and swaps the village music for the tavern's.
   - At dusk the meadow bed crossfades to its night bed.
   - The forge falls silent at 18:00.
   - A fight interrupts the village music; it resumes where it left off after `combat-ended` within 2 minutes.
   - A voiced line ducks music by 6 dB and stops when the player advances.
5. **★ Captions like Half-Life 2** (20A, 20B).
   - In `subtitles` mode the guard's bark shows as "Guard: Halt!" in his color, and the alarm bell shows nothing.
   - In `closed-captions` mode the bell also shows "[Alarm bell]".
   - Ten arrow impacts in one second show one "[Arrow impact]".
   - A fifth line pushes out the oldest.
   - A culled sound shows nothing.

### 16.2 Behavior tests

- **Variation:** clips never repeat back to back; jitter stays in range.
- **Limits:** `maxInstances` and `minIntervalMs`; the UI and voice pools cannot be taken by world sounds.
- **Pausing:** menus duck the world buses and restore them; a hidden tab suspends the context and resumes it.
- **Shorthand:** the bare-asset form of `SoundRef` behaves as specified.
- **Footsteps:** the 6-voice and 8-hex limits; airborne entities are silent; a terrain without footsteps falls back to the project default.
- **Emitters:** in and out of range; intermittent timing within `everyMs`; `set-sound-emitter` survives a save.
- **Ambience:** region over map; layer intensity scales volume (tested by setting `crowd` and `weather` directly).
- **Barks:** a `speak` cooldown per speaker; a third simultaneous line is dropped but its subtitle shows.
- **Captions:** each mode of §8.1; linger and `lengthMs`; `noRepeatMs`; a dropped bark still captioned; dialogue-window lines not captioned.
- **Mono** behaves as §8.1 says.
- **Loudness:** a −30 LUFS and a −10 LUFS test tone play at the same level after normalization; the ±12 dB clamp holds; an unmeasured asset gets no correction.
- **Hearing:** an attribute-scaled range reads Phase 6's effective attribute; a missing scaling source fails validation.
- **Preload:** the extended set of §11.
- **Validation and lint:** one test per rule in §11.

### 16.3 Reader manifest

Every field in §9 gets a reader and a test id, `20A.*` or `20B.*`, in `schema/src/readers.ts`. As examples:
- `SoundDef.priority` → `audio/mixer`, `20A.mixer.priority`;
- `AmbienceDef.sprinkles` → `audio/ambience`, `20B.ambience.sprinkles`;
- `RegionDef.music` → `runtime/music`, `20B.music.region`.

## 17. Decisions locked

- Audio stays presentation: the runtime only raises events and holds emitter `enabled`; randomness is the client's.
- Music and any asset over 20 seconds stream; short sounds are decoded under a 32 MB budget with the current map pinned.
- Five buses under master: music (with a sting sub-bus), effects, ambience (with an outdoor sub-bus), ui, voice.
- Voices come in pools (world 24, UI 4, voice 2) and are stolen by priority, distance, then age.
- Sound is positional by default: listener at the player, quadratic falloff, stereo pan, culling beyond `outer`.
- `SoundDef` adds variation, limits and captions; a bare asset id stays valid shorthand.
- UI and system sounds are engine-named cues mapped by the project.
- Footsteps come from clip cues and the terrain underfoot, by variant.
- Ambience is one owner with named layers (`place` now; `crowd` and `weather` later).
- Emitters are a component that follows its entity.
- Interiors and knockouts muffle with one low-pass.
- Region and night music are inputs to Phase 13's `Music`; base tracks resume within 2 minutes.
- Voice: dialogue lines, speaker blips, `speak` barks.
- Captions follow Half-Life 2: one setting (off, subtitles, closed captions; default subtitles), a bottom-center box of up to 4 lines, speaker colors, bracketed sound captions, no repeats within a window, captions only for sounds that play.
- Loudness is measured at import (BS.1770) and evened out to a project target, ±12 dB at most.
- Footsteps are heard out to a hearing range that can scale with an authored proficiency or attribute, capped. No intro-then-loop music.

## 18. Amendments this requires elsewhere

**Applied in this change** (design documents):

| Document | Section | Change |
| --- | --- | --- |
| Phase 11 | §9 `UserPreferences` | Annotated: the volumes are F's `{ master, music, effects }` and live (R.5); Phase 20 adds `ambience`, `ui`, `voice` and the audio toggles. Resolves X2. |
| Phase 17 | §2.2 table | A row: "Audio — muffles outdoor sound while the listener is inside (Phase 19 §7.3)". |
| Phase 13 | §5.6 | A note: region and night music become inputs to `Music` (Phase 20 §7.4). |
| `ROADMAP.md` | Phase 20 row | Designed, v1; effort Extra High, two chunks. |
| `ROADMAP_GAP.md` | Phase 20; X2 | This phase's questions; X2 resolved. |
| `DECISIONS_LOG.md`, `PROGRESS.md`, `README.md` | — | D214 (v1) and D215 (v2); status row; folder index. |

**Outstanding**, to apply when the code lands:

| Document | Amendment | When |
| --- | --- | --- |
| F §6.10 | Rewritten to this design: buses, pools, streaming, the budget, positional sound, pausing | With 20A |
| F §4.5 | The schema additions of §9 | 20A, 20B |
| Phases 8, 11, 14, 15, 17, 18, 19 | Each raises its UI cues (§5.4): one presentation raise per cue | With 20A |
| Phase 7 R.7 | `combatFeedback.guardBreak` | With 20A |
| Phase 10 | A projectile may carry a `soundEmitter`, which follows it in flight | With 20B |
| Phase 14 | `DialogueNode.voice`; the speaker's `voice` component | With 20B |
| F P5 asset import | Measures and stores `AssetRef.loudness`; "Measure loudness" for older assets | With 20A |
| Phase 13 §5.6 | Region and night inputs to `Music`; base-track resume | With 20B |
| Phase 21 | Sets the `crowd` ambience layer; toggles emitters from schedules | Phase 21's design |
| Phases 22 and 23 | Barks through `speak` | Their designs |
| Phase 26 | `swim` and `fly` footstep variants; mount emitters | Phase 26's design |
| Phase 27 | Sets the `weather` layer; thunder in step with lightning | Phase 27's design |
| Phase 30 | Per-locale clips on `SoundDef` | Phase 30's design |
| Phase 36 | Lower budgets and voice caps on phones | Phase 36's design |

## 19. Questions

All of v1's questions are answered (D215, §0.4).

| # | Question | Answer |
| --- | --- | --- |
| Q1 | Even out loudness at import? | **Yes** (§4.6). |
| Q2 | Intro-then-loop music? | **Not now.** |
| Q3 | Whose footsteps are heard? | **Everyone within the hearing range,** which can scale with a skill such as Perception (§6). |
| Q4 | Base music resumes after combat? | **Yes, within 2 minutes** (§7.4). |
| Q5 | Sound captions? | **Yes, like Half-Life 2's closed captions** (§8.1). |

Nothing outstanding for E in this document.
