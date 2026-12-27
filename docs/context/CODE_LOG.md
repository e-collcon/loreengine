# Development execution log

Maintained by Gigi-Code. See the [execution log guide](README.md).

## 2026-12-27 · v0.2-B · V02-02 hosted QA

- **Status** — in-review
- **Change** — Integrated all seven open PRs on [QA](https://github.com/e-collcon/loreengine/tree/QA), including drafts. Packaged both native apps, revision labels, benchmarks and a browser-local private fixture selector. No main or settings changes.
- **Evidence** — [57bf268](https://github.com/e-collcon/loreengine/commit/57bf268a7e9e0b46d01ad5751688dff6e927bdc8) · [QA record and ancestry](../qa/QA_hosted.md) · [Development record](dev/dev_v02_02_qa.md). Local release gates passed 507 tests and 50 + 50 cycles. Both benchmark modes loaded. All 18 private player scenarios opened. Fresh export matched byte for byte.
- **Next** — E configures hosting, checks the full deployed SHA and reviews hardware and gameplay. Hold QA until the next coordinated handoff.

## 2026-12-27 · v0.2-B · V02-02 White Noon water r02

- **Status** — in-review
- **Change** — Added bounded water sampling, material-aware shorelines, authored freshwater reaches and diagonal ground previews. Private scenes stay outside project export.
- **Evidence** — [Draft #28](https://github.com/e-collcon/loreengine/pull/28) · [ce92715](https://github.com/e-collcon/loreengine/commit/ce927153cbf42833261a11f0cbf3ddf4d83c284e) · [QA](../qa/QA_v02_02.md) · [Task log](dev/dev_v02_02.md). Local gates passed 507 tests and 50 + 50 cycles. All 30 prior frames and the fresh re-export matched. Earlier [ddc1c61](https://github.com/e-collcon/loreengine/commit/ddc1c6149c5e70ec3d99cb11758a93d2403c1036) passed 500 tests. Main-only CI did not run.
- **Next** — E reviews the native motion and physical timing. Jenny tracks [#27](https://github.com/e-collcon/loreengine/issues/27) separately from production packaging and ambient coverage.

## 2026-12-26 · Phase 3B · V02-01 White Noon cliff transitions

- **Status** — in-review
- **Change** — [Draft #28](https://github.com/e-collcon/loreengine/pull/28) combines [#19](https://github.com/e-collcon/loreengine/pull/19), White Noon and the approved rim. [#26](https://github.com/e-collcon/loreengine/pull/26) §6.6a now has a Q03 comparison with material defaults, both overlap directions and hard fallback.
- **Evidence** — [ddc1c61](https://github.com/e-collcon/loreengine/commit/ddc1c6149c5e70ec3d99cb11758a93d2403c1036) · [Before and after](../qa/V02-01/comparison.png) · [Q03](../qa/V02-01/q03.png) · [Checks](../qa/V02-01/checks.md) · [Task log](dev/dev_v02_01.md). All 30 frames reproduced. Emberfall and the approved rim matched byte for byte. Earlier [#19 CI](https://github.com/e-collcon/loreengine/actions/runs/49129455893) and 147 focused rim checks remain recorded.
- **Next** — E reviews [the native proof](../qa/QA_v02_01.md). Preserve #19 and #26 for review. No merge.

## 2026-12-13 · v0.2 W7 · V02-07 release candidate

- **Status** — blocked
- **Change** — Recorded the early V5 check. Main has a green workflow but GitHub allows changes without a passing PR. Repository settings and release files are unchanged.
- **Evidence** — [Draft PR #23](https://github.com/e-collcon/loreengine/pull/23) · [Verification](dev/dev_v02_07.md) · [PR checks](https://github.com/e-collcon/loreengine/pull/23/checks). [LoreEngine release checks](https://github.com/e-collcon/loreengine/actions/runs/49069877454/job/150940768844) passed on `a630432`. GitHub reported no branch protection or active rules.
- **Next** — E or a repository administrator applies V5 and confirms in [#21](https://github.com/e-collcon/loreengine/issues/21). Gigi then rechecks enforcement. The candidate still needs V02-02, V02-03, V02-05, V02-06 and sign-off.

## 2026-12-13 · v0.2 W7 · CI baseline

- **Status** — done · Verified on `main` after [PR #16](https://github.com/e-collcon/loreengine/pull/16) merged.
- **Change** — [`4ea6224`](https://github.com/e-collcon/loreengine/commit/4ea6224f1573784c548fc9215a4bb75ccf5e516e) runs the unchanged `npm run gates` on PRs targeting `main` and pushes to `main`.
- **Evidence** — Local gates passed (486 tests and Chromium), as did the [PR run](https://github.com/e-collcon/loreengine/actions/runs/49057714602). The [merge run](https://github.com/e-collcon/loreengine/actions/runs/49069842978) was cancelled. The [next main run](https://github.com/e-collcon/loreengine/actions/runs/49069877454) passed at `a630432` after a docs-only change.
- **Next** — Track [V5 branch protection](../../Context/V0.2_PLAN.md#w7--release-engineering-blocks-release) separately.
