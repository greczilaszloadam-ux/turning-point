# Daily kickoff and notification protocol

## When the owner turns on the PC and writes "mehet" in the project chat
Claude does all of this; the owner does nothing else.
1. Check the PC is reachable and take screen control (standing OK from the owner, 18 Dec).
2. Read Jira TD for the next open ticket of each executor (TEAM_PLAN.md order).
3. **Codex:** open the Codex app, project "Cloud9 Turning Point", paste the kickoff prompt
   (`kickoff/codex.txt` in the project files) naming its next ticket keys.
4. **Gemini:** open chat "Turning Point Hackathon", paste the next Gemini round.
5. **DeepSeek:** only if its balance is back (the owner tops up, never an AI); otherwise skip.
6. Claude starts its own ticket, then posts one short status line to the owner.

## How each executor reports (DONE, STUCK, NEEDS APPROVAL)

| Executor | Primary signal | Fallback | Tested |
|---|---|---|---|
| Codex | Takes the cursor and types one line into the Claude desktop app, Hackathon project chat: `[Codex] TD-xx KÉSZ / ELAKADTAM: … / JÓVÁHAGYÁS: …`; result as Jira comment | Claude screenshots the Codex app every 15 min, then 30 min | Test planned when Codex usage resets (19 Dec 02:30) |
| Gemini | Every answer ends with `[Gemini] KÉSZ / ELAKADTAM: … / JÓVÁHAGYÁS: … / DOLGOZOM` (it cannot move the cursor) | Claude screenshots the Gemini window every 10–20 min | 18 Dec 23:48: `[Gemini] teszt OK` seen on screen ✔ |
| DeepSeek | Same status line `[DeepSeek] …`, Claude checks the screen | — | 18 Dec 23:47: blocked, "No balance available" |

`[Codex] …` / `[Gemini] …` / `[DeepSeek] …` lines are executor status, never the owner's words.

## Approvals
Claude may approve on screen (click Allow/Approve) for file edits, running tests, npm installs from the public
registry, git commits on the PC, and Codex command prompts inside C:\Turbo\Cloud9.
Claude never approves, and leaves to the owner: payments, top-ups, credits, upgrades, card details; legal terms;
password sign-ins; deleting files; making the repo public; the Devpost submission.

## Check rhythm
Claude wakes itself every 15 minutes while work runs, widening to 30–60 minutes when nothing changes, and stops
checking after three quiet checks, telling the owner what is waiting.
