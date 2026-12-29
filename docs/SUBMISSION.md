# Submission text

Draft of 29 December 2026, checked against commit 81e3b2b. The video narration is in [video/scenes.cjs](../video/scenes.cjs).

## Devpost text

**Tagline**

Fearless draft prep for Cloud9, with the games behind every idea.

### Inspiration

Before a best of five, a coaching staff has two questions. What does this opponent pick and ban again and again? And what will they do in game four, when thirty champions are gone? The answers are spread over spreadsheets and hours of broadcasts. We wanted one page that answers both and lets a coach check the games it used.

### What it does

**Plan a Fearless series.** The draft room opens first. Load Cloud9’s last series against LYON and you are planning game four with 30 champions locked. Each step shows ban or pick ideas with their counts and links to the broadcasts of those games.

**See how an opponent changes from game 1 to game 5.** LYON picked Azir in 7 of 28 first games and in none of their 26 games three to five. Their Pantheon bans went from 5 of 28 to 10 of 26.

**Question a ban before you spend it.** LYON won 7 of 9 games with Ezreal and 7 of 9 when it was banned. The page shows 95% ranges and says that these games do not prove the ban helps.

**Scout yourself.** 43% of Cloud9’s last 300 picks and bans were in the model’s first three guesses. The page lists the easiest ones to guess.

**Go from a habit to the play.** Scouting shows gold leads, first objectives, the early jungle route and the plays worth watching. One click opens the game review at that second, with the rule that marked the moment. With real match data and a linked video, the broadcast opens there too.

**Take it to the team.** Copy the draft plan as text for the team chat, or download a printable scouting report.

The hosted draft room uses 643 real 2026 LCS and LEC drafts from Leaguepedia (CC BY-SA 3.0). The other demo pages use fictional matches and say so.

### How we built it

Turning Point is written in TypeScript with React and Vite, in WebStorm. Seven shared run configurations cover the tests, type check, dashboard and data jobs.

One developer set the priorities and decided what to publish. AI agents wrote most of the code. Claude and Codex did the largest part, and Gemini drafted edge cases and interface text. JetBrains’ agent Junie wrote five filter tests, and later the Copy plan button with four more tests, from one prompt in under three minutes. We reviewed Junie’s code and committed it unchanged.

The draft model is a set of small linear models that run in the browser. It is fitted on public Leaguepedia drafts from 2025 and tested on 2026 games, and each prediction uses only earlier games. Turning points come from fixed rules, so the app can show the rule and the threshold behind each one. The app makes no language model calls while it runs.

GRID match data stays on our machine. A guard script checks that it does not enter the repository. The project has 184 unit tests and 25 browser tests.

### Challenges we ran into

- **Honest numbers.** Small samples look convincing. We show counts and ranges, and we say when they prove nothing.
- **A public demo without licensed data.** We refitted the draft model on public drafts and left the model fitted on GRID games out of the hosted build.
- **Dirty clocks.** One game clock read 752,154 seconds. The loader now ignores forward jumps of more than ten minutes.
- **Video timing.** Leaguepedia’s links open about 25 seconds after the game clock starts, so we move them back by that much. We measured this on 29 games, not on every team.

### Accomplishments that we’re proud of

On 641 drafts from 2026, the real pick or ban was in the model’s first three guesses 40% of the time. A popularity list reached 23%. Anyone can check the model without licensed data: `npm run draft:check` tests it on 491 of those public drafts.

### What we learned

The win chance is right in 67% of those games, and team form alone also reaches 67%. The champions added almost nothing. We kept the number and wrote “mostly team form” next to it, because a coach should know that before trusting it.

### What’s next for Turning Point

We want to test the draft room with coaches. After that, we would add what public drafts cannot show, such as scrims and roster changes, and check the broadcast timing for more teams.

**Built with**

typescript, react, vite, node.js, vitest, playwright, webstorm, junie, jetbrains-air, youtube-iframe-api, grid-esports-data, leaguepedia

## Form fields

### Main technology requirement

Turning Point was built in WebStorm. We ran the tests from WebStorm, and the repository holds seven shared run configurations in .run/. We used JetBrains Air inside WebStorm to run Junie and Codex. Junie wrote five edge-case tests for the Scouting filters on 20 December. On 29 December, Junie’s command line tool wrote the Copy plan button and four tests from one prompt. We reviewed both and committed Junie’s code unchanged. The prompts, dates and screenshots are in docs/JETBRAINS.md.

### Methodology write-up

1. Draft data: 643 public 2026 LCS and LEC drafts from Leaguepedia feed the hosted draft room. A fetch script rebuilds the file.
2. Next step: four small linear models, one per draft phase, rank the open champions from recent popularity, team habits, open roles and earlier bans in the series. Fitted on 2025 drafts, tested on 641 games from 2026: 40% in the first three guesses, against 23% for a popularity list.
3. Win chance: recent form, side, first selection, champion strength and team practice. Right in 67% of the test games. Team form alone also reaches 67%, and the app says so.
4. Ban question: results with and without a champion, in that game and the next, with 95% Wilson ranges and a note when they overlap.
5. Match data: a loader turns GRID events into timelines. Fixed rules mark gold swings, objectives, teamfights, throws and base pushes. Each moment shows its rule and threshold.
6. Video: links use the broadcast start and the game clock. Starts marked auto are estimates, and a manual Sync corrects them.

### Testing instructions

No account, key or download is needed.

1. Open https://greczilaszloadam-ux.github.io/turning-point/ and click **Skip tour**. The Draft room opens with real public drafts.
2. Click **Load our last series**. You are planning game 4 of Cloud9 vs LYON with 30 champions locked.
3. Click **Ban** next to an idea. The page moves to LYON’s turn. A link under an idea opens that game’s broadcast.
4. Scroll to **How LYON change through a series**, then **What if we ban it?** and choose Ezreal.
5. Click **Copy plan** and paste the text anywhere.
6. Open **Scouting** (fictional matches). Under **Habits and film**, click **29:50**. The game review opens at that moment. Open **Why this moment?** below it.

To run it locally: Node.js 22.15 or newer, then `npm ci` and `npm run demo`. Tests: `npm test` (184) and `npm run e2e` (25). Model check: `npm run draft:check`.

## Gallery captions

1. [draft-room](img/draft-room.png): Game 4 of Cloud9 vs LYON with 30 champions locked. Every idea shows its counts and games.
2. [draft-series-shift](img/draft-series-shift.png): How LYON’s picks and bans change from game 1 to game 5.
3. [draft-ban-impact](img/draft-ban-impact.png): Results with and without a champion, and what opponents can read about Cloud9.
4. [scouting-overview](img/scouting-overview.png): Scouting an opponent, with an AI-written game plan checked against the data. Fictional matches.
5. [jungle-route](img/jungle-route.png): Where the enemy jungler goes in the first five minutes. Fictional matches.
6. [game-review](img/game-review.png): The gold curve and the moments that decided the game. Fictional match.
