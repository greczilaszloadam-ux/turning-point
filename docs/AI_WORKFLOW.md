# How we built Turning Point

The owner wanted a coach to be able to question a team tendency and jump straight to the play behind it. The owner set priorities and kept control of publication. We used Jira project TD for briefs, review findings and test results. Codex also sent short completion or blocker notices to the Hackathon project chat in Claude Desktop.

## Who did what

| Tool | Contribution | Evidence |
| --- | --- | --- |
| WebStorm | We opened the project and shared npm run configurations for tests, type checking, the dashboard and the Cloud9 batch. Claude ran **Tests (vitest)** in the IDE. Codex verified the Run panel and captured the result. | [TD-82](https://one-atlas-wfbe.atlassian.net/browse/TD-82) and [WebStorm screenshots](JETBRAINS.md) show 15 tests across five files passing on 18 December. |
| Claude | Prototyped the loader, reviewed detector output, and wrote the first decisive moment rule, the licence guard, similar-game lookup and weekly summary. | [TD-83](https://one-atlas-wfbe.atlassian.net/browse/TD-83), [TD-84](https://one-atlas-wfbe.atlassian.net/browse/TD-84) and [TD-97](https://one-atlas-wfbe.atlassian.net/browse/TD-97) |
| Gemini | Drafted the [fictional scenarios](DEMO_SCENARIOS.md), [interface copy and accessibility guidance](UX_COPY_A11Y.md). Proposed 20 edge cases from the rule descriptions. | [TD-98](https://one-atlas-wfbe.atlassian.net/browse/TD-98) and [TD-99](https://one-atlas-wfbe.atlassian.net/browse/TD-99) |
| Codex | Implemented the streaming loader, detector, CLI and React dashboard. Built the synthetic fixtures, wired up opponent scouting and tested the journey from a statistic to the game clock. | [TD-71](https://one-atlas-wfbe.atlassian.net/browse/TD-71), [TD-72](https://one-atlas-wfbe.atlassian.net/browse/TD-72), [TD-86](https://one-atlas-wfbe.atlassian.net/browse/TD-86) and [TD-92](https://one-atlas-wfbe.atlassian.net/browse/TD-92) |

The Git author records who committed a change. Jira also records who drafted and reviewed it. For example, Codex committed Claude’s [similar-game lookup](../src/whatif.ts) and weekly summary in `bf440f2`, then connected the results to the dashboard in `c92b64d`.

## How review changed the product

**A final tie looked like a comeback.** Gemini asked what happens when the winning side only gets back to even. Claude [triaged the cases](EDGE_CASES.md). Codex reproduced case 13 with a hand-made gold curve ending at zero and recorded the expected failure in `e02e5ba`. The classifier had selected the first sample after a deficit, even if it was a tie. In `4f5c1d4`, Codex required a positive lead and classified a tied finish as undetermined. The [regression test](../test/edge-cases.test.ts) also checks that a temporary tie followed by a real lead still qualifies.

**Batch totals exposed two detector problems.** Claude questioned the spike count and missing inhibitors in [TD-78](https://one-atlas-wfbe.atlassian.net/browse/TD-78). Codex checked the feed’s fortifier events, applied a three-sample median and required gold gains to persist. On the same 142 games, ranked gold swings fell from 847 to 285 and inhibitors rose from 0 to 229. These historical counts measure the output of the ranking rules. Coaching value still needs human review.

**The demo had to work without licensed data.** Claude reviewed Gemini’s fictional scenarios. Codex built a fixed-seed generator and tests in `bafa5e7`, then packaged the same synthetic API as static JSON in `c33ace6`. The [browser tests](../e2e/demo.spec.ts) in `fd7579c` follow Blue Demo’s first dragon at 08:10 from Scouting to Game review. A [separate test](../e2e/static-demo.spec.ts) checks all ten JSON responses under a nested URL.

## Checks and boundaries

We run `npm run guard`, `npm run typecheck` and `npm test` before local commits. Playwright exercises the demo with external requests blocked. The [guard](../scripts/guard.mjs) checks tracked files for restricted data and generated outputs. Raw GRID files, per-event extracts and the local analysis corpus stay out of Git. The app runs its scoring and explanations locally without an AI service.
