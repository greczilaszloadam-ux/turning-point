# JetBrains usage log

Record completed work and dated evidence here for the Devpost submission. Keep screenshots limited to source code, synthetic tests and aggregate results.

## 2026-12-18 · Opened the project in WebStorm 2026.3.2

The Windows launcher encountered a lock from the running instance. We used **Open** in that instance, selected only the `turning-point` folder and inspected the project tree and rendered README. The run selector displayed **Batch Cloud9 Kia**. We left parent-folder trust and Microsoft Defender exclusions unchecked.

The shared [run configurations](../.run/) point to npm scripts in [package.json](../package.json).

| WebStorm configuration | npm script | Purpose |
| --- | --- | --- |
| Tests (vitest) | `test` | Run the synthetic test suite |
| Typecheck | `typecheck` | Check TypeScript without emitting output |
| Dashboard (vite dev) | `dev` | Start the local dashboard |
| Batch Cloud9 Kia | `batch:c9` | Generate local timelines and aggregate counts |

## 2026-12-18 · Test evidence

Claude selected **Tests (vitest)** in WebStorm and ran it at 21:47:55 local time. The Run panel showed Vitest 2.1.9 passing 15 tests across five files in 1.39 seconds. The process exited with code 0. Codex verified the panel and saved two views of this same run with Windows CopyFromScreen. These counts describe the suite at TD-82.

![Project tree, README and successful exit](img/webstorm-project-20261218-215227015.png)

![WebStorm Run panel showing the five test files and fifteen passing tests](img/webstorm-tests-20261218-215145607.png)

## 2026-12-20 · JetBrains Air and Junie

WebStorm 2026.3.2 ships JetBrains Air (the **New Session** button in the top bar and the **Agents** tab). We added two agents there:

- **Codex** as an ACP agent, signed in with the developer's ChatGPT account.
- **Junie** (Junie Lite, signed in with the developer's JetBrains account).

Junie received one scoped task: write edge-case tests for the Scouting filters without touching source files. It wrote [web/test/scout-filter-edges.test.ts](../web/test/scout-filter-edges.test.ts) with five tests (team with no games, `lastSeries` larger than the number of series, a patch the team never played, two series on the same date, an empty filter label). We reviewed the file, ran the suite (141 Vitest tests passing at that commit) and committed it unchanged. A second Junie session opened in Air found the task already done and changed nothing. The rules Junie follows in this project are in [.junie/guidelines.md](../.junie/guidelines.md); [AI_WORKFLOW.md](AI_WORKFLOW.md) describes the whole agent workflow.

The shared run configurations live in [.run/](../.run/), the project-level format WebStorm reads, so there is no `.idea/` folder in the repository. Seven are committed: Tests (vitest), Typecheck, Dashboard (vite dev), Batch Cloud9 Kia, Build what-if corpus, Train win probability and Weekly summary Cloud9 Kia.

## 2026-12-29 · Junie writes a feature

Junie wrote the **Copy plan** button in the draft room: a coach copies the current bans, picks and locked champions as text and pastes it into the team chat. We used the Junie 26.12.2 command line tool that WebStorm had installed, signed in with the developer's JetBrains account. Junie's own log names the model `gpt-6-luna`. The run took under three minutes (22:47:26 to 22:50:12 local time) and one prompt. Claude started the run and checked the result. This was the prompt:

> Read .junie/guidelines.md first. Work only in this repository.
>
> Task: let a coach copy the current draft plan as text.
>
> 1. Add web/src/draftPlan.ts with one pure function, draftPlanText(d), where d is a SeriesDraft from web/src/draftLab.ts. Return plain text a coach can paste into Discord:
>    - first line: "<our team> vs <opponent> · Game <n> of 5"
>    - one line per earlier game with its locked picks, for both teams
>    - our bans, our picks, their bans, their picks for the current game, in draft order. Write "none yet" when a list is empty.
> 2. Add a "Copy plan" button at the end of .draft-tools in web/src/Draft.tsx. Copy with navigator.clipboard.writeText, then show "Copied" for two seconds. If copying fails, show "Copy failed. Select the text instead." and the text in a read-only textarea.
> 3. Add web/test/draft-plan.test.ts with at least four tests: an empty draft, a half-finished draft, game 3 with locked picks, and a skipped ban.
>
> Do not change any other behaviour. No new packages. Then run npm run typecheck and npm test, and report the results.

Junie created [web/src/draftPlan.ts](../web/src/draftPlan.ts) and [four tests](../web/test/draft-plan.test.ts), and changed [Draft.tsx](../web/src/Draft.tsx) and [draft.css](../web/src/draft.css). File hashes from before and after the run show no other changes. It ran the type check and the tests itself: 175 tests in 41 files passed. We repeated both and got the same result.

Claude reviewed the code and we committed it as Junie wrote it. Claude then added [a browser test](../e2e/draft.spec.ts) that reads the clipboard and also blocks it, to see the fallback text box. One thing Junie left open: a skipped ban does not appear in the copied text.

![Draft room after pressing Copy plan, with four bans on the board](img/draft-copy-plan.png)

The two earlier Junie sessions in WebStorm's Agent Sessions panel, photographed the same evening. The command line run is not in this list.

![WebStorm Agent Sessions panel with the two Junie sessions](img/webstorm-junie-sessions-20261229.png)
