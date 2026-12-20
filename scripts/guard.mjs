// Licence guard (TD-84): GRID data is hackathon-only and must never be committed.
// Fails if a tracked file looks like raw GRID data, generated output, a secret or a local path.
// Usage: node scripts/guard.mjs            -> checks tracked files (git ls-files)
//        node scripts/guard.mjs --history  -> also lists every path ever committed (git log --all)
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync, statSync} from 'node:fs';

const git = (...args) => execFileSync('git', args, {encoding: 'utf8', maxBuffer: 64 << 20});
const BAD_EXT = /\.(zst|jsonl|ndjson\.zst|parquet)$/i;
const BAD_DIR = /(^|\/)(out|dist|dist-demo|node_modules|stl-hackathon-2026-grid-starter)\//;
const MAX_BYTES = 1 << 20;
// Our own synthetic fixture is allowed to look like the feed.
const ALLOW_PAYLOAD = new Set(['test/fixture.ndjson', 'scripts/guard.mjs']);
// Only exact reviewed synthetic fixtures qualify. A renamed or altered feed still fails.
const DEMOS = new Map([
  ['demo/101-stomp.ndjson','63b68898db15c03eed56e3633cb7c0aff1e9343f1e47523288b831d0fb95f5d9'],
  ['demo/102-comeback.ndjson','8baed0c10cffde3b4a45610a5f18eb42b180f0edc2fe207b870233ae69074cea'],
  ['demo/103-throw.ndjson','ec225a8b156d479dfc46c0276058fdf37715dee697ea4782790d171424da03f8']
]);
const PAYLOAD = /"(seriesState|sequenceNumber|seriesStateDelta)"/;
const SECRET = /(gh[pousr]_[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{30,}|sk-[A-Za-z0-9]{20,}|xox[abp]-[A-Za-z0-9-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)/;
const EMAIL = /[A-Za-z0-9._%+-]+@(?!example\.)[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const LOCAL_PATH = /[A-Za-z]:\\\\?Users\\\\?[^\\\s"']+|\/home\/[a-z][a-z0-9_-]+\/|\/Users\/[A-Za-z][^/\s]+\//;
const TEXT = /\.(ts|tsx|js|mjs|cjs|json|md|html|css|xml|yml|yaml|txt|ndjson|gitignore)$|^[^.]+$/i;

export function checkPath(path) {
  const hits = [];
  if (BAD_EXT.test(path)) hits.push('raw data file type');
  if (BAD_DIR.test(path)) hits.push('generated/output folder');
  return hits;
}

// The guard's own test holds deliberate bad samples.
const SELF_TEST = 'test/guard.test.ts';

export function checkContent(path, text) {
  const hits = [];
  if (path === SELF_TEST) return hits;
  const demo = DEMOS.has(path) && DEMOS.get(path) === createHash('sha256').update(text.replaceAll('\r\n','\n')).digest('hex');
  if (path.startsWith('demo/') && !demo) hits.push('unverified demo content');
  if (!demo && !ALLOW_PAYLOAD.has(path) && PAYLOAD.test(text)) hits.push('GRID-like payload');
  if (SECRET.test(text)) hits.push('secret-like token');
  if (path !== 'LICENSE' && EMAIL.test(text)) hits.push('email address');
  if (LOCAL_PATH.test(text)) hits.push('local user path');
  return hits;
}

function main() {
  const problems = [];
  for (const path of git('ls-files', '-z').split('\0').filter(Boolean)) {
    const hits = checkPath(path);
    let size = 0;
    try { size = statSync(path).size; } catch { continue; } // deleted in working tree
    if (size > MAX_BYTES) hits.push('larger than 1 MB');
    if (TEXT.test(path) && size <= MAX_BYTES) hits.push(...checkContent(path, readFileSync(path, 'utf8')));
    if (hits.length) problems.push(path + ': ' + hits.join(', '));
  }
  if (process.argv.includes('--history')) {
    const seen = new Set(git('log', '--all', '--name-only', '--pretty=format:').split(/\r?\n/).filter(Boolean));
    for (const path of seen) {
      const hits = checkPath(path);
      if (hits.length) problems.push('history ' + path + ': ' + hits.join(', '));
    }
  }
  if (problems.length) {
    console.error('Guard FAILED. Do not push until these are resolved:\n- ' + problems.join('\n- '));
    process.exit(1);
  }
  console.log('Guard OK: no GRID data, outputs, secrets or local paths in tracked files.');
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('guard.mjs')) main();
