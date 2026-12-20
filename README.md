# Turning Point

## For judges

**Try it in a browser.** Open the hosted demo if you have the link. Click **Skip tour**, then **Scouting**. With **Blue Demo** selected, find **First Dragon** and click **08:10**. The game review opens at that capture. Select a nearby turning point to see why it ranked. All four games are fictional. Notes and tags stay in your browser.

**Run it locally.** With Node.js 22.15+ and npm, run `npm ci` and then `npm run demo` in the project root. Open the URL Vite prints. No GRID download, video, account or API key is needed.

**Build for a static host.** After `npm ci`, run `npm run build:demo` and serve `dist-demo/` over HTTP. The demo needs no API server.

### Inside the synthetic demo

Blue Demo banned Sunforge in all four games and opened with Starfall twice. Switch teams in **Scouting** to compare the opponent’s choices and results on each side.

[![Scouting shows Blue Demo’s draft tendencies, champion pool and first objectives](docs/img/scouting.png)](docs/img/scouting.png)

| Inspect a turning point | Take the report to draft prep |
| --- | --- |
| In **Comeback**, open **Why this moment?** for the 29:28 teamfight. Red Demo traded one death for four kills. | Choose **Scouting report ↓** to download a one-page summary of the selected team. Print the HTML or save it as a PDF. |
| [![Why panel with the teamfight rule, players and gold change at 29:28](docs/img/turning-point-why.png)](docs/img/turning-point-why.png) | [![Printable scouting report for Blue Demo with side win rates, bans and first picks](docs/img/scouting-report.png)](docs/img/scouting-report.png) |

## Demo details

### Build the static demo

The build works under a subdirectory such as `/turning-point/`. To preview it locally, run `npx vite preview --outDir dist-demo` and open the printed URL. The demo reads ten JSON files built from the committed synthetic fixtures.

The Playwright suite (`npm run e2e`) serves the build at `/turning-point/` with Vite preview and checks all ten JSON responses. For a repository already configured for Pages, the **Deploy synthetic judge demo** workflow runs only on manual dispatch. It publishes only `dist-demo/`. Pushing a commit never starts this workflow.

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

See the [JetBrains log](docs/JETBRAINS.md) and [AI workflow](docs/AI_WORKFLOW.md).

### Opponent scouting

Select **Scouting**, choose an opponent and click **Scouting report ↓**. Open the downloaded HTML and use **Print → Save as PDF** for a one-page summary. The report includes the team's record, first objectives, decisive phases, comeback wins and top turning points. Keep reports from licensed matches local.

When active rosters are available, the champion pool ranks champions by games played and shows team wins and losses for each. The report includes the five most played. Game review shows both lineups. Bans and incomplete draft attempts do not count as appearances. The demo uses [fictional lineups](scripts/demo-drafts.ts) for all four games.

**Draft tendencies** compares wins on each side and ranks the selected team's bans and opening picks. The first pick is that team's earliest champion selection by draft sequence, even if the other team picked first overall. Counts use games with recorded choices. Side win rates use games with a known side and result.

Run `npm run scout` from the project directory with the licensed starter available. This indexes valid finished LoL games for every team under the ignored `out/scout/` directory. Rebuild older indexes to include draft order and bans. Open **Scouting** in the top navigation and choose a team. The synthetic demo includes its own scouting data. Click a time to inspect the play on the game timeline. A **VOD** link opens the broadcast using its start offset and pauses. **Local** means no video is mapped.
