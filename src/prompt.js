'use strict';

const readline = require('readline');
const { stdin, stdout } = process;

const c = {
  reset:  '\x1b[0m',
  bold:   '\x1b[1m',
  dim:    '\x1b[2m',
  green:  '\x1b[32m',
  cyan:   '\x1b[36m',
  gray:   '\x1b[90m',
};

function clearLines(n) {
  for (let i = 0; i < n; i++) {
    stdout.write('\x1b[1A\x1b[2K');
  }
}

// ── Text input ────────────────────────────────────────────────────────────────
function text(question, defaultVal = '') {
  return new Promise(resolve => {
    const hint = defaultVal ? ` ${c.dim}(${defaultVal})${c.reset}` : '';
    const rl = readline.createInterface({ input: stdin, output: stdout });
    rl.question(`  ${c.cyan}?${c.reset}  ${question}${hint} `, answer => {
      rl.close();
      const value = answer.trim() || defaultVal;
      // Replace prompt line with confirmed style
      stdout.write('\x1b[1A\x1b[2K');
      stdout.write(`  ${c.green}✓${c.reset}  ${question} ${c.dim}${value}${c.reset}\n`);
      resolve(value);
    });
  });
}

// ── Arrow-key selector ────────────────────────────────────────────────────────
// options: [{ label, value }]
function select(question, options) {
  let idx = 0;

  function render(redraw = false) {
    if (redraw) clearLines(options.length + 1);
    stdout.write(`  ${c.cyan}?${c.reset}  ${question}\n`);
    options.forEach((opt, i) => {
      const bullet = i === idx
        ? `${c.green}●${c.reset}`
        : `${c.gray}○${c.reset}`;
      const label = i === idx
        ? `${c.bold}${opt.label}${c.reset}`
        : `${c.gray}${opt.label}${c.reset}`;
      stdout.write(`    ${bullet} ${label}\n`);
    });
  }

  render();

  return new Promise(resolve => {
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');

    function onData(key) {
      if (key === '\x03') {                       // Ctrl+C
        stdin.setRawMode(false);
        process.exit();
      }
      if (key === '\x1b[A') idx = Math.max(0, idx - 1);               // Up
      if (key === '\x1b[B') idx = Math.min(options.length - 1, idx + 1); // Down

      if (key === '\r' || key === '\n') {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener('data', onData);
        clearLines(options.length + 1);
        stdout.write(`  ${c.green}✓${c.reset}  ${question} ${c.dim}${options[idx].label}${c.reset}\n`);
        resolve(options[idx].value);
        return;
      }

      render(true);
    }

    stdin.on('data', onData);
  });
}

// ── Yes/No confirm ────────────────────────────────────────────────────────────
function confirm(question, defaultYes = true) {
  return new Promise(resolve => {
    const hint = defaultYes ? 'Y/n' : 'y/N';
    const rl = readline.createInterface({ input: stdin, output: stdout });
    rl.question(`  ${c.cyan}?${c.reset}  ${question} ${c.dim}(${hint})${c.reset} `, answer => {
      rl.close();
      const raw = answer.trim().toLowerCase();
      const value = raw === '' ? defaultYes : raw === 'y' || raw === 'yes';
      stdout.write('\x1b[1A\x1b[2K');
      stdout.write(`  ${c.green}✓${c.reset}  ${question} ${c.dim}${value ? 'Yes' : 'No'}${c.reset}\n`);
      resolve(value);
    });
  });
}

module.exports = { text, select, confirm };
