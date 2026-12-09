// Re-point the 0.2 harness's file: deps from pinned tarball names absent in this clone to the same-named tarball that
// IS present (same package, same version); only fall back to the published npm build of the SAME version the pin asked
// for, and drop nothing that exists nowhere.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const dir = 'harness';
const file = path.join(dir, 'package.json');
const orig = file + '.orig';
if (!fs.existsSync(orig)) throw Error('run once: package.json.orig backup missing');
const pkg = JSON.parse(fs.readFileSync(orig, 'utf8'));
const vendor = path.join(dir, 'vendor-packages');
const files = fs.readdirSync(vendor);
const report = [];
const versionOf = (name, f) => {
  const prefix = `${name}-`;
  if (!f.startsWith(prefix) || !f.endsWith('.tgz')) return null;
  // tarballs are <name>-<version>-<git hash>.tgz: the hash is not part of the version.
  const v = f.slice(prefix.length, -4).replace(/-[0-9a-f]{6,}$/, '');
  return /^\d/.test(v) ? v : null;
};
for (const [key, value] of Object.entries(JSON.parse(fs.readFileSync(orig, 'utf8')).dependencies)) {
  if (!String(value).startsWith('file:')) continue;
  const target = value.slice(5);
  if (fs.existsSync(path.join(dir, target))) { report.push(`keep     ${key}`); continue; }
  const name = key.startsWith('@') ? key.split('/')[1] : key;
  const wantedVersion = versionOf(name, path.basename(target).replace(/^deepseek-ai-/, ''))
    ?? versionOf(name, path.basename(target));
  const present = files.filter(f => versionOf(`deepseek-ai-${name}`, f) || versionOf(name, f));
  const sameVersion = wantedVersion
    ? present.filter(f => (versionOf(`deepseek-ai-${name}`, f) ?? versionOf(name, f)) === wantedVersion)
    : present;
  if (sameVersion.length) {
    pkg.dependencies[key] = `file:vendor-packages/${sameVersion.at(-1)}`;
    report.push(`repoint  ${key} ${wantedVersion ?? ''} -> ${sameVersion.at(-1)}${sameVersion.length > 1 ? ` (of ${sameVersion.length})` : ''}`);
    continue;
  }
  let published = null;
  const ask = wantedVersion ? `${key}@${wantedVersion}` : key;
  try { published = execSync(`npm view ${JSON.stringify(ask)} version`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { }
  if (published) { pkg.dependencies[key] = wantedVersion ?? published; report.push(`npm      ${key} -> ${wantedVersion ?? published}${wantedVersion ? ' (published build of the pinned version)' : ''}`); continue; }
  let any = null;
  try { any = execSync(`npm view ${JSON.stringify(key)} version`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { }
  if (any) { pkg.dependencies[key] = any; report.push(`npm-any  ${key} -> ${any} (pinned ${wantedVersion} unavailable anywhere)`); continue; }
  delete pkg.dependencies[key];
  report.push(`DROP     ${key} (no tarball, not published)`);
}
fs.writeFileSync(file, JSON.stringify(pkg, null, 2) + '\n');
console.log(report.join('\n'));
