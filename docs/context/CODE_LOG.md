# Development execution log

Maintained by Gigi-Code. See the [execution log guide](README.md).

## 2026-12-13 · v0.2 W8A · V02-01 blended terrain rendering

- **Status** — in-review
- **Change** — Schema 3.1 supports blended ground and tiled cliffs. The Dordogne proof uses this path while v0.1 Emberfall retains its atlas. [E’s approved tests](https://github.com/e-collcon/loreengine/issues/20#issuecomment-7675121449) require the legacy frames and reject the next unsupported minor.
- **Evidence** — [PR #19](https://github.com/e-collcon/loreengine/pull/19) · [Rendering 8873264](https://github.com/e-collcon/loreengine/commit/88732643de6cf2768d82a5c0eefdd5bf42842aea) · [Tests a23a739](https://github.com/e-collcon/loreengine/commit/a23a7394f3cbba8de58db2aca41017fc2303d179) · [GitHub checks](https://github.com/e-collcon/loreengine/pull/19/checks) · [QA](../qa/QA_v02_01.md) · [Task log](dev/dev_v02_01.md). Local gates passed all 492 tests and both 50-cycle browser checks. The legacy capture matched main byte for byte.
- **Next** — E to review #19. V02-02 needs W8A acceptance and a [GPU slot](https://github.com/e-collcon/loreengine/issues/22).

## 2026-12-13 · v0.2 W7 · CI baseline

- **Status** — done · Verified on `main` after [PR #16](https://github.com/e-collcon/loreengine/pull/16) merged.
- **Change** — [`4ea6224`](https://github.com/e-collcon/loreengine/commit/4ea6224f1573784c548fc9215a4bb75ccf5e516e) runs the unchanged `npm run gates` on PRs targeting `main` and pushes to `main`.
- **Evidence** — Local gates passed (486 tests and Chromium), as did the [PR run](https://github.com/e-collcon/loreengine/actions/runs/49057714602). The [merge run](https://github.com/e-collcon/loreengine/actions/runs/49069842978) was cancelled. The [next main run](https://github.com/e-collcon/loreengine/actions/runs/49069877454) passed at `a630432` after a docs-only change.
- **Next** — Track [V5 branch protection](../../Context/V0.2_PLAN.md#w7--release-engineering-blocks-release) separately.
