# V02-02 · Hosted QA handoff

27 December 2026 · Jakarta · Gigi-Code · **in-review**

The QA branch is the shared test candidate. During a handoff, use the complete 40-character revision shown on the home page, editor, player and benchmark. Record it with every result. The dashboard links to a checklist at the same revision. Freeze the branch until E coordinates the next handoff.

## Integration record

The base is [main a630432](https://github.com/e-collcon/loreengine/commit/a63043293504a8a5c846ccb6e04d4265ecfa507e). All 17 historical merge commits were already reachable. E requested every open PR and draft in QA. The following head commits are ancestors of [the combined tree](https://github.com/e-collcon/loreengine/commit/bee9ab1839948b1f0ec5e6907ea3a7508757b400).

| PR | Head | Included |
| --- | --- | --- |
| [#18](https://github.com/e-collcon/loreengine/pull/18) | 14ac66a | Workstream names |
| [#19](https://github.com/e-collcon/loreengine/pull/19) | c2a6429 | W8A terrain and schema 3.1, already in #28 |
| [#23](https://github.com/e-collcon/loreengine/pull/23) | 6b84836 | V02-07 verification record, no policy change |
| [#24](https://github.com/e-collcon/loreengine/pull/24) | f9ff967 | Board instructions and maintenance tool |
| [#25](https://github.com/e-collcon/loreengine/pull/25) | 2b1e0e2 | Phase 17 doors and lighting requirements only |
| [#26](https://github.com/e-collcon/loreengine/pull/26) | e5db892 | Foundation §6.6a. Compare the approved overlap with the hard edge using the [rim evidence](QA_v02_01.md). |
| [#28](https://github.com/e-collcon/loreengine/pull/28) | c9f5a19 | White Noon, reusable rim, W8B, private water proof, editor export and benchmarks |

QA took the #28 history once, then integrated the other independent heads. The execution log preserves both the V5 record and terrain handoffs. These integrations leave release acceptance, main and the original PRs independent.

## Build and routing

Use repository root, Vercel project `loreengine-qa`, production branch `QA` (case-sensitive), preset Other and Node 22.x (at least 22.12). The checked-in `vercel.json` specifies `npm ci`, `npm run build:qa` and output directory `dist`. Keep system environment variables exposed to the build. The revision comes from `VERCEL_GIT_COMMIT_SHA`, falling back to local Git HEAD. A missing or malformed SHA fails the build. No token, private ZIP, asset URL or client secret is required.

E owns deployment settings, access, DNS and the intended `dev.thecollcon.com` alias. Keep the two app directories and their assets separate. Avoid an SPA catch-all rewrite. Confirm the deployment Git ref and SHA before assigning the domain. The no-index header is not access control.

## Local results

Tested implementation [57bf268](https://github.com/e-collcon/loreengine/commit/57bf268a7e9e0b46d01ad5751688dff6e927bdc8) on macOS arm64, Node 22.24.0, npm 10.9.11, lockfile Chromium and SwiftShader. The handoff commit adds records only. Hosted checks and physical measurements are pending E.

| Check | Expected and observed | Status |
| --- | --- | --- |
| Release gates | Type checking, player and editor builds, deterministic lint, 507 tests in 35 files, database checks and browser checks passed | Pass |
| Lifecycle | 50 editor Play/Stop cycles, 2.2% heap growth under 5%. 50 standalone cycles, 10.2% informational. Textures, audio nodes and canvases returned to baseline. | Pass |
| Hosted build | All 13 local links responded. Both benchmark modes started. Standard ground mode loaded eight surfaces, 21,813 roots, 3,756 visible at 1×. Invalid build SHA was rejected. | Pass |
| Private input | Invalid ZIP refused. Corrected the initial bank alias. All 18 player choices and editor S-bend opened from the accepted local ZIP. Private export absent. No calibration requests or uploads. | Pass |
| Archive | Editor export opened in a clean browser and reproduced 3,951,237 identical bytes. Playtest opened and stopped. | Pass |
| Physical and hosted review | Compare domain and revision, play through both outcomes, verify physical render target. Software timing is diagnostic only. | Pending |

## Review sequence

1. Open `/` and compare the SHA with the handed-off commit and `/revision.json`. Check the same SHA on both apps. Stop on a mismatch.
2. Open `/editor/` for the normal browser workspace. Use `/editor/?fixture=white-noon` for an isolated proof. Export, then open `/editor/?fixture=white-noon&open=1` in a clean browser context. Follow [V02-02 authoring and playthrough](QA_v02_02.md).
3. Check `/player/` for legacy Emberfall, `/player/?fixture=elevation` for the two-map fixture and `/player/?fixture=dordogne&focus=19,10&zoom=1.05&hud=0` for the limestone rim. Use the home links for matched White Noon views, basic river scroll and ocean. Follow [V02-01 terrain QA](QA_v02_01.md).
4. At `/#private` select the separately supplied White-Noon-QA-r02.zip. The browser verifies that exact file before decoding. No private files are hosted. Select the matched player or editor and use **Scenarios** to return without losing the input. Reload to clear. r01 comparisons are player-only. r02 editor proofs disable export. Preview the point, cove, mixed banks, cliff foot, channel, open ocean, paired diagonals, lake, still water and six river routes. Compare **Effects off**. Reduced-motion settings suppress animation.
5. Run the browser diagnostics at `/player/bench.html?ground=1` and `/player/bench.html`. Keep renderer, viewport, zoom and timing with the report. Use the [physical benchmark instructions](QA_v02_02.md#es-physical-gpu-check--pending) on the handed-off commit for formal under-8-ms review. The regular ground benchmark excludes private overlays.
6. Record the exact SHA, OS, GPU, browser, steps, expected and observed results, status and evidence. Keep private captures out of public issues. E owns hosted acceptance, hardware timing, subjective gameplay and victory/defeat sign-off.

## Repeatable pre-publication checks

Use a clean worktree from the prior QA tip for subsequent cycles. Inspect main and the live open PR set, including drafts. Check reachability before integrating each head. Preserve shared history, never force-push, and make a new coordinated handoff for any change.

```sh
npm ci
npx --no-install playwright install chromium
npm run gates
npm run build:qa
node tools/check-qa.mjs
# Optional additional check with the reviewed pack stored outside the repository
node tools/check-qa.mjs /absolute/private/path/White-Noon-QA-r02.zip
```

Recheck the live PR heads and the remote QA tip immediately before a single normal push. Do not promote QA into main or close the source PRs. A new main-only CI run is not expected on this branch.
