/// <reference types="node" />
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

import releases from './changes.json';
import { parseReleaseTag, readChanges } from './release';

const writeNotes = (tag: string, current = '') =>
  execFileSync(process.execPath, [join(__dirname, '../../scripts/release-notes.mjs'), tag], {
    input: current,
    encoding: 'utf8',
    stdio: 'pipe',
  });

describe('changes.json', () => {
  it('lists every version once, the newest first', () => {
    const builds = releases.map(({ version }) => parseReleaseTag(version)?.build ?? 0);
    expect(builds).toEqual([...new Set(builds)].sort((a, b) => b - a));
    expect(builds).not.toContain(0);
  });

  it('gives every version a real date and at least one change', () => {
    for (const { date, changes } of releases) {
      expect(new Date(date).toISOString().slice(0, 10)).toBe(date);
      expect(changes.length).toBeGreaterThan(0);
    }
  });
});

describe('release notes', () => {
  it('are read back by the app exactly as they were written', () => {
    for (const { version, changes } of releases) expect(readChanges(writeNotes(`v${version}`))).toEqual(changes);
  });

  it('understand a short tag', () => {
    expect(readChanges(writeNotes('v0.6'))).toEqual(releases.find(({ version }) => version === '0.6.0')?.changes);
  });

  it('keep what was already written, and are added only once', () => {
    const once = writeNotes('v0.6', 'Thanks for testing!');
    expect(once).toContain('Thanks for testing!');
    expect(writeNotes('v0.6', once)).toBe(once);
  });

  it('leave the text alone for a version without changes', () => {
    expect(writeNotes('v99.0', 'Mine').trim()).toBe('Mine');
  });
});
