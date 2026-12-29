# How we built Turning Point

The owner wanted a coach to question a team tendency and jump straight to the play behind it. The owner set priorities and controlled publication. We used WebStorm for local development and private Jira project TD for briefs, reviews and results. The ticket numbers below refer to that internal log. The repository links and commit IDs let judges inspect the work locally. Codex posted completion and blocker notices in the Hackathon project chat in Claude Desktop.

## Roles and daily workflow

| Tool | Contribution | Ticket |
| :--- | :--- | :--- |
| **WebStorm** | The shared [run configurations](../.run/) cover Vitest, type checking, the dashboard and the Cloud9 batch. Claude ran the tests in WebStorm and Codex captured the [Run panel](JETBRAINS.md) showing 15 tests across five files passing on 18 December 2026. | TD-82 |
| **Claude** | Prototyped the loader, reviewed detector output and wrote the first [decisive moment rule](../src/decisive.ts), [licence guard](../scripts/guard.mjs), [win-probability model](WINPROB.md), similar-game lookup, weekly summary and [live archive start estimator](../src/vodAnchor.ts). | TD-83, TD-84, TD-87, TD-96, TD-97 |
| **Gemini** | Drafted [fictional scenarios](DEMO_SCENARIOS.md), [interface copy and accessibility guidance](UX_COPY_A11Y.md) and the first browser smoke test. Proposed [20 edge cases](EDGE_CASES.md) and reviewed this write-up. | TD-85, TD-98, TD-99 (reassigned) |
| **Codex** | Implemented the [loader](../src/load.ts), [detector](../src/detect.ts), CLI, React dashboard and synthetic fixtures. Built [opponent scouting](../web/src/Scout.tsx), the [printable report](../web/src/scoutReport.ts) and browser coverage from a statistic to the game clock. | TD-71, TD-72, TD-75, TD-86, TD-92, TD-93 |

Local Git records who committed the code. Jira tracked drafts and reviews. For example, Codex committed Claude's [similar-game lookup](../src/whatif.ts) and [weekly summary](../src/weekly.ts) in `bf440f2`. Commit `c92b64d` added the similar-game results in Why and a weekly export in Patterns.

## How review changed the product

* **A final tie looked like a comeback.** Gemini asked what happens when the winning side only gets back to even. Claude [triaged the cases](EDGE_CASES.md), and Codex reproduced case 13 with a hand-made gold curve ending at zero in `e02e5ba`. In `4f5c1d4`, Codex required a positive lead and classified a tied finish as undetermined. The [regression test](../test/edge-cases.test.ts) keeps a temporary tie followed by a real lead valid.
* **Detector noise and missing inhibitors.** In TD-78, Claude questioned the gold-spike count and the missing inhibitors. Codex traced inhibitor completions to `player-completed-destroyFortifier`, applied a [three-sample median](../src/gold.ts) and required gold gains to persist. In the historical TD-76 and TD-78 runs on the same 142 games, ranked gold swings fell from 847 to 285 and inhibitors rose from 0 to 229. These counts predate later changes to inhibitor grouping. Coaching value still needs human review.
* **A demo without licensed data.** Codex built a fixed-seed generator and tests in `bafa5e7` and packaged the same synthetic API as static JSON in `c33ace6`. [Browser tests](../e2e/demo.spec.ts) follow Blue Demo's first dragon at 08:10 from Scouting to Game review, and a [separate test](../e2e/static-demo.spec.ts) checks every JSON response when the demo is hosted in a subfolder.

## Current state and boundaries

Before local commits we run `npm run guard`, `npm run typecheck`, `npm test` and `npm run e2e`. At `8689786` on 20 December 2026, 129 Vitest tests and 10 Playwright tests passed. The browser tests block external requests. The [guard](../scripts/guard.mjs) checks tracked files for restricted formats and outputs. We keep raw GRID files, per-event extracts and the local analysis corpus out of Git. Scoring and explanations run locally without an AI service.

At that snapshot, the [VOD list](../data/vods.json) held 76 game starts across 26 Cloud9 series. Of these, 61 starts across 22 series in 2026 carried the `auto` label. Those are estimates. The [scouting tests](../web/test/scout.test.ts) exercise team picks, bans, role comfort, first picks by side and broadcast links without contacting YouTube.

## JetBrains Air and Junie (20 December 2026)

WebStorm 2026.3 ships JetBrains Air, which runs coding agents inside the IDE. We added the Codex and Junie agents there and signed Junie in with the owner's JetBrains account on the free Junie Lite tier. Junie then wrote [`web/test/scout-filter-edges.test.ts`](../web/test/scout-filter-edges.test.ts): five edge cases for the Scouting filters (a team with no games, more requested series than exist, a patch the team never played, two series on the same date, and the empty filter label). It created only that file. Claude reviewed it, and the full suite passed with 141 Vitest tests.

On 29 December Junie wrote its first feature, the **Copy plan** button in the draft room, with four tests, from one prompt. Claude reviewed it, added a browser test and committed Junie's code unchanged. The prompt and the result are in the [JetBrains log](JETBRAINS.md#2026-12-29--junie-writes-a-feature).

## AI prep pack

The app measures; an AI agent interprets. This is the one job in Turning Point that needs a language model: turning dozens of counts into a plan a coach can use this week.

1. `npm run brief -- --team "<team>"` builds an evidence pack from the scouting numbers (record, threat rating, draft, gold, objectives, habits, Fearless locks, ranked clips) and writes it with the agent prompt to `out/brief/`.
2. An agent (Claude, or Codex in JetBrains Air) writes a prep pack as JSON: headline, how they win, how they lose, ban plan, film to watch, practice drills.
3. `npm run brief -- --check <file> --save` runs the fact guard in [web/src/brief.ts](../web/src/brief.ts). Every number and game clock must appear in the evidence, every champion must be one the evidence names, and every film entry must point at a real clip. A failing pack is rejected with the reasons.
4. The app checks the pack again when it shows it. If the numbers change, the pack is hidden instead of going stale.

Packs are written ahead of time and stored as JSON, so the hosted demo and the local app never call a model at runtime and cost nothing to run. The two demo packs in [web/briefs/demo.json](../web/briefs/demo.json) were written by Claude Opus 5.5 from the synthetic evidence and pass the same check in [web/test/brief.test.ts](../web/test/brief.test.ts). Packs for real teams stay in `out/` with the other licensed outputs.

## What we would do differently

We would keep a public decision log in the repository from day one instead of relying on private Jira tickets, and add regression snapshots of the batch output earlier, so detector changes are caught before manual review.
