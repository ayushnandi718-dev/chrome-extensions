import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const dist = resolve(root, 'dist');

function run(cmd, env = {}) {
  console.log(`> ${cmd}`);
  execSync(cmd, { cwd: root, stdio: 'inherit', env: { ...process.env, ...env } });
}

// 1. UI app (sidebar / popup / options) -> dist-app
run('npx vite build');

// 2. Content script IIFE -> dist-lib/content.js
run('npx vite build --config vite.lib.config.ts', { LIB_ENTRY: 'content' });

// 3. Background service worker IIFE -> dist-lib/background.js
run('npx vite build --config vite.lib.config.ts', { LIB_ENTRY: 'background' });

// Assemble dist/
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
cpSync(resolve(root, 'dist-app'), dist, { recursive: true });

const libOut = resolve(root, 'dist-lib');
cpSync(resolve(libOut, 'content.js'), resolve(dist, 'content.js'));
cpSync(resolve(libOut, 'background.js'), resolve(dist, 'background.js'));
cpSync(resolve(root, 'manifest.json'), resolve(dist, 'manifest.json'));

rmSync(resolve(root, 'dist-app'), { recursive: true, force: true });
rmSync(libOut, { recursive: true, force: true });

console.log('\nBuild complete. Load the "dist" folder as an unpacked extension.');
