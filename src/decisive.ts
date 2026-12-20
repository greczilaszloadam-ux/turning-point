// First decisive moment of a game (TD-83 reference implementation by Claude).
// Pure functions, no I/O. Port into the real codebase as-is.

export interface DiffSample { t: number; diff: number } // diff = winner gold - loser gold
export interface RankedMoment { id: string; t: number; score: number; type: string }

export interface DecisiveResult {
  /** Game-clock second at which the game was decided, or null if it cannot be determined. */
  t: number | null;
  kind: 'comeback' | 'steady-lead' | 'behind-win' | 'undetermined';
  /** The ranked moment chosen as "the first decisive moment" (best score within the window). */
  momentId: string | null;
}

/** Median of 3 to remove single-sample spikes (same filter as the chart). */
export function median3(s: DiffSample[]): DiffSample[] {
  return s.map((x, i) => {
    if (i === 0 || i === s.length - 1) return x;
    const v = [s[i - 1].diff, x.diff, s[i + 1].diff].sort((a, b) => a - b)[1];
    return { t: x.t, diff: v };
  });
}

/**
 * Decision point:
 *  - comeback / back-and-forth: the last time the winner's lead crossed from <= 0 to > 0
 *    (after that the loser never led again);
 *  - steady lead (winner never behind after `ignoreBeforeS`): the first time the winner's lead
 *    reached `steadyLead` gold and never fell back to <= 0 afterwards.
 * Moments from windowS before to afterS after that time are candidates; the highest score wins (ties: earliest).
 * Edge cases from Gemini's review: tiny crossings (minLead), behind-win, remakes (minGameS), modest stomps.
 */
export function firstDecisiveMoment(
  samples: DiffSample[],
  moments: RankedMoment[],
  opts: { steadyLead?: number; minLead?: number; trailMargin?: number; windowS?: number; afterS?: number; ignoreBeforeS?: number; minGameS?: number; excludeTypes?: string[] } = {},
): DecisiveResult {
  const steadyLead = opts.steadyLead ?? 2000;
  const minLead = opts.minLead ?? 500; // a lead change only counts once the new lead is meaningful
  // Being 1 gold behind at 2:30 is not "trailing": only a real deficit makes the win a comeback.
  const trailMargin = opts.trailMargin ?? 500;
  const afterS = opts.afterS ?? 15; // the cause comes before the gold crossing: look back windowS, ahead only afterS
  const minGameS = opts.minGameS ?? 300; // remakes and very short games have no decisive moment
  const windowS = opts.windowS ?? 60;
  const ignoreBeforeS = opts.ignoreBeforeS ?? 120;
  const exclude = new Set(opts.excludeTypes ?? ['base-push', 'inhibitor', 'nexus']);

  const s = median3([...samples].sort((a, b) => a.t - b.t)).filter((x) => x.t >= ignoreBeforeS);
  if (s.length < 2 || s[s.length - 1].t < minGameS) return { t: null, kind: 'undetermined', momentId: null };
  // A decisive gold lead must survive to the final sample.
  const finish = s[s.length - 1].diff;
  if (finish === 0) return { t: null, kind: 'undetermined', momentId: null };

  let lastNonPositive = -1;
  for (let i = 0; i < s.length; i++) if (s[i].diff <= -trailMargin) lastNonPositive = i;

  let t: number | null = null;
  let kind: DecisiveResult['kind'] = 'undetermined';
  if (lastNonPositive >= 0) {
    if (finish < 0) return { t: null, kind: 'behind-win', momentId: null };
    const ahead = s.slice(lastNonPositive + 1).filter(x => x.diff > 0);
    t = (ahead.find(x => x.diff >= minLead) ?? ahead[0]).t;
    kind = 'comeback';
  } else {
    // Never behind: first time the lead reached steadyLead, else half of it (early surrender at a modest lead).
    const x = s.find((v) => v.diff >= steadyLead) ?? s.find((v) => v.diff >= steadyLead / 2);
    if (x) { t = x.t; kind = 'steady-lead'; }
  }
  if (t === null) return { t: null, kind: 'undetermined', momentId: null };

  const cands = moments
    .filter((m) => !exclude.has(m.type) && m.t >= t! - windowS && m.t <= t! + afterS)
    .sort((a, b) => b.score - a.score || a.t - b.t);
  return { t, kind, momentId: cands[0]?.id ?? null };
}
