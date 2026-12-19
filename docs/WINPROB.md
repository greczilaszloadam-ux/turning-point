# Win-probability model

Logistic regression trained locally on the GRID LoL series (745 series, 1738 games; 2 games skipped
because they were shorter than 5 minutes or had no winner or gold data). One sample per game minute.
About one series in five is held out for testing (split by series id, so no game is in both sets).
Only these aggregate numbers are committed; no GRID events or per-game data are stored.

| Feature (team A − team B) | Weight |
|---|---|
| gold | 0.49892 |
| goldLate | -0.26684 |
| kills | 0.0784 |
| towers | 0.0239 |
| inhibitors | -0.14336 |
| dragons | 0.1919 |
| grubs | 0.04582 |
| heralds | -0.00309 |
| atakhans | 0.31014 |
| barons | 0.10273 |
| baronActive | 0.39407 |
| elderActive | 0.72046 |
| bias | 0.08409 |

## Hold-out results (298 games, 9805 minute samples)
- Brier score: 0.181 (lower is better; always saying 50% scores 0.25)
- Log loss: 0.528
- Accuracy: 71.3% overall, 70.1% at 15:00

| Predicted | Mean predicted | Actual win rate | Samples |
|---|---|---|---|
| 0.0%–10.0% | 4.6% | 3.3% | 721 |
| 10.0%–20.0% | 15.4% | 14.1% | 482 |
| 20.0%–30.0% | 25.3% | 22.5% | 644 |
| 30.0%–40.0% | 35.3% | 40.5% | 891 |
| 40.0%–50.0% | 45.5% | 44.0% | 1217 |
| 50.0%–60.0% | 53.9% | 57.3% | 2218 |
| 60.0%–70.0% | 64.6% | 65.1% | 992 |
| 70.0%–80.0% | 75.2% | 72.5% | 766 |
| 80.0%–90.0% | 84.9% | 81.7% | 810 |
| 90.0%–100.0% | 95.9% | 97.7% | 1064 |

This is an association model, not a cause: it says how often teams in a similar state went on to win.
