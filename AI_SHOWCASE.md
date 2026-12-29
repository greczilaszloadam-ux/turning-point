# How AI agents helped one developer build Turning Point

Turning Point is a scouting tool for League of Legends coaches. It finds habits in an opponent's games and links each one to the play behind it. One developer set the priorities and decided what to publish. AI agents wrote most of the code, tests and documents.

Several agents worked on the project, so they could check each other. These are the moments where that mattered, including two results we threw away.

## The setup

- **WebStorm** held the project, with [seven shared run configurations](.run/) for tests, type checking, the dashboard and data jobs. The [JetBrains log](docs/JETBRAINS.md) has screenshots of a test run.
- **JetBrains Air**, inside WebStorm, ran **Junie** as a coding agent. We also connected Codex there.
- **Claude and Codex** wrote most of the code. **Gemini** drafted edge cases, demo scenarios and interface text.

Junie joined on 20 December, late in the build, and did one job. We describe that job at its real size.

## The prompt that worked

We wanted a second pair of eyes on the Scouting filters, which decide which games every number on the page counts. This is the prompt Junie got (we removed the local folder path):

> In this project, add edge-case unit tests for the Scouting filters in web/src/scouting.ts: filterGames, filterLabel and teamPatches. Put them in a new file web/test/scout-filter-edges.test.ts (Vitest). Cover: a team with no games, lastSeries larger than the number of series, a patch that the team never played, games on the same date in different series, and the label text when no filter is set. Do not change any other file and do not delete anything. Run npm test and show the result.

It names the functions, the cases, one output file and a check to run. Junie wrote [five tests](web/test/scout-filter-edges.test.ts) and touched nothing else. Claude reviewed the file, all 141 unit tests passed, and we committed it unchanged ([`fa645a9`](https://github.com/greczilaszloadam-ux/turning-point/commit/fa645a9)).

The tests found no bug. They do pin down behavior that is easy to break, such as counting two series on the same date as two. When we opened a second Junie session in Air, it saw that the work was done and changed nothing.

Afterwards we wrote the project's rules for agents into [.junie/guidelines.md](.junie/guidelines.md): never commit match data, never delete files, keep the analysis deterministic, and report which tests were added.

## Bugs the agents caught

**A comeback that never happened.** We gave Gemini only a description of our rules, without the code, and asked for edge cases. Case 13 of [its 20](docs/EDGE_CASES.md) asked what happens if the winner is behind all game and only gets back to even gold at the end. Codex reproduced it: our detector called it a comeback. The rule now needs a real lead, and [a test](test/edge-cases.test.ts) covers the case ([`46bce08`](https://github.com/greczilaszloadam-ux/turning-point/commit/46bce08)).

**A game that lasted 209 hours.** While training the win-chance model, Claude found a game clock that read 752,154 seconds at the end of a match. That one value inflated the game's length. The loader now ignores forward jumps of more than ten minutes, and [a test](test/load.test.ts) feeds it that same number ([`939bb50`](https://github.com/greczilaszloadam-ux/turning-point/commit/939bb50)).

## What we rejected, and why

**Bug reports that were wrong.** Gemini marked five of its 20 cases as the most important. Claude checked those five against the code. Two were not bugs, one was already handled, one was mostly covered by an existing rule, and one was a small limit we documented. We changed no code for them. The triage did turn up a real bug in another case: a video link could point to a time before the recording started ([`c253603`](https://github.com/greczilaszloadam-ux/turning-point/commit/c253603)).

**Reading the game clock from the video.** To line up our data with a broadcast, Claude first tried text recognition on the clock in the picture. It read 11:25 as ":25". A wrong start time would send a coach to the wrong play, so we dropped the idea and removed the package. The app now compares the stream's published start time with the recorded start of the game. For Cloud9 against Shopify Rebellion on 12 September 2026, that gave second 6,091, the same as our hand measurement, and [a test](test/vodAnchor.test.ts) keeps it that way ([`67b1d40`](https://github.com/greczilaszloadam-ux/turning-point/commit/67b1d40)).

**A prep pack that was true but useless.** The app can show a one-week plan for a coach, written ahead of time by an AI agent. We tried a small model running on our own PC. Its answers did not follow the required format, so we added a repair step. One answer then passed our fact check, but gave advice built on lines like "lost 0 of 1". We did not ship it. The two packs in the demo were written by Claude.

## The rule we would keep

Code does the measuring, and AI only explains the result. Before a prep pack is shown, [a fact check](web/src/brief.ts) compares it with the measured data. Every number and game clock must appear there, every champion must belong to that team's data, and every film note must point to a real clip. [Its test](web/test/brief.test.ts) feeds in invented facts and expects answers like these:

```
Figure 9 is not in the measured data.
Game clock 12:34 is not in the measured data.
Film entry points at clip 42, which does not exist.
```

The local model showed us the limit of this check. It can catch an invented number, but it can't tell whether the advice is any good. A person still has to read it.

## Try it

Open the [demo](https://greczilaszloadam-ux.github.io/turning-point/), which runs on made-up match data, or run `npm ci`, `npm test` and `npm run demo`. There is more detail in the [AI workflow](docs/AI_WORKFLOW.md) and the [JetBrains log](docs/JETBRAINS.md).
