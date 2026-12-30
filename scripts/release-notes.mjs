// Prints the text of a GitHub release: what is new in that version, above anything already written there.
//
//   node scripts/release-notes.mjs v0.7 < current-text.md
//
// The changes come from src/updates/changes.json. The app reads them back from the release (src/updates/release.ts)
// to show them before an update, so the heading has to stay the same in both.
import { readFileSync } from 'node:fs';

const HEADING = "## What's new";

const match = /^v?(\d+)\.(\d+)(?:\.(\d+))?$/.exec(process.argv[2] ?? '');
if (match == null) {
  console.error('Give a version such as v0.7 or 1.2.3.');
  process.exit(1);
}
const version = match.slice(1).map((part) => Number(part ?? 0)).join('.');

const current = readFileSync(0, 'utf8').trim();
const releases = JSON.parse(readFileSync(new URL('../src/updates/changes.json', import.meta.url), 'utf8'));
const release = releases.find((candidate) => candidate.version === version);

if (release == null) console.error(`::warning::src/updates/changes.json says nothing about ${version}.`);

const isWritten = current.split(/\r?\n/).some((line) => line.trim() === HEADING);
const notes = release == null || isWritten ? '' : [HEADING, '', ...release.changes.map((change) => `- ${change}`)].join('\n');
console.log([notes, current].filter(Boolean).join('\n\n'));
