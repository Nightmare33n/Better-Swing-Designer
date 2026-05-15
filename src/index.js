'use strict';

const fs   = require('fs');
const path = require('path');
const p    = require('./prompt');
const { generate } = require('./generator');

const c = {
  reset:  '\x1b[0m',
  bold:   '\x1b[1m',
  dim:    '\x1b[2m',
  green:  '\x1b[32m',
  yellow: '\x1b[33m',
  red:    '\x1b[31m',
  gray:   '\x1b[90m',
};

const ok   = `${c.green}✓${c.reset}`;
const warn = `${c.yellow}!${c.reset}`;
const err  = `${c.red}✗${c.reset}`;

function print(msg = '') { process.stdout.write(msg + '\n'); }
function info(msg)       { process.stdout.write(`  ${c.dim}${msg}${c.reset}\n`); }
function fatal(msg)      { process.stderr.write(`\n  ${err}  ${c.red}${msg}${c.reset}\n\n`); process.exit(1); }
function step(msg)       { process.stdout.write(`  ${ok}  ${msg}\n`); }

function isValidName(name) {
  return /^[a-zA-Z0-9_.-]+$/.test(name) && name.length > 0;
}

async function main() {
  const { version } = require('../package.json');
  print();
  print(`  ${c.bold}create-swing-app${c.reset}  ${c.gray}v${version}${c.reset}`);
  print();

  // ── Project name ─────────────────────────────────────────────────────────────
  let projectName = process.argv[2];
  if (projectName) {
    // passed as arg — show it as if answered
    print(`  ${ok}  Project name ${c.dim}${projectName}${c.reset}`);
  } else {
    projectName = await p.text('Project name:');
  }

  if (!isValidName(projectName)) {
    fatal(`Invalid name "${projectName}". Use letters, numbers, hyphens, underscores, or dots.`);
  }

  // ── Questions ─────────────────────────────────────────────────────────────────
  const javaVersion = await p.select('Java version:', [
    { label: '21  (LTS, recommended)', value: '21' },
    { label: '17  (LTS)',              value: '17' },
    { label: '11  (LTS, legacy)',      value: '11' },
  ]);

  const laf = await p.select('Look and Feel:', [
    { label: 'FlatLaf Dark   — modern dark theme',   value: 'flatlaf-dark'  },
    { label: 'FlatLaf Light  — modern light theme',  value: 'flatlaf-light' },
    { label: 'Nimbus         — built-in, polished',  value: 'nimbus'        },
    { label: 'System default — matches the OS',      value: 'system'        },
  ]);

  const windowSize = await p.select('Window size:', [
    { label: '1280 × 720',  value: '1280x720' },
    { label: '800 × 600',   value: '800x600'  },
    { label: '1920 × 1080', value: '1920x1080'},
    { label: 'Fullscreen',  value: 'fullscreen'},
  ]);

  const git = await p.confirm('Initialize a Git repository?', true);

  print();

  // ── Validate target dir ───────────────────────────────────────────────────────
  const targetDir = path.resolve(process.cwd(), projectName);
  if (fs.existsSync(targetDir)) fatal(`Directory "${projectName}" already exists.`);

  // ── Generate ──────────────────────────────────────────────────────────────────
  print(`  Creating ${c.bold}${projectName}${c.reset}...`);
  print();

  let result;
  try {
    fs.mkdirSync(targetDir, { recursive: true });

    result = generate(projectName, targetDir, { javaVersion, laf, windowSize, git });

    step('Project structure');
    step('Gradle build files');
    step('Java source files');

    if (result.wrapperGenerated) {
      step('Gradle wrapper');
    } else {
      process.stdout.write(`  ${warn}  Gradle wrapper ${c.dim}(run "gradle wrapper" inside the project)${c.reset}\n`);
    }

    if (git) {
      if (result.gitInitialized) {
        step('Git repository');
      } else {
        process.stdout.write(`  ${warn}  Git init skipped ${c.dim}(git not found on PATH)${c.reset}\n`);
      }
    }
  } catch (e) {
    fatal(e.message);
  }

  // ── Next steps ────────────────────────────────────────────────────────────────
  print();
  print(`  ${c.green}${c.bold}Done!${c.reset} Get started:`);
  print();
  info(`cd ${projectName}`);

  const runCmd = result.wrapperGenerated
    ? (process.platform === 'win32' ? 'gradlew run' : './gradlew run')
    : 'gradle run';
  info(runCmd);

  print();
  info(`Main window: src/main/java/${result.pkg}/MainWindow.java`);
  print();
}

main().catch(e => { process.stderr.write(e.message + '\n'); process.exit(1); });
