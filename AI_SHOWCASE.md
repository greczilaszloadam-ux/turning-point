# How AI agents helped one developer build Turning Point

Turning Point is a scouting tool for League of Legends coaches. It finds habits in an opponent's games and links each one to the play behind it. One developer set the priorities and decided what to publish. AI agents wrote most of the code, tests and documents.

Several agents worked on the project, so they could check each other. These are the moments where that mattered, including the reports we turned down.

## The setup

- **WebStorm** held the project, with [seven shared run configurations](.run/) for tests, type checking, the dashboard and data jobs. The [JetBrains log](docs/JETBRAINS.md) has screenshots of a test run.
- **JetBrains Air**, inside WebStorm, ran **Junie** as a coding agent. We also connected Codex there.
- **Claude and Codex** wrote most of the code. **Gemini** drafted edge cases, demo scenarios and interface text.

Junie joined on 20 December, late in the build, and did two jobs: a set of tests and one small feature. We describe them at their real size.

## The prompt that worked

We wanted a second pair of eyes on the Scouting filters, which decide which games every number on the page counts. This is the prompt Junie got (we removed the local folder path):

> In this project, add edge-case unit tests for the Scouting filters in web/src/scouting.ts: filterGames, filterLabel and teamPatches. Put them in a new file web/test/scout-filter-edges.test.ts (Vitest). Cover: a team with no games, lastSeries larger than the number of series, a patch that the team never played, games on the same date in different series, and the label text when no filter is set. Do not change any other file and do not delete anything. Run npm test and show the result.

It names the functions, the cases, one output file and a check to run. Junie wrote [five tests](web/test/scout-filter-edges.test.ts) and touched nothing else. Claude reviewed the file, all 141 unit tests passed, and we committed it unchanged ([`fa645a9`](https://github.com/greczilaszloadam-ux/turning-point/commit/fa645a9)).

The tests found no bug. They do pin down behavior that is easy to break, such as counting two series on the same date as two. When we opened a second Junie session in Air, it saw that the work was done and changed nothing.

Afterwards we wrote the project's rules for agents into [.junie/guidelines.md](.junie/guidelines.md): never commit match data, never delete files, keep the analysis deterministic, and report which tests were added.

With those rules in place, Junie got a feature on 29 December: a **Copy plan** button that turns the draft board into text for the team chat. One prompt named the output format, the files and the four tests we wanted. Junie delivered the [function](web/src/draftPlan.ts), the button and [the tests](web/test/draft-plan.test.ts) in under three minutes. Claude reviewed it, we kept the code unchanged, and Claude added a browser test that blocks the clipboard. The full prompt is in the [JetBrains log](docs/JETBRAINS.md#2026-12-29--junie-writes-a-feature).

## Bugs the agents caught

**A comeback that never happened.** We gave Gemini only a description of our rules, without the code, and asked for edge cases. Case 13 of [its 20](docs/EDGE_CASES.md) asked what happens if the winner is behind all game and only gets back to even gold at the end. Codex reproduced it: our detector called it a comeback. The rule now needs a real lead, and [a test](test/edge-cases.test.ts) covers the case ([`46bce08`](https://github.com/greczilaszloadam-ux/turning-point/commit/46bce08)).

**A game that lasted 209 hours.** While training the win-chance model, Claude found a game clock that read 752,154 seconds at the end of a match. That one value inflated the game's length. The loader now ignores forward jumps of more than ten minutes, and [a test](test/load.test.ts) feeds it that same number ([`939bb50`](https://github.com/greczilaszloadam-ux/turning-point/commit/939bb50)).

## What we rejected, and why

**Bug reports that were wrong.** Gemini marked five of its 20 cases as the most important. Claude checked those five against the code. Two were not bugs, one was already handled, one was mostly covered by an existing rule, and one was a small limit we documented. We changed no code for them. The triage did turn up a real bug in another case: a video link could point to a time before the recording started ([`c253603`](https://github.com/greczilaszloadam-ux/turning-point/commit/c253603)).

## The rule we would keep

Code does the measuring, and AI only explains the result. The app can show a one-week prep pack for a coach, written ahead of time by an AI agent. Before a pack is shown, [a fact check](web/src/brief.ts) compares it with the measured data. Every number and game clock must appear there, every champion must belong to that team's data, and every film note must point to a real clip. [Its test](web/test/brief.test.ts) feeds in invented facts and expects answers like these:

```
Figure 9 is not in the measured data.
Game clock 12:34 is not in the measured data.
Film entry points at clip 42, which does not exist.
```

This check has a limit. It can catch an invented number, but it can't tell whether the advice is any good. A person still has to read it.

## Try it

Open the [demo](https://greczilaszloadam-ux.github.io/turning-point/), which uses made-up matches and real public drafts from Leaguepedia, or run `npm ci`, `npm test` and `npm run demo`. There is more detail in the [AI workflow](docs/AI_WORKFLOW.md) and the [JetBrains log](docs/JETBRAINS.md).
