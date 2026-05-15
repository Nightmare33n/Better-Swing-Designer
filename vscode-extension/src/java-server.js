'use strict';

const { spawn }  = require('child_process');
const path       = require('path');
const fs         = require('fs');

let serverProcess = null;
let serverPort    = null;
let startPromise  = null;

const jarPath = path.join(__dirname, '..', 'designer-server', 'build', 'libs', 'designer-server.jar');

function isRunning() {
  return serverProcess !== null && serverPort !== null;
}

function getPort() {
  return serverPort;
}

function start() {
  if (startPromise) return startPromise;

  startPromise = new Promise((resolve, reject) => {
    if (!fs.existsSync(jarPath)) {
      reject(new Error(`Designer server JAR not found at:\n${jarPath}\n\nRun: cd designer-server && gradle build`));
      startPromise = null;
      return;
    }

    // javaw on Windows: no console window + no taskbar entry for the launcher itself
    const javaExe = process.platform === 'win32' ? 'javaw' : 'java';
    serverProcess = spawn(javaExe, ['-jar', jarPath], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    serverProcess.stdout.on('data', data => {
      const text = data.toString();
      const match = text.match(/SWING_DESIGNER_PORT:(\d+)/);
      if (match) {
        serverPort = parseInt(match[1]);
        resolve(serverPort);
      }
    });

    serverProcess.stderr.on('data', data => {
      // FlatLaf prints warnings to stderr, ignore them
      const text = data.toString();
      if (text.includes('ERROR') || text.includes('Exception')) {
        console.error('[DesignerServer]', text);
      }
    });

    serverProcess.on('error', err => {
      serverProcess = null; serverPort = null; startPromise = null;
      reject(new Error('Could not start Java process: ' + err.message + '\nMake sure Java 11+ is on PATH.'));
    });

    serverProcess.on('exit', code => {
      serverProcess = null; serverPort = null; startPromise = null;
    });

    // Timeout after 15 seconds
    setTimeout(() => {
      if (!serverPort) {
        kill();
        reject(new Error('Swing Designer server timed out. Check that Java 11+ is installed.'));
        startPromise = null;
      }
    }, 15000);
  });

  return startPromise;
}

function kill() {
  if (serverProcess) {
    serverProcess.kill();
    serverProcess = null;
    serverPort    = null;
    startPromise  = null;
  }
}

module.exports = { start, kill, isRunning, getPort };
