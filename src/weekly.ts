import {label, patterns, type Match} from './patterns.js';

/**
 * Weekly coach summary (TD-97c): a short, deterministic Markdown brief for the games in a date window.
 * Every line comes from the batch output (facts, decisive points, ahead-at-14); nothing is invented.
 */
export interface WeeklyOptions { team: string; to?: string; days?: number }

const clock = (s: number) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const day = (iso: string) => iso.slice(0, 10);

export function weekWindow(matches: Match[], to?: string, days = 7) {
  const dates = matches.map(m => day(m.date)).filter(Boolean).sort();
  const end = to ?? dates.at(-1);
  if (!end) return undefined;
  const start = new Date(Date.parse(end + 'T00:00:00Z') - (days - 1) * 86400000).toISOString().slice(0, 10);
  return {from: start, to: end};
}

export function decisiveLine(m: Match, team: string): string {
  const d = m.decisive;
  if (!d) return 'no single decisive point (lead changed hands or stayed close)';
  const who = d.side === 'C9' ? team : d.side === 'opponent' ? m.opponent : undefined;
  const what = d.type ? (who ? who + ' ' : '') + label(d.type) + (d.objective ? ' at ' + d.objective : '') : 'gold lead became decisive';
  return (d.kind === 'comeback' ? 'comeback from behind, ' : '') + 'decided at ' + clock(d.at) + ': ' + what;
}

export function weeklySummary(all: Match[], {team, to, days = 7}: WeeklyOptions): string {
  const w = weekWindow(all, to, days);
  if (!w) return '# Weekly coach summary\n\nNo games found. Run `npm run batch:c9` first.\n';
  const games = all.filter(m => day(m.date) >= w.from && day(m.date) <= w.to)
    .sort((a, b) => a.date.localeCompare(b.date) || a.gameNumber - b.gameNumber);
  const lines = [`# Weekly coach summary: ${team}`, '', `Games from ${w.from} to ${w.to} (${days} days).`, ''];
  if (!games.length) return lines.concat('No games in this window.', '').join('\n');
  const wins = games.filter(g => g.won).length;
  lines.push(`**Record:** ${wins}–${games.length - wins} in ${games.length} game${games.length === 1 ? '' : 's'}.`);
  const ahead = games.filter(g => g.aheadAt14 === true), behind = games.filter(g => g.aheadAt14 === false);
  lines.push(`**Ahead at 14:00:** ${ahead.length} game${ahead.length === 1 ? '' : 's'}, won ${ahead.filter(g => g.won).length}. ` +
    `**Behind at 14:00:** ${behind.length}, won ${behind.filter(g => g.won).length}.`, '');

  lines.push('## Games', '');
  const bySeries = new Map<string, Match[]>();
  for (const g of games) bySeries.set(g.seriesId, [...bySeries.get(g.seriesId) ?? [], g]);
  for (const [, list] of bySeries) {
    const first = list[0], w2 = list.filter(g => g.won).length;
    lines.push(`- **${day(first.date)} vs ${first.opponent}** (${first.tournament}), games ${w2}–${list.length - w2}`);
    for (const g of list) lines.push(`  - Game ${g.gameNumber} ${g.won ? 'W' : 'L'}: ${decisiveLine(g, team)}`);
  }
  lines.push('');

  const losses = games.filter(g => !g.won && g.decisive);
  if (losses.length) {
    lines.push('## Watch first in film session', '');
    for (const g of losses) lines.push(`- vs ${g.opponent}, game ${g.gameNumber}, ${clock(g.decisive!.at)}: ${decisiveLine(g, team)}`);
    lines.push('');
  }

  const p = patterns(games);
  lines.push('## Patterns', '');
  if (p.top.length) for (const t of p.top) lines.push(`- ${t.text}`);
  else lines.push('Too few games this week for a pattern (patterns need both wins and losses and several games behind each sentence).');
  lines.push('', '_Built from GRID match data by Turning Point. Patterns are associations, not causes._', '');
  return lines.join('\n');
}
