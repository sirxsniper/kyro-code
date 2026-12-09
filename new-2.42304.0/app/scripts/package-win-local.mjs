// BUILD-LOCAL: Windows x64 build of OpenClaude Desktop, made ON Windows (the repository ships only
// `npm run package`, for darwin/arm64, plus a package-win.mjs in the 0.2 tree that assumes a Mac: it
// shells out to `ditto` for the zip and swaps macOS platform packages for Windows ones).
//
// 1. build/icon.ico from build/icon.iconset (PNG entries, which Windows Vista and later read);
// 2. electron-packager for win32/x64 (resedit sets the exe icon and version info in pure JS), keeping
//    node-pty's win32-x64 ConPTY prebuilds unpacked beside app.asar. The Swift computer-use and
//    sidebar-glass modules and the Cowork VM disk are macOS-only and left out, exactly as the 0.2
//    Windows build leaves them out;
// 3. the DeepSeek Harness core in resources/harness. This checkout's harness was installed on Windows,
//    so its node_modules already holds win32 binaries and needs no platform swap.
//
// Output: ../releases/OpenClaude Desktop-win32-x64/. Nothing is zipped or signed: `node
// scripts/install-win-local.mjs` puts it in %LOCALAPPDATA%\Programs and adds a Start Menu entry.
import fs from 'node:fs';
import path from 'node:path';
import { packager } from '@electron/packager';

const root = path.resolve(import.meta.dirname, '..');
const repo = path.resolve(root, '..');
const releases = path.join(repo, 'releases');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const NAME = 'OpenClaude Desktop';
const step = (text) => console.log(`\n== ${text}`);

if (!fs.existsSync(path.join(root, 'dist/index.html'))) throw new Error('Run `npm run build` first: dist/ is missing.');

step('icon.ico');
const iconSet = path.join(root, 'build/icon.iconset');
const icons = [[16, 'icon_16x16.png'], [32, 'icon_32x32.png'], [48, 'icon_32x32@2x.png'], [64, 'icon_32x32@2x.png'],
  [128, 'icon_128x128.png'], [256, 'icon_256x256.png']]
  .filter(([, file], index, all) => all.findIndex(([, other]) => other === file) === index)
  .map(([size, file]) => ({ size, data: fs.readFileSync(path.join(iconSet, file)) }))
  .map(({ data }) => ({ data, width: data.readUInt32BE(16), height: data.readUInt32BE(20) }));
const header = Buffer.alloc(6); header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(icons.length, 4);
let offset = 6 + 16 * icons.length;
const entries = icons.map(({ data, width, height }) => {
  const entry = Buffer.alloc(16);
  entry.writeUInt8(width >= 256 ? 0 : width, 0); entry.writeUInt8(height >= 256 ? 0 : height, 1);
  entry.writeUInt16LE(1, 4); entry.writeUInt16LE(32, 6); entry.writeUInt32LE(data.length, 8); entry.writeUInt32LE(offset, 12);
  offset += data.length;
  return entry;
});
fs.writeFileSync(path.join(root, 'build/icon.ico'), Buffer.concat([header, ...entries, ...icons.map(({ data }) => data)]));
console.log(`build/icon.ico: ${icons.map(({ width }) => width).join(', ')}`);

// Every src/ module the main process reaches through relative imports must be in keepSrc, or the packaged
// app stops in app.whenReady (ERR_MODULE_NOT_FOUND, no window). Same guard as the 0.2 package-win.mjs, with
// this tree's list, taken from package.json's `package --ignore`.
const keepSrc = '(workflow-progress-model|bridge-text-model|deliverable-records|agent-tool-titles|thread-history-model|turn-error-model|host-path-model|claude-signin-model)';
{
  const seen = new Set(), missing = new Set();
  const importRe = /(?:require\(|from\s+|import\(|import\s+)\s*["'](\.{1,2}\/[^"']+)["']/g;
  const visit = (file) => {
    if (seen.has(file) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return;
    seen.add(file);
    const rel = path.relative(root, file).split(path.sep).join('/');
    if (rel.startsWith('src/') && !new RegExp(`^src/${keepSrc}\\.mjs$`).test(rel)) missing.add(rel);
    for (const match of fs.readFileSync(file, 'utf8').matchAll(importRe)) visit(path.resolve(path.dirname(file), match[1]));
  };
  const scripts = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => entry.isDirectory()
    ? (entry.name === 'node_modules' ? [] : scripts(path.join(dir, entry.name))) : /\.(c|m)?js$/.test(entry.name) ? [path.join(dir, entry.name)] : []);
  for (const file of scripts(path.join(root, 'electron'))) visit(file);
  if (missing.size) throw new Error(`electron/ imports src files the package leaves out; add them to keepSrc: ${[...missing].join(', ')}`);
}

step('electron-packager win32/x64');
const [appDir] = await packager({
  dir: root, name: NAME, executableName: NAME, platform: 'win32', arch: 'x64', out: releases, overwrite: true, prune: false,
  icon: path.join(root, 'build/icon.ico'), appVersion: pkg.version, buildVersion: pkg.version,
  appCopyright: 'OpenClaude Desktop contributors',
  win32metadata: { CompanyName: 'OpenClaude', ProductName: NAME, FileDescription: NAME, InternalName: NAME, OriginalFilename: `${NAME}.exe` },
  ignore: [
    new RegExp(`^/src/(?!${keepSrc}\\.mjs$)`),
    /^\/(tests|scripts|public|build|vite\.config\.js|index\.html|composer-fixture\.html|package-lock\.json)(\/|$)/,
    /^\/native(\/|$)/, // Swift computer-use and sidebar-glass: macOS only
    /^\/node_modules\/(?!node-pty(\/|$))/,
    /^\/node_modules\/node-pty\/(?!(package\.json|LICENSE|lib|prebuilds)(\/|$))/,
    /^\/node_modules\/node-pty\/prebuilds\/(?!win32-x64(\/|$))/,
    /^\/node_modules\/node-pty\/lib\/.*\.(test\.js|map)$/,
  ],
  // ConPTY needs conpty.node, conpty.dll and OpenConsole.exe as real files next to the asar.
  asar: { unpackDir: 'node_modules/node-pty/prebuilds' },
});
console.log(appDir);

step('harness (DeepSeek core)');
const harness = path.join(repo, 'harness');
if (!fs.existsSync(path.join(harness, 'node_modules'))) throw new Error('Run npm install in harness/ first: the bundled core needs its node_modules.');
const target = path.join(appDir, 'resources/harness');
fs.rmSync(target, { recursive: true, force: true });
fs.mkdirSync(target, { recursive: true });
for (const entry of ['package.json', 'bin', 'packages', 'profile']) if (fs.existsSync(path.join(harness, entry)))
  fs.cpSync(path.join(harness, entry), path.join(target, entry), { recursive: true, dereference: true });
// npm's .bin holds cmd launchers for the CLI entry points; the core is started by path, never through them.
fs.cpSync(path.join(harness, 'node_modules'), path.join(target, 'node_modules'), { recursive: true, dereference: true,
  filter: (source) => !source.includes(`${path.sep}.bin`)
    && !/[\\/]node_modules[\\/](@[^\\/]+[\\/])?\.(?!package-lock\.json$)[^\\/]+/.test(source) });
const bytes = (dir) => fs.readdirSync(dir, { withFileTypes: true, recursive: true })
  .reduce((total, entry) => total + (entry.isFile() ? fs.statSync(path.join(entry.parentPath ?? dir, entry.name)).size : 0), 0);
console.log(`resources/harness: ${(bytes(target) / 1048576).toFixed(1)} MB`);

console.log(`\nPackaged: ${appDir}`);
