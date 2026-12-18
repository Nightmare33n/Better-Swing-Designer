'use strict';

const { spawn }  = require('child_process');
const path       = require('path');
const fs         = require('fs');

let serverProcess = null;
let serverPort    = null;
let startPromise  = null;
let _log          = null; // set by extension.js: (msg) => outputChannel.appendLine(msg)

const jarPath = path.join(__dirname, '..', 'designer-server', 'build', 'libs', 'designer-server.jar');

function log(msg) { try { if (_log) _log('[JavaServer] ' + msg); } catch (e) { /* channel disposed */ } }

function setLogger(fn) { _log = fn; }

function isRunning() { return serverProcess !== null && serverPort !== null; }
function getPort()   { return serverPort; }

function resolveJava() {
  // Prefer JAVA_HOME so VS Code's extension-host PATH gaps don't matter
  const home = process.env.JAVA_HOME;
  if (home) {
    const exe = path.join(home, 'bin', 'java.exe');
    if (fs.existsSync(exe)) { log('Using JAVA_HOME: ' + exe); return exe; }
    const exe2 = path.join(home, 'bin', 'java');
    if (fs.existsSync(exe2)) { log('Using JAVA_HOME: ' + exe2); return exe2; }
  }
  log('JAVA_HOME not set or not found, falling back to PATH java');
  return 'java';
}

function start() {
  if (startPromise) return startPromise;

  if (!fs.existsSync(jarPath)) {
    const err = new Error('Designer server JAR not found at:\n' + jarPath + '\n\nRun: cd designer-server && gradle build');
    log('ERROR: ' + err.message);
    return Promise.reject(err);
  }

  const javaExe = resolveJava();
  log('JAR: ' + jarPath);
  log('Spawning: ' + javaExe + ' -jar ' + jarPath);
  log('JAVA_HOME env: ' + (process.env.JAVA_HOME || '(not set)'));
  log('PATH env (first 300): ' + (process.env.PATH || '').substring(0, 300));

  startPromise = new Promise((resolve, reject) => {
    const stderrLines = [];
    let settled = false;

    function doReject(err) {
      if (settled) return;
      settled = true;
      log('REJECTED: ' + err.message);
      serverProcess = null; serverPort = null; startPromise = null;
      reject(err);
    }

    serverProcess = spawn(javaExe, ['-jar', jarPath], {
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });

    log('Spawned PID: ' + (serverProcess.pid || 'unknown'));

    serverProcess.stdout.on('data', data => {
      const text = data.toString();
      log('STDOUT: ' + text.trim());
      const match = text.match(/SWING_DESIGNER_PORT:(\d+)/);
      if (match && !settled) {
        settled = true;
        serverPort = parseInt(match[1]);
        log('Server ready on port ' + serverPort);
        resolve(serverPort);
      }
    });

    serverProcess.stderr.on('data', data => {
      const line = data.toString().trim();
      if (line) { stderrLines.push(line); log('STDERR: ' + line); }
    });

    serverProcess.on('error', err => {
      log('Process ERROR: ' + err.message + ' (code=' + err.code + ')');
      const detail = err.code === 'ENOENT'
        ? 'Java not found. JAVA_HOME=' + (process.env.JAVA_HOME || 'not set') + '. Tried: ' + javaExe
        : err.message;
      doReject(new Error('Could not start Java: ' + detail));
    });

    serverProcess.on('exit', code => {
      log('Process EXIT code=' + code + ', settled=' + settled);
      if (!settled) {
        const detail = stderrLines.slice(-10).join('\n');
        doReject(new Error(
          'Designer server exited (code ' + code + ').\n\n' +
          (detail || 'No error output.') + '\n\nJAR: ' + jarPath
        ));
      } else {
        serverProcess = null; serverPort = null; startPromise = null;
      }
    });

    setTimeout(() => {
      if (!settled) {
        const detail = stderrLines.slice(-5).join('\n');
        log('TIMEOUT — killing process');
        kill();
        doReject(new Error(
          'Swing Designer timed out (15s).\n\n' +
          (detail ? 'Server output:\n' + detail : 'No output from server.') +
          '\n\nJava: ' + javaExe + '\nJAR: ' + jarPath
        ));
      }
    }, 15000);
  });

  return startPromise;
}

function kill() {
  if (serverProcess) {
    serverProcess.kill();
    serverProcess = null; serverPort = null; startPromise = null;
  }
}

module.exports = { start, kill, isRunning, getPort, setLogger };
