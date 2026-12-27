# V02-02 · Hosted QA integration

27 December 2026 · Jakarta · Gigi-Code

**Status** — in-progress

- **Objective** — Assemble one frozen QA revision for E’s hosted editor and player checks.
- **Prerequisites** — Start at main a630432. Verify ancestry of every open PR, including drafts. Keep all original PRs open.
- **Acceptance** — Confirm the complete set of heads, run the unchanged release gates, build the two apps and exercise the hosted routes, exact SHA, private fixture isolation and benchmark entry points.
- **Decisions** — E expanded this QA integration to all open PRs. Phase 17 contributes acceptance text only. E owns Vercel and DNS. No main merge, board edit, protection change or subsequent QA push during review.
- **Open** — Confirm the deployed revision, hardware timing, compatibility and gameplay on E’s machine.
