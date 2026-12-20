import {it, expect} from 'vitest';
import {checkPath, checkContent} from '../scripts/guard.mjs';

it('flags raw GRID files and generated output folders', () => {
  expect(checkPath('lol/events_3000378_grid.jsonl.zst')).toContain('raw data file type');
  expect(checkPath('out/3000378-points.json')).toContain('generated/output folder');
  expect(checkPath('dist-demo/api/scout.json')).toContain('generated/output folder');
  expect(checkPath('src/detect.ts')).toEqual([]);
});

it('flags GRID payloads, secrets, emails and local paths, but allows the synthetic fixture', () => {
  expect(checkContent('data/x.json', '{"seriesState":{}}')).toContain('GRID-like payload');
  expect(checkContent('test/fixture.ndjson', '{"seriesState":{}}')).toEqual([]);
  expect(checkContent('a.md', 'token ghp_' + 'a'.repeat(30))).toContain('secret-like token');
  expect(checkContent('a.md', 'mail me at someone@gmail.com')).toContain('email address');
  expect(checkContent('a.md', 'C:\\Users\\someone\\x')).toContain('local user path');
  expect(checkContent('a.md', 'see C:\\Turbo\\Cloud9 and dev@example.com')).toEqual([]);
});
