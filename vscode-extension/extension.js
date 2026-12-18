'use strict';

const vscode = require('vscode');
const fs     = require('fs');
const path   = require('path');
const { ComponentPanelProvider, SNIPPETS, DESIGNER_TYPE } = require('./src/panel');
const { FrameEditorProvider } = require('./src/frame-editor');
const javaServer              = require('./src/java-server');

// ── Helpers ───────────────────────────────────────────────────────────────────

function getWorkspaceRoot() {
  const folders = vscode.workspace.workspaceFolders;
  return folders ? folders[0].uri.fsPath : null;
}

function getGradleCmd(root) {
  const isWin = process.platform === 'win32';
  const wrapper = isWin ? 'gradlew.bat' : 'gradlew';
  return fs.existsSync(path.join(root, wrapper))
    ? (isWin ? '.\\gradlew.bat' : './gradlew')
    : 'gradle';
}

function isSwingProject(root) {
  return fs.existsSync(path.join(root, 'build.gradle')) ||
         fs.existsSync(path.join(root, 'build.gradle.kts'));
}

function getOrCreateTerminal(name, cwd) {
  const existing = vscode.window.terminals.find(t => t.name === name);
  if (existing) { existing.show(); return existing; }
  return vscode.window.createTerminal({ name, cwd });
}

function runGradleTask(task, terminalName) {
  const root = getWorkspaceRoot();
  if (!root) { vscode.window.showErrorMessage('Swing Toolkit: No workspace folder open.'); return; }
  if (!isSwingProject(root)) { vscode.window.showWarningMessage('Swing Toolkit: No build.gradle found in workspace root.'); return; }
  const terminal = getOrCreateTerminal(terminalName, root);
  terminal.show();
  terminal.sendText(`${getGradleCmd(root)} ${task}`);
}

// ── Swing window detection ────────────────────────────────────────────────────

const SWING_WINDOW_RE = /extends\s+(JFrame|JDialog|JPanel)\b|import\s+javax\.swing/;

function isSwingWindowFile(document) {
  if (!document || document.languageId !== 'java') return false;
  const lines = document.getText().split('\n').slice(0, 80).join('\n');
  return SWING_WINDOW_RE.test(lines);
}

function updateSwingContext(editor) {
  const active = editor ?? vscode.window.activeTextEditor;
  const isWindow = active ? isSwingWindowFile(active.document) : false;
  vscode.commands.executeCommand('setContext', 'swing.isWindowFile', isWindow);
}

// ── Activation ────────────────────────────────────────────────────────────────

function activate(context) {
  // ── Output channel (shows in View > Output > "Swing Designer") ──
  const out = vscode.window.createOutputChannel('Swing Designer');
  context.subscriptions.push(out);
  javaServer.setLogger(msg => { try { out.appendLine(msg); } catch (e) { /* channel disposed */ } });

  // ── Status bar run button ──
  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  statusBar.text    = '$(play) Run Swing';
  statusBar.command = 'swing.run';
  statusBar.tooltip = 'Run Swing project  (Ctrl+F5)';
  context.subscriptions.push(statusBar);

  function updateStatusBar(editor) {
    const doc = editor?.document;
    if (doc && doc.languageId === 'java') statusBar.show();
    else statusBar.hide();
    updateSwingContext(editor);
  }

  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor(updateStatusBar),
    vscode.workspace.onDidChangeTextDocument(e => {
      const active = vscode.window.activeTextEditor;
      if (active && e.document === active.document) updateSwingContext(active);
    })
  );
  updateStatusBar(vscode.window.activeTextEditor);

  // ── Frame Editor Provider (NetBeans-style Source | Design tabs) ──
  const feLog = msg => { try { out.appendLine('[FrameEditor] ' + msg); } catch (e) {} };
  const { provider: frameEditorProvider, registration } = FrameEditorProvider.register(context, feLog);
  context.subscriptions.push(registration);

  // ── Component panel sidebar ──
  const panelProvider = new ComponentPanelProvider(msg => {
    const key           = msg.key;
    const componentType = DESIGNER_TYPE[key];

    if (componentType) {
      frameEditorProvider.postMessageToActiveEditor({ type: 'startPlacement', componentType });
    } else {
      const snippet = SNIPPETS[key];
      if (!snippet) return;
      if (frameEditorProvider.hasActiveEditor()) {
        vscode.window.showInformationMessage(
          'Switch to Source to insert this component as a code snippet.'
        );
        return;
      }
      const editor = vscode.window.activeTextEditor;
      if (!editor) { vscode.window.showWarningMessage('Swing Toolkit: Open a Java file first.'); return; }
      editor.insertSnippet(new vscode.SnippetString(snippet));
    }
  });
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider('swing.componentPanel', panelProvider)
  );

  // ── Commands ──
  context.subscriptions.push(
    vscode.commands.registerCommand('swing.run', () =>
      runGradleTask('run', 'Swing › Run')
    ),
    vscode.commands.registerCommand('swing.build', () =>
      runGradleTask('build', 'Swing › Build')
    ),
    vscode.commands.registerCommand('swing.buildJar', () =>
      runGradleTask('jar', 'Swing › JAR')
    ),
    vscode.commands.registerCommand('swing.clean', () =>
      runGradleTask('clean', 'Swing › Clean')
    ),
    vscode.commands.registerCommand('swing.openDesigner', () => {
      const activeEditor = vscode.window.activeTextEditor;
      if (!activeEditor || activeEditor.document.languageId !== 'java') {
        vscode.window.showWarningMessage('Swing Toolkit: Open a .java file first.');
        return;
      }
      const document = activeEditor.document;
      const panel = vscode.window.createWebviewPanel(
        'swingDesigner',
        'Designer — ' + path.basename(document.uri.fsPath),
        vscode.ViewColumn.Beside,
        { enableScripts: true, retainContextWhenHidden: true, localResourceRoots: [] }
      );
      frameEditorProvider.attachPanel(panel, document);
    })
  );
}

function deactivate() {
  javaServer.kill();
}

module.exports = { activate, deactivate };
