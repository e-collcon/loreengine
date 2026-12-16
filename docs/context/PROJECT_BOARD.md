# LoreEngine development board

Open the current development board from the project’s private workspace. Its latest saved Library version controls which development tasks exist, who owns them, their priority and target week, what blocks them, and their current status. Roadmaps and phase specs define requirements. GitHub PRs, QA records, and execution logs provide evidence.

Anyone in the project named below can request a card change. The agent handling the decision makes the update before closing the work session. A suggestion becomes a task once the responsible owner accepts it. Leave unresolved choices as open decisions on the relevant card.

| Role | Board responsibility |
| --- | --- |
| E | Approve product scope, priorities, release gates, and sign-off. |
| Lexie | Capture decisions from conversations with E, identify the affected card, and publish or hand off the update with the decision source. |
| Jenny · Product management | Maintain the task list, dependencies, priorities, target weeks, ownership, and decisions. Reconcile conflicts and cross-team handoffs. |
| Emily · Design | Create agreed design and asset tasks. Update visual scope, design dependencies, progress, review requests, and links to reference art or approved deliverables. |
| Gigi · Development | Create agreed implementation and QA tasks. Update progress, blockers, acceptance criteria, PRs, test results, and completion. |

## Add a task or change a card

1. Open the latest Library version and look for an existing card by ID, release, phase, and scope. Reuse the existing card when it covers the same deliverable.
2. For a new card, capture a title, epic, release or phase, assignee, priority, agreed scope, one verifiable acceptance outcome, and dependencies. Add the target week when agreed. Capture any required input from E. Record the decision or evidence.
3. For an existing card, apply the agreed fields to its stable ID. Record who made the decision, what changed, and the evidence or decision reference. Update blockers or dependent cards whose actual readiness changed.
4. Publish the change to the **same Library item** using its current version as the replacement guard. If the version advanced, reread it and reapply just the agreed fields. Escalate if another edit changed the same field and the decision order is unclear.
5. Reopen the latest version and verify the changed IDs, statuses, and evidence. Include the board link and card IDs in the work recap. If you lack Library write access, hand Jenny the card ID or proposed title, exact fields, actor, and evidence. Keep the update pending until the saved version is verified.

| Status | When to use it |
| --- | --- |
| To do | Accepted into the backlog and waiting to start. |
| In progress | Active work has started. |
| In review | Work is ready for review, QA, or acceptance. Attach the evidence and state who reviews it. |
| Blocked | Progress needs a named dependency, decision, or input. Name the owner and what clears the blocker. |
| Done | The card’s acceptance criteria have been met and verified. Implementation cards include the merged PR or equivalent delivery proof. Design cards include an accepted asset or spec. |
| Deferred | The responsible owner has agreed to postpone the work. Record the decision and any condition for reopening. |

## Publish an agreed change

The HTML is a standalone board with an embedded project record. A browser edit makes a local draft. Send the draft or the specific intended changes to a maintainer for publication. Agents with Library write access can apply the change directly without a browser draft.

Use the latest Library HTML as input and save the candidate outside the Git checkout. This command preserves the interface and applies the specified card changes.

```sh
node tools/update-project-board.mjs latest-board.html change.json updated/board.html
```

Keep the input and output paths distinct. Use the original filename in your output directory when preparing the Library replacement. In the change file, enter the board revision visible in the input HTML. Use the separate Library version number to guard the upload.

```json
{
  "baseRevision": 1,
  "actor": "Gigi",
  "changes": [
    {
      "id": "LE-001",
      "summary": "Requested review on the implementation",
      "fields": {
        "status": "review"
      }
    }
  ]
}
```

For a new card use `"create": true` in its change object and omit the ID. The tool assigns the next LE ID. Include `title`, `group`, `phase`, `owner`, `build` (scope), and `accept` (acceptance criteria). The initial status is `todo` and priority is `Normal`. Optional fields include `week`, `req` (written prerequisites), `deps` (card IDs), `e` (E participation), `action` (timing, title, and details), `actionDone`, and `refs` (label and URL pairs). Supply `note` beside `fields` to append a note. When changing links or dependencies, include entries still relevant to the task.

Replace the existing Library item with the validated candidate. Use its original Library ID and the version read before editing. Keep the change file, exported drafts, and board HTML outside the public repository. Reuse the same Library link in all project threads.
