# v0.2-B White Noon · Candidate verification

26 December 2026 · Jakarta · [Draft #28](https://github.com/e-collcon/loreengine/pull/28) · [Implementation ddc1c6149c5e70ec3d99cb11758a93d2403c1036](https://github.com/e-collcon/loreengine/commit/ddc1c6149c5e70ec3d99cb11758a93d2403c1036)

The proof stacks on #19 at `c2a6429`, via `30588eb` and `9ff2237`. The White Noon comparison branch adds evidence at `161a055`. The [#26 requirement](https://github.com/e-collcon/loreengine/blob/e5db892ba130008ea3ddf45750d57588816b93eb/Context/FOUNDATION_DESIGN.md#L864-L866) is exercised in [matched views](comparison.png). No schema, runtime, Emberfall source, workflow or limit changes relative to #19.

## Local release gates

- **Environment** — macOS 27.2.1, Node 22.24.0, npm 10.9.11, Playwright Chromium 153.0.8010.12, SwiftShader. Clean implementation checkout.
- **Install** — `npm ci` passed with the existing lockfile. Playwright used the installed locked Chromium.
- **Release** — `npm run gates` passed. Type checks, production builds, deterministic-code lint and all 500 tests in 34 files passed. Browser checks completed at the standard counts with no skipped gate.
- **Editor** — 50 Play/Stop cycles. Heap after GC grew 1.8% from 10.11 to 10.29 MB against the 5% limit. Textures and audio nodes returned to zero. Two editor canvases remained. Database save and invalid edit rejection passed.
- **Player** — 50 start/stop cycles. Textures, audio nodes and canvases returned to zero. Heap after GC moved from 7.00 to 7.72 MB (+10.2%). The existing suite reports player heap separately with no threshold.
- **CI** — [Original W8A Actions run](https://github.com/e-collcon/loreengine/actions/runs/49129455893) passed at #19. GitHub reported zero push and pull request runs for this implementation. [The workflow](https://github.com/e-collcon/loreengine/blob/codex/V02-01-V02-02-white-noon/.github/workflows/loreengine-ci.yml) only targets main. This draft targets the #19 branch. Do not infer a green hosted check or main verification.

## Additional evidence

| Command | Outcome |
| --- | --- |
| `WHITE_NOON_R01=/path/to/kit.zip node tools/terrain-proof.mjs /tmp/white-noon --white-noon` | 30 captures matched the corrected baseline byte for byte. Both hard controls and the original Emberfall comparison passed. All three water patches changed at 1 s and matched at 4 s. Private inputs and comparison sheets stay in the project workspace. |
| `node tools/white-noon-roundtrip.mjs /tmp/white-noon-editor` | Saved the terrain edit, exported, opened in a fresh context without autosaves, re-exported identical bytes, entered playtest, verified the decoration switch with no state hash change and stopped. |
| `node tools/browser-checks.mjs --bench-only` | W8 ground path passed setup and both software runs. Eight distinct surfaces, three items per eligible grass cell, 21,813 roots total, 3,756 and 6,822 in visible rows at 1× and 0.5×. The benchmark pans with cosmetic frame progression while simulation stays paused. |
| `npm run bench:render` | Pending E’s physical GPU measurement. Driver warnings about readbacks and software rasterization are recorded separately. No software frame time is a hardware pass or fail. |

[Terrain QA](../QA_v02_01.md) · [W8B tests, GPU instructions and release playthrough](../QA_v02_02.md) · [Follow-up](https://github.com/e-collcon/loreengine/issues/27#issuecomment-8097486041)

## Browser output

The following lines are from the two runs on the tested commit. The first benchmark belongs to the legacy release suite. The second is the separate W8B benchmark. Both used headless software rendering.

```text
render bench: 128 x 128 map, 1280 x 800 viewport, headless Chromium
  WebGL renderer: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (LLVM 10.0.0) (0x0000C0DE)), SwiftShader driver)  (software: these numbers are not a GPU measurement)
  zoom 1, frame build and submit: mean 2.02 ms, p50 0.1 ms, p99 0.8 ms, max 1021.1 ms over 600 frames (14 rows on screen, 14 strips built)
  zoom 1, including rasterization: mean 72.87 ms, p50 0.0 ms, p99 6.8 ms, max 21796.9 ms over 300 frames (14 rows on screen, 14 strips built)
  zoom 0.5, frame build and submit: mean 2.26 ms, p50 0.1 ms, p99 0.9 ms, max 1228.1 ms over 600 frames (24 rows on screen, 24 strips built)
  zoom 0.5, including rasterization: mean 99.65 ms, p50 0.1 ms, p99 0.2 ms, max 29872.3 ms over 300 frames (24 rows on screen, 24 strips built)
browser checks passed

render bench: 128 x 128 map, 1280 x 800 viewport, headless Chromium
  WebGL renderer: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (LLVM 10.0.0) (0x0000C0DE)), SwiftShader driver)  (software: these numbers are not a GPU measurement)
  White Noon ground mode {
  surfaces: 8,
  roots: 21813,
  visibleRoots: 3756,
  sway: true,
  perCell: 3
}
  zoom 1, frame build and submit: mean 5.67 ms, p50 1.9 ms, p99 4.0 ms, max 1961.8 ms over 600 frames (14 rows on screen, 14 strips built)
  zoom 1, including rasterization: mean 214.36 ms, p50 1.8 ms, p99 1442.3 ms, max 52942.3 ms over 300 frames (14 rows on screen, 14 strips built)
  White Noon ground mode {
  surfaces: 8,
  roots: 21813,
  visibleRoots: 6822,
  sway: true,
  perCell: 3
}
  zoom 0.5, frame build and submit: mean 8.12 ms, p50 4.0 ms, p99 5.8 ms, max 2362.1 ms over 600 frames (24 rows on screen, 24 strips built)
  zoom 0.5, including rasterization: mean 331.44 ms, p50 4.0 ms, p99 2262.3 ms, max 74947.1 ms over 300 frames (24 rows on screen, 24 strips built)
browser checks passed
```
