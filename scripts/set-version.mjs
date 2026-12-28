// Sets the app version in app.json from a version such as 1.2.3, v1.2.3 or 1.2 (read as 1.2.0).
//
//   node scripts/set-version.mjs 1.2.3
//
// Android installs an update only when its build number (versionCode) is higher than the installed one,
// so the build number is made from the version: 1.2.3 becomes 10203. Minor and patch must stay below 100.
import { readFileSync, writeFileSync } from 'node:fs';

const input = process.argv[2] ?? '';
const match = /^v?(\d+)\.(\d{1,2})(?:\.(\d{1,2}))?$/.exec(input);
if (match == null) {
  console.error(`"${input}" is not a version like 1.2.3 or 1.2 (minor and patch below 100).`);
  process.exit(1);
}

const [major, minor, patch] = match.slice(1).map((part) => Number(part ?? 0));
const version = `${major}.${minor}.${patch}`;
const versionCode = major * 10000 + minor * 100 + patch;

const path = new URL('../app.json', import.meta.url);
const config = JSON.parse(readFileSync(path, 'utf8'));
config.expo.version = version;
config.expo.android = { ...config.expo.android, versionCode };
writeFileSync(path, `${JSON.stringify(config, null, 2)}\n`);

console.log(`app.json: version ${version}, Android build number ${versionCode}`);
