# Turning Point

![From an opponent's scouting page to the exact turning point and the rule behind it (synthetic demo data)](docs/img/scouting-to-moment.gif)

*Scouting → one click on a ranked clip → the game review opens at that second and explains why it ranked. Fictional demo data; with real matches the same click also jumps the YouTube broadcast to that second.*

## For judges

**Try it in a browser.** Open the hosted demo: https://greczilaszloadam-ux.github.io/turning-point/ Click **Skip tour**: the app opens in the **Draft room**, with 643 real 2026 LCS and LEC drafts from Leaguepedia. Click **Load our last series** to plan game 4 of Cloud9 vs LYON with 30 champions locked, then click a ban idea and follow a link to the broadcast. Next, open **Scouting** (fictional matches). With **Blue Demo** selected, expand **First Dragon** under **Macro profile** and click **08:10**. The game review opens at that capture. Select a nearby turning point to see why it ranked. The four games outside the draft room are fictional. Notes and tags stay in your browser.

**Run it locally.** With Node.js 22.15+ and npm, run `npm ci` and then `npm run demo` in the project root. Open the URL Vite prints. No GRID download, video, account or API key is needed.

**Check the draft model yourself.** `npm run draft:check` tests it on 491 real public drafts, with no GRID data. See [docs/DRAFT_MODEL.md](docs/DRAFT_MODEL.md#check-it-yourself-without-grid-data).

**Build for a static host.** After `npm ci`, run `npm run build:demo` and serve `dist-demo/` over HTTP. The demo needs no API server.

### Inside the synthetic demo

Blue Demo banned Sunforge in all four games and opened with Starfall twice. Click **Starfall** in **Highest presence** to see all four picks. Open **103 G2** to review that game, or select a time under **Recommended VOD clips** to jump directly to a play.

[![Scouting shows Blue Demo’s draft, gold leads, first objectives, habits and ranked plays](docs/img/analyst-scouting.png)](docs/img/analyst-scouting.png)

| Inspect a turning point | Take the report to draft prep |
| --- | --- |
| In **Comeback**, open **Why this moment?** for the 29:28 teamfight. Red Demo traded one death for four kills. | Choose **Scouting report ↓** to download a printable brief on the selected team (up to three A4 pages): a 0–100 threat rating with its four parts, the AI prep pack, draft and macro charts, and the film to watch. Print the HTML or save it as a PDF. |
| [![Why panel with the teamfight rule, players and gold change at 29:28](docs/img/turning-point-why.png)](docs/img/turning-point-why.png) | [![Printable scouting report for Blue Demo with side win rates, bans and first picks](docs/img/analyst-report.png)](docs/img/analyst-report.png) |

## Features

[![Draft room: game 4 of Cloud9 vs LYON with 30 champions locked and three ban ideas](docs/img/draft-room.png)](docs/img/draft-room.png)

*Game 4 of Cloud9 vs LYON in the draft room, on public Leaguepedia drafts.*

**Draft**
* **Fearless draft room (opens first):** plan a best of five step by step. Champions used earlier are locked, every idea shows its counts, and links open the games behind it. **Copy plan** turns the board into text for the team chat.
* **What they do next:** the model's first three guesses contain the real pick or ban 40% of the time on 641 unseen drafts, against 23% for a popularity list. See [docs/DRAFT_MODEL.md](docs/DRAFT_MODEL.md).
* **Game 1 to game 5:** how an opponent's picks, bans and comfort champions change as the pool shrinks.
* **What if we ban it?** Their results with and without a champion, in that game and the next, with 95% ranges and a plain warning when the sample proves nothing.
* **Self-scouting:** how easy Cloud9's own picks and bans are to guess, and which ones give them away.
* **Live win chance:** updates with each pick. Mostly team form, and the page says so.

**Scout**
* **Early jungle route:** where the opponent's jungler goes until 5:00, the first camp by side and the first lane with a kill.
* **Scouting view (opens first):** an opponent's highest-presence champions (picks and bans), comfort picks by role, first picks per side, blue and red side win rates, gold difference at 10/15/20 minutes, first objectives, habits with "X of Y games" counts and the highest-impact plays to review.
* **AI prep pack:** an AI agent reads the measured scouting numbers and writes the coach's week: how the opponent wins and loses, a three-champion ban plan with reasons, film to watch with timestamps, and three practice drills. A deterministic fact check rejects any figure, champion or game clock that is not in the data, and the pack is written ahead of time (`npm run brief`), so the app never calls a language model while it runs. See [docs/AI_WORKFLOW.md](docs/AI_WORKFLOW.md#ai-prep-pack).
* **Fearless Draft band:** one line listing every champion already played by either team in the opponent's latest series, so you can see what is locked for the next game.
* **Printable scouting report:** an A4 brief for draft prep (up to three pages). It opens with a 0–100 threat rating split into early game, objective control, closing and comeback threat, each explained in one sentence, then the AI prep pack, draft and gold charts and the film to watch. Save it from the browser as PDF.
* **Search and compare:** search across games and compare two games on one gold-difference scale with 10/15/20/25-minute checkpoints.

**Review**
* **Click-to-VOD:** deterministic turning-point detection (gold swings, objectives, teamfights, aces, throws and comebacks, base pushes) linked to the second in the official YouTube broadcast.
* **Film session:** queue tagged moments, step through them with keyboard shortcuts (J/K, T, N, P) and draw on the paused video.
* **Replay live:** play a game back at 10-60x with the clock, gold and moments appearing as they happen.

**Explain**
* **Why this moment?** The rule that fired, its threshold, players nearby, patch and draft, gold before and after, and the win-chance change from a local model.
* **What-if:** the most similar situations from other pro games and how they ended.

**Share**
* HTML and print-to-PDF review sheets, Discord text and a weekly coach summary from the CLI.

## Limitations and honest notes

* **Match data:** GRID data is licensed for the hackathon and is not in this repository. `npm ci && npm run demo` runs the fictional synthetic dataset, plus real public drafts in the draft room.
* **Public drafts:** `data/public-drafts.json` and `data/vods-wiki.json` build on [Leaguepedia](https://lol.fandom.com) data and are licensed [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), not under the code licence.
* **Wards:** the feed has no ward placements, so the app does not show them.
* **VOD sync:** live-stream archives get an automatic start estimate from the YouTube stream start and the GRID game start (labelled `auto`). Edited uploads need one manual **Sync**.
* **Win chance:** a simple local logistic-regression model with 71% accuracy on held-out series. It shows historical associations, not causes.
* **Draft data:** champion pools, bans and roles appear only where the GRID feed records them. Roles are estimated from items and early lane positions.

## Demo details

### Build the static demo

The build works under a subdirectory such as `/turning-point/`. To preview it locally, run `npx vite preview --outDir dist-demo` and open the printed URL. The demo reads eleven JSON files built from the committed synthetic fixtures and one file of public Leaguepedia drafts.

The Playwright suite (`npm run e2e`) serves the build at `/turning-point/` with Vite preview and checks all twelve JSON responses. For a repository already configured for Pages, the **Deploy synthetic judge demo** workflow runs only on manual dispatch. It publishes only `dist-demo/`. Pushing a commit never starts this workflow.

### Explore the scenarios

The SYNTHETIC dashboard offers Stomp, Comeback and Throw (two games). Try the Comeback fight around 29:30, select a moment and open Review mode. All players, positions, gold totals and events are fictional. The generator reads only [the scenario specification](docs/DEMO_SCENARIOS.md). Run `npm run demo:data` to recreate the three committed NDJSON files with the same seed. The regular loader and detector process those fixtures at startup. The separate `npm run dev` workflow below uses your local licensed dataset.

## Overview

Turning Point helps a League of Legends coach review a match. It streams local GRID events into a game timeline, ranks up to ten moments per game and plots them on a gold-difference chart. Select a moment to inspect the reason and jump to the corresponding public broadcast when a video is available. The rules run locally and require no model, paid service or API key.

The following instructions cover the optional dashboard for licensed match data. The synthetic demo and `npm test` work without it.

## Get the data

**GRID data is licensed for the hackathon only and is not redistributed here.** Obtain your own copy from the [official Cloud9 GRID starter](https://github.com/cloud9esports/stl-hackathon-2026-grid-starter) under its terms. Keep the starter, this project and generated output in separate sibling folders. For a fresh setup, run the following from the parent of `turning-point`. Skip the clone if you already have the data.

```powershell
git clone --filter=blob:none --sparse https://github.com/cloud9esports/stl-hackathon-2026-grid-starter.git
git -C stl-hackathon-2026-grid-starter sparse-checkout set lol meta
cd turning-point
```

The loader expects `lol/events_<id>_grid.jsonl.zst`, `lol/series.csv`, `meta/games.csv` and `meta/teams.csv`. Set `STL_DATA_DIR` to an absolute path to the starter root if it lives elsewhere.

## Run locally

Use Node.js with built-in Zstandard support (Node 22.15+ on the 22 line, tested on 26.15.0) and npm. Check support with `node -p "typeof require('node:zlib').createZstdDecompress"`. It should print `function`.

```powershell
npm install
npm run typecheck
npm test
npm run tp -- batch --team "Cloud9 Kia"
npm run dev
```

Open [the local dashboard](http://127.0.0.1:5173/) at the address printed by Vite. Choose a series and game. The list starts in time order. **By impact** ranks the same set by score. Broadcast links and start offsets are in `data/vods.json`. Treat offsets marked `auto` as estimates. YouTube playback requires internet access. If the video drifts, pause at a visible game clock, enter the clock in seconds and click **Sync**. Replays can hide the live clock. The player adds completed pause durations to the game-start offset.

## Review a game

Choose **Review mode** for a chronological walkthrough. Use **Prev** and **Next** or the arrow keys outside the form fields. Add a tag and a note to each moment. Annotations stay in localStorage for this browser and origin. **Export review sheet** downloads a Markdown file for the selected game with pause-adjusted video links where available. Keep sheets local and outside Git.

Press **?** for shortcuts or to replay the introductory tour. **J/K** step forward and back, **Space** plays or pauses a linked video, **T** focuses the tag, **N** focuses notes, **E** exports the sheet and **P** opens or exits a film session. Text fields keep their editing keys. Space activates the focused control when navigating by keyboard.

## Film sessions

Tag moments in Review mode, then choose **Play film session** and a tag. **Start session** plays that series in game and clock order, with up to ten seconds on either side of each moment. Previous, Next, Replay clip and Skip clip control playback. Unlinked moments stay available for manual review. **Export playlist** saves a local Markdown list with timestamped links where available. Do not publish the sheet or commit it to Git.

## Compare patterns

After the Cloud9 Kia batch, open **Patterns**. Filter by tournament or series. The tables count ranked moments in wins and losses. Each highlight compares the share of games containing a particular event for one side, using the largest percentage-point gaps across distinct moment types. Expand a highlight to inspect the supporting games. Games without a linked VOD still have a chart and review sheet.

## CLI reference

Run commands from this folder. npm compiles the CLI before each run. You can also generate a single series without running the batch.

| Command | Local result |
| --- | --- |
| `npm run tp -- timeline 3000378` | Streams the compressed series, prints a game summary and writes `../out/3000378.json`. |
| `npm run tp -- points 3000378` | Reads the feed, prints ranked moments and writes `../out/3000378-points.json`. |
| `npm run tp -- batch --team "Cloud9 Kia"` | Generates both files for each matching series with finished, valid games. Prints aggregate statistics. Inspect `../out/batch-Cloud9-Kia.json` locally for outliers and failures. |

Regenerate both outputs after changing the loader or detector. Keep raw feeds, generated timelines, moment files and any per-event exports out of Git. The [MIT licence](LICENSE) covers the project code. GRID data and broadcast media remain subject to their own terms.

## How to interpret a moment

The [detector](src/detect.ts) applies a three-sample median to the gold difference. A swing needs a change of at least 1,500 in 60 seconds that holds for 30 seconds within 30% of the gain. A comeback requires a peak lead of at least 3,000 followed by a lead change. Teamfights group three or more kills within 20 seconds. The detector also checks objective trades, aces and base structures. A base race uses a proxy that requires the winning side to lose an inhibitor within 45 seconds before the Nexus falls. These are review prompts. Scores and counts reflect the rules and top-ten cap.

## Reading the map

The schematic uses blue for Cloud9 Kia and orange for their opponent. Hover over the map for participant names. Kills show the killer and victim, objectives show the acting player, and fights and pushes use each participant’s first recorded position during that sequence. A gold swing or comeback shows a team snapshot at the sampled time. An inhibitor credited to a team without a player uses a labeled snapshot of the credited team. Missing positions stay unplotted.

Same-team inhibitors within 60 seconds of the first are grouped before ranking. A won fight or qualifying Baron within the preceding 45 seconds joins that push. A lone inhibitor with no setup stays separate. The marker is at the first inhibitor. The chart and Patterns tab use the resulting ranked list.

## Verification and project notes

`npm test` runs Vitest on synthetic inputs without the starter data. For the standalone video check, leave the dashboard running on port 5173 and start `npm run dev:vod -- --port 5188` in a second terminal. Compare each selected target with the broadcast clock.

See the [JetBrains log](docs/JETBRAINS.md) and [AI workflow](docs/AI_WORKFLOW.md). The [submission text](docs/SUBMISSION.md) and the [scripts behind the demo video](video/README.md) are here too.

### Opponent scouting

Select **Scouting**, choose an opponent and click **Scouting report ↓**. Open the downloaded HTML and use **Print → Save as PDF** for a printable brief. Select an underlined champion in the app or HTML to see that team's games with the pick. Keep the app running for game review links. Keep licensed reports local.

- **Draft.** Presence counts games in which the team picked or banned a champion. The champion pool shows wins and losses for active picks only. First picks use the team's earliest recorded choice on each side. Comfort picks use the most played champion in each role, with ties sorted by name. Roles are estimated from items and early lane positions. Each role's count excludes uncertain assignments. The demo uses [fictional lineups and roles](scripts/demo-drafts.ts).
- **Macro.** Positive gold means the selected team led. Each average uses the last filtered sample at or before the checkpoint, up to 30 seconds old. Ties and missing samples are excluded from ahead and behind win rates. Throws are losses among games with a lead of at least 3,000 gold. Comebacks are wins among games with a deficit of at least 3,000. First-objective rates use games with a recorded first capture.
- **Habits and clips.** Each observation shows its count and eligible sample. The five highest impact scores across both teams determine the clip list. Click the game clock in Scouting to review a play. A **VOD** link accounts for the game start and pauses. **Local** means no synced video is available.

Run `npm run scout` with the licensed starter available to build or refresh the team index under the ignored `out/scout/` directory. Rebuild older indexes for role estimates and gold checkpoints. The synthetic demo includes its own scouting data.
