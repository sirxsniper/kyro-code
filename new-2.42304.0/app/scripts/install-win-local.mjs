// BUILD-LOCAL: install the packaged Windows app for the current user.
//
// Writes to exactly two places: %LOCALAPPDATA%\Programs\OpenClaude Desktop (the app) and one Start Menu
// shortcut. It never writes inside a Claude Desktop location — the installed Claude Desktop lives in
// %LOCALAPPDATA%\Packages\Claude_pzs8sxrjxfjjc, %LOCALAPPDATA%\Claude*, and its profile folders, and this
// app runs under its own name: Electron userData is %APPDATA%\OpenClaude Desktop v0.3 (app.setName +
// app.setPath in electron/main.cjs), so the two apps share nothing.
//
// A previous install by this script is replaced; anything else already at the target path aborts the run
// rather than being overwritten.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const NAME = 'OpenClaude Desktop';
const repo = path.resolve(import.meta.dirname, '..', '..');
const source = path.join(repo, 'releases', `${NAME}-win32-x64`);
const exe = path.join(source, `${NAME}.exe`);
if (!fs.existsSync(exe)) throw new Error(`Package first (scripts/package-win-local.mjs): ${source} is missing.`);

const programs = path.join(process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData', 'Local'), 'Programs');
const dest = path.join(programs, NAME);
// Our own marker next to the app archive: the app itself is packed as resources/app.asar, so its package.json is not a
// file on disk to read back. Anything else already sitting at the target path stops the run instead of being replaced.
const marker = path.join(dest, 'resources', 'openclaude-desktop-install.json');
if (fs.existsSync(dest)) {
  let previous = fs.existsSync(marker) ? JSON.parse(fs.readFileSync(marker, 'utf8')).name : undefined;
  if (previous === undefined) {
    const unpacked = path.join(dest, 'resources', 'app', 'package.json');
    previous = fs.existsSync(unpacked) ? JSON.parse(fs.readFileSync(unpacked, 'utf8')).name : null;
  }
  if (previous !== 'code-desktop-local') throw Error(`${dest} holds something else (${previous ?? 'unrecognised'}); move it away first.`);
  fs.rmSync(dest, { recursive: true, force: true });
}

console.log(`copying ${source}\n     -> ${dest}`);
fs.mkdirSync(dest, { recursive: true });
fs.cpSync(source, dest, { recursive: true });
fs.writeFileSync(marker, JSON.stringify({ name: 'code-desktop-local', version: JSON.parse(fs.readFileSync(path.join(repo, 'app', 'package.json'), 'utf8')).version, installedAt: new Date().toISOString() }, null, 2) + '\n');
const files = fs.readdirSync(dest, { withFileTypes: true, recursive: true }).filter((entry) => entry.isFile()).length;
console.log(`${files} files, ${(fs.statSync(path.join(dest, `${NAME}.exe`)).size / 1048576).toFixed(1)} MB exe`);

const startMenu = path.join(process.env.APPDATA ?? path.join(os.homedir(), 'AppData', 'Roaming'),
  'Microsoft', 'Windows', 'Start Menu', 'Programs');
// BUILD-LOCAL: a Desktop shortcut too - the app is used by hand, not from a terminal.
const desktop = path.join(os.homedir(), 'Desktop');
const targets = [[path.join(startMenu, `${NAME}.lnk`), 'Start Menu'], [path.join(desktop, `${NAME}.lnk`), 'Desktop']];
const version = JSON.parse(fs.readFileSync(path.join(repo, 'app', 'package.json'), 'utf8')).version;
for (const [link, where] of targets) {
  const ps = `$s=(New-Object -ComObject WScript.Shell).CreateShortcut(${JSON.stringify(link)});`
    + `$s.TargetPath=${JSON.stringify(path.join(dest, `${NAME}.exe`))};`
    + `$s.WorkingDirectory=${JSON.stringify(dest)};`
    + `$s.IconLocation=${JSON.stringify(path.join(dest, `${NAME}.exe`) + ',0')};`
    + '$s.Description=' + JSON.stringify(`${NAME} ${version}`) + ';'
    + '$s.Save()';
  execFileSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', ps], { stdio: 'inherit' });
  console.log(`${where}: ${link}`);
}
// The userData folder is named by app.setName in the main process, not by this script.
const userDataName = (fs.readFileSync(path.join(repo, 'app', 'electron', 'main.cjs'), 'utf8').match(/app\.setName\(["']([^"']+)["']\)/) ?? [, NAME])[1];
console.log(`\nLaunch it and pick a core. Its own data folder: ${path.join(process.env.APPDATA ?? '', userDataName)}`);
