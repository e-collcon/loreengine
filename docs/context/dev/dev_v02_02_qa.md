# V02-02 · Hosted QA integration

27 December 2026 · Jakarta · Gigi-Code

**Status** — in-review

- **Objective** — Assemble one frozen QA revision for E’s hosted editor and player checks.
- **Prerequisites** — Start at main a630432. Verify ancestry of every open PR, including drafts. Keep all original PRs open.
- **Acceptance** — Confirm the complete set of heads, run the unchanged release gates, build the two apps and exercise the hosted routes, exact SHA, private fixture isolation and benchmark entry points.
- **Decisions** — E expanded this QA integration to all open PRs. Phase 17 contributes acceptance text only. E owns Vercel and DNS. No main merge, board edit, protection change or subsequent QA push during review.
- **Open** — Confirm the deployed revision, hardware timing, compatibility and gameplay on E’s machine.

## Handoff

- **Implementation** — [57bf268](https://github.com/e-collcon/loreengine/commit/57bf268a7e9e0b46d01ad5751688dff6e927bdc8) · [Integrated PRs and QA instructions](../../qa/QA_hosted.md). The candidate includes all seven open heads and historical main. The only merge conflict involved the development log. Both entries were preserved.
- **Verification** — Production builds, 507 tests, browser release checks, all 18 private player choices and fresh-context archive equality passed. A missing sand alias surfaced during initial review. It was corrected before the final run.
- **Next** — E owns deployment and hardware acceptance. The full published SHA is available on the QA branch and every built page. The handoff commit updates records only. No further pushes without coordination.
