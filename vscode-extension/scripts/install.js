#!/usr/bin/env node
'use strict';

const fs   = require('fs');
const path = require('path');
const os   = require('os');

const pkg     = require('../package.json');
const extId   = `${pkg.publisher}.${pkg.name}-${pkg.version}`;
const extRoot = path.join(os.homedir(), '.vscode', 'extensions', extId);
const srcRoot = path.join(__dirname, '..');

const EXCLUDE = new Set(['node_modules', '.git', 'scripts', '.vscodeignore']);

const uninstall = process.argv.includes('--uninstall');

// ── Helpers ───────────────────────────────────────────────────────────────────

const g = s => `\x1b[32m${s}\x1b[0m`;
const r = s => `\x1b[31m${s}\x1b[0m`;
const d = s => `\x1b[2m${s}\x1b[0m`;

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (EXCLUDE.has(entry.name)) continue;
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(s, d);
    } else {
      fs.copyFileSync(s, d);
    }
  }
}

function removeDir(dir) {
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────

console.log();

if (uninstall) {
  console.log(`  Uninstalling ${pkg.displayName}...`);
  removeDir(extRoot);
  console.log(`  ${g('✓')}  Removed from ${d(extRoot)}`);
} else {
  console.log(`  Installing ${pkg.displayName} v${pkg.version}...`);
  removeDir(extRoot);          // clean previous version
  copyDir(srcRoot, extRoot);
  console.log(`  ${g('✓')}  Installed to ${d(extRoot)}`);
  console.log();
  console.log(`  ${d('Restart VS Code to activate the extension.')}`);
}

console.log();
