# Turning Point – team plan to submission

Goal: every idea from the improvement review ships by **10 Jan 2027** (deadline 12 Jan 2027 20:00 Budapest).
Feature freeze **6 Jan**. Tickets live in Jira project TD (TD-86 … TD-99).

## Who does what

| Executor | Works through | Tickets |
|---|---|---|
| **Claude** | cloud session + PC folder access + screen control | TD-87 win-probability model + ranking, TD-97 "what if", replay live mode, weekly summary; reviews and merges all work, syncs GitHub after `npm run guard` |
| **Codex (ChatGPT app)** | Codex desktop app, project "Cloud9 Turning Point", folder C:\Turbo\Cloud9 | TD-86, TD-88 … TD-96, TD-85 |
| **Gemini** | Gemini desktop app, chat "Turning Point Hackathon" (Claude pastes prompts, copies answers) | TD-98 (demo scenario spec, UX copy, accessibility spec), later: diff reviews, video script v2, Devpost text v2 |
| **DeepSeek** | DeepSeek Harness desktop app | TD-99 edge-case tests + README check. **Blocked: account has no balance (18 Dec 23:47).** Only the owner may top up; until then Claude or Codex covers TD-99. |

## Schedule

| Phase | Dates | Codex | Claude | Gemini |
|---|---|---|---|---|
| A | 19–20 Dec | TD-86 demo data pack (highest) | TD-87 win-probability model | TD-98 specs + copy |
| B | 21–24 Dec | TD-88 "Why this moment?", TD-89 film session, TD-90 shortcuts + onboarding, TD-91 accessibility | TD-87b ranking by win-prob swing, review | review Codex diffs |
| C | 27 Dec – 2 Jan | TD-92 scouting, TD-93 share page, TD-94 search, TD-95 draft/patch + player view | TD-97a what-if, TD-97c weekly summary | review, test ideas |
| D | 2–5 Jan | TD-96 compare + drawing | TD-97b replay live mode, integration | video script v2 |
| E | 6–10 Jan | TD-85 Playwright smoke + demo path | release checklist, GitHub sync | Devpost text v2, YouTube text |

Dependencies: TD-88 and TD-90 use Gemini's copy; TD-91 uses Gemini's accessibility spec; TD-86 uses Gemini's scenario spec;
TD-97 and the win-prob parts of TD-88 need TD-87; TD-94 playlists reuse TD-89; TD-97c reuses TD-93.

Owner-only steps (never done by an AI): paying, credits, upgrades, cards; accepting legal terms; password sign-ins;
making the GitHub repo public; recording the voice of the video if wanted; pressing Submit on Devpost.

## Standing rules for every executor
- Free only. Never top up, buy, upgrade or enter card details. No LLM/API calls that cost money.
- Never delete anything. Work only inside C:\Turbo\Cloud9.
- Never commit GRID raw data or per-event extracts. `npm run guard` before every commit.
- Commit locally on the PC (master). Claude reviews and syncs to GitHub.
