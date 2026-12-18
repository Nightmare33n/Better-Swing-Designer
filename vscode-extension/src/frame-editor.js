'use strict';

const vscode = require('vscode');
const path   = require('path');
const fs     = require('fs');

// ── Component definitions (Node.js side) ──────────────────────────────────────
const COMP_DEFS = {
  JButton:        { cat:'inputs',     label:'JButton',        w:110, h:30,
    defaults:{ text:'Button', enabled:'true' },
    props:['varName','text','fontFamily','fontSize','fontBold','fontItalic','enabled','toolTipText','background','foreground'] },
  JLabel:         { cat:'text',       label:'JLabel',         w:80,  h:22,
    defaults:{ text:'Label' },
    props:['varName','text','fontFamily','fontSize','fontBold','fontItalic','foreground'] },
  JTextField:     { cat:'text',       label:'JTextField',     w:160, h:26,
    defaults:{ text:'', editable:'true' },
    props:['varName','text','fontFamily','fontSize','editable','toolTipText','background','foreground'] },
  JTextArea:      { cat:'text',       label:'JTextArea',      w:200, h:100,
    defaults:{ text:'', lineWrap:'true' },
    props:['varName','text','fontFamily','fontSize','editable','lineWrap','toolTipText','background','foreground'] },
  JPasswordField: { cat:'text',       label:'JPasswordField', w:160, h:26,
    defaults:{},
    props:['varName','enabled','toolTipText'] },
  JCheckBox:      { cat:'inputs',     label:'JCheckBox',      w:120, h:26,
    defaults:{ text:'CheckBox', selected:'false' },
    props:['varName','text','selected','enabled','background','foreground'] },
  JRadioButton:   { cat:'inputs',     label:'JRadioButton',   w:130, h:26,
    defaults:{ text:'RadioButton', selected:'false' },
    props:['varName','text','selected','enabled','background','foreground'] },
  JToggleButton:  { cat:'inputs',     label:'JToggleButton',  w:110, h:30,
    defaults:{ text:'Toggle', selected:'false' },
    props:['varName','text','selected','enabled','background','foreground'] },
  JComboBox:      { cat:'select',     label:'JComboBox',      w:160, h:26,
    defaults:{ items:'Item 1\nItem 2\nItem 3' },
    props:['varName','items','enabled','toolTipText'] },
  JSlider:        { cat:'inputs',     label:'JSlider',        w:160, h:36,
    defaults:{ min:'0', max:'100', value:'50' },
    props:['varName','min','max','value','enabled'] },
  JSpinner:       { cat:'inputs',     label:'JSpinner',       w:90,  h:26,
    defaults:{},
    props:['varName','enabled'] },
  JProgressBar:   { cat:'display',    label:'JProgressBar',   w:180, h:24,
    defaults:{ value:'40', min:'0', max:'100' },
    props:['varName','value','min','max','enabled'] },
  JPanel:         { cat:'containers', label:'JPanel',         w:200, h:150,
    defaults:{},
    props:['varName','background','toolTipText'] },
  JList:          { cat:'select',     label:'JList',          w:160, h:100,
    defaults:{ items:'Item 1\nItem 2' },
    props:['varName','items','enabled'] },
  JTable:         { cat:'select',     label:'JTable',         w:240, h:120,
    defaults:{},
    props:['varName','enabled'] },
};

const PAL_CATS = [
  { id:'containers', label:'Containers',         types:['JPanel'] },
  { id:'inputs',     label:'Controls',           types:['JButton','JCheckBox','JRadioButton','JToggleButton','JSlider','JSpinner'] },
  { id:'text',       label:'Text',               types:['JLabel','JTextField','JTextArea','JPasswordField'] },
  { id:'select',     label:'Selection',          types:['JComboBox','JList','JTable'] },
  { id:'display',    label:'Display',            types:['JProgressBar'] },
];

const TYPE_ICONS = {
  JButton:        `<rect x="2" y="7" width="20" height="10" rx="4" stroke-width="1.8"/><line x1="9" y1="12" x2="15" y2="12" stroke-width="2" stroke-linecap="round"/>`,
  JLabel:         `<text x="3" y="17" font-size="15" font-weight="700" font-family="sans-serif" fill="currentColor" stroke="none">Aa</text>`,
  JTextField:     `<rect x="2" y="7" width="20" height="10" rx="2" stroke-width="1.8"/><line x1="5.5" y1="10" x2="5.5" y2="14" stroke-width="1.5"/>`,
  JTextArea:      `<rect x="2" y="2" width="20" height="20" rx="2" stroke-width="1.8"/><line x1="5" y1="8" x2="19" y2="8" stroke-width="1.3"/><line x1="5" y1="12" x2="19" y2="12" stroke-width="1.3"/><line x1="5" y1="16" x2="13" y2="16" stroke-width="1.3"/>`,
  JPasswordField: `<rect x="2" y="7" width="20" height="10" rx="2" stroke-width="1.8"/><circle cx="8" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="16" cy="12" r="1.5" fill="currentColor" stroke="none"/>`,
  JCheckBox:      `<rect x="2" y="3" width="10" height="10" rx="2" stroke-width="1.8"/><polyline points="4.5,8.5 7,11 11,6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><line x1="16" y1="8" x2="22" y2="8" stroke-width="1.8"/>`,
  JRadioButton:   `<circle cx="8" cy="8" r="5.5" stroke-width="1.8"/><circle cx="8" cy="8" r="2" fill="currentColor" stroke="none"/><line x1="15" y1="8" x2="22" y2="8" stroke-width="1.8"/>`,
  JToggleButton:  `<rect x="2" y="7" width="20" height="10" rx="5" stroke-width="1.8"/><circle cx="17" cy="12" r="3.5" fill="currentColor" stroke="none" opacity="0.7"/>`,
  JComboBox:      `<rect x="2" y="7" width="20" height="10" rx="2" stroke-width="1.8"/><line x1="16" y1="7" x2="16" y2="17" stroke-width="1.3"/><polyline points="17.5,10.5 19,12.5 20.5,10.5" stroke-width="1.5" stroke-linejoin="round"/>`,
  JSlider:        `<line x1="2" y1="12" x2="22" y2="12" stroke-width="2"/><circle cx="15" cy="12" r="4" fill="var(--bg,#1e1e1e)" stroke="currentColor" stroke-width="2"/>`,
  JSpinner:       `<rect x="2" y="7" width="15" height="10" rx="2" stroke-width="1.8"/><line x1="17" y1="7" x2="17" y2="12"/><polyline points="16,8.5 18,6.5 20,8.5" stroke-width="1.5" stroke-linejoin="round"/><polyline points="16,15.5 18,17.5 20,15.5" stroke-width="1.5" stroke-linejoin="round"/><line x1="17" y1="12" x2="17" y2="17"/>`,
  JProgressBar:   `<rect x="2" y="9" width="20" height="6" rx="3" stroke-width="1.8"/><rect x="2" y="9" width="13" height="6" rx="3" fill="currentColor" stroke="none" opacity="0.5"/>`,
  JPanel:         `<rect x="2" y="2" width="20" height="20" rx="3" stroke-width="1.8"/>`,
  JList:          `<rect x="2" y="2" width="20" height="20" rx="2" stroke-width="1.8"/><rect x="4" y="5.5" width="16" height="3" rx="1" fill="currentColor" stroke="none" opacity="0.5"/><line x1="4" y1="13" x2="20" y2="13" stroke-width="1.3"/><line x1="4" y1="17" x2="20" y2="17" stroke-width="1.3"/>`,
  JTable:         `<rect x="2" y="2" width="20" height="20" rx="2" stroke-width="1.8"/><line x1="2" y1="8" x2="22" y2="8" stroke-width="1.5"/><line x1="11" y1="2" x2="11" y2="22" stroke-width="1.3"/>`,
};

function svgIcon(type) {
  const paths = TYPE_ICONS[type] || `<rect x="4" y="4" width="16" height="16" rx="2" stroke-width="1.8"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}

function buildPaletteHtml() {
  let html = '';
  for (const cat of PAL_CATS) {
    html += `<div class="pal-cat" data-cat="${cat.id}">`;
    html += `<div class="pal-cat-label">${cat.label}</div>`;
    html += `<div class="pal-grid">`;
    for (const type of cat.types) {
      const def = COMP_DEFS[type];
      if (!def) continue;
      html += `<div class="pal-card" data-type="${type}" data-label="${def.label}" draggable="true" title="${def.label}">`;
      html += svgIcon(type);
      html += `<span class="pal-card-label">${def.label}</span>`;
      html += `</div>`;
    }
    html += `</div></div>`;
  }
  return html;
}

// ── Provider ──────────────────────────────────────────────────────────────────
class FrameEditorProvider {
  static viewType = 'swing.jframeDesigner';

  static register(context, log) {
    const provider = new FrameEditorProvider(context, log);
    const registration = vscode.window.registerCustomEditorProvider(
      FrameEditorProvider.viewType,
      provider,
      { webviewOptions: { retainContextWhenHidden: true }, supportsMultipleEditorsPerDocument: false }
    );
    return { provider, registration };
  }

  constructor(context, log) {
    this._context        = context;
    this._editors        = new Map();
    this._lastFocusedUri = null;
    this._log            = log || (() => {});
  }

  attachPanel(webviewPanel, document) {
    this._log(`attachPanel: ${document.uri.fsPath}`);
    this._setupWebview(webviewPanel, document);
  }

  async resolveCustomTextEditor(document, webviewPanel, _token) {
    this._log(`resolveCustomTextEditor: ${document.uri.fsPath}`);
    webviewPanel.webview.options = { enableScripts: true, localResourceRoots: [] };
    this._setupWebview(webviewPanel, document);
  }

  _setupWebview(webviewPanel, document) {
    const log = this._log;
    const entry = { webviewPanel, disposed: false };
    this._editors.set(document.uri.toString(), entry);

    webviewPanel.webview.html = this._getHtml();
    log('HTML set — waiting for ready');

    webviewPanel.onDidChangeViewState(e => {
      if (e.webviewPanel.active) this._lastFocusedUri = document.uri.toString();
    });
    if (webviewPanel.active) this._lastFocusedUri = document.uri.toString();

    webviewPanel.webview.onDidReceiveMessage(async msg => {
      log(`msg from webview: ${msg.type}`);
      switch (msg.type) {
        case 'ready': {
          const designFile = document.uri.fsPath.replace(/\.java$/, '.swing-design.json');
          let savedState = null;
          try {
            if (fs.existsSync(designFile)) savedState = fs.readFileSync(designFile, 'utf8');
          } catch (_) {}
          log(`sending designReady, savedState=${savedState ? 'yes' : 'none'}`);
          webviewPanel.webview.postMessage({
            type: 'designReady',
            filePath: document.uri.fsPath,
            savedState,
          });
          break;
        }
        case 'generateCode':
          await this._applyGeneratedCode(document, msg.code);
          break;
        case 'generateFullClass':
          await this._applyFullClass(document, msg.code);
          break;
        case 'saveState':
          if (msg.filePath && msg.stateJson) {
            const f = msg.filePath.replace(/\.java$/, '.swing-design.json');
            try { fs.writeFileSync(f, msg.stateJson, 'utf8'); } catch (e) { log('saveState error: ' + e.message); }
          }
          break;
        case 'openInDefaultEditor': {
          const col = webviewPanel.viewColumn || vscode.ViewColumn.Active;
          webviewPanel.dispose();
          await vscode.window.showTextDocument(document.uri, { viewColumn: col, preview: false });
          break;
        }
        case 'error':
          vscode.window.showErrorMessage('Swing Designer: ' + msg.message);
          break;
      }
    }, null, this._context.subscriptions);

    webviewPanel.onDidDispose(() => {
      entry.disposed = true;
      this._editors.delete(document.uri.toString());
      if (this._lastFocusedUri === document.uri.toString()) this._lastFocusedUri = null;
    });
  }

  async _applyGeneratedCode(document, code) {
    const text        = document.getText();
    const edit        = new vscode.WorkspaceEdit();
    const startMarker = '// ── Generated by Swing Toolkit Designer';
    const endMarker   = '// ── End Generated';
    const startIdx    = text.indexOf(startMarker);

    if (startIdx !== -1) {
      const endPos = text.indexOf(endMarker, startIdx);
      if (endPos !== -1) {
        let lineEnd = text.indexOf('\n', endPos);
        lineEnd = lineEnd === -1 ? text.length : lineEnd + 1;
        edit.replace(document.uri,
          new vscode.Range(document.positionAt(startIdx), document.positionAt(lineEnd)), code);
      } else {
        let depth = 0, inBlock = false, fallbackEnd = startIdx;
        for (let i = startIdx; i < text.length; i++) {
          if (text[i] === '{') { depth++; inBlock = true; }
          if (text[i] === '}') { depth--; if (inBlock && depth === 0) { fallbackEnd = i + 1; break; } }
        }
        edit.replace(document.uri,
          new vscode.Range(document.positionAt(startIdx), document.positionAt(fallbackEnd)), code);
      }
    } else {
      const lastBrace = text.lastIndexOf('}');
      if (lastBrace === -1) {
        vscode.window.showErrorMessage('Swing Toolkit: No closing brace found in Java file.');
        return;
      }
      edit.insert(document.uri, document.positionAt(lastBrace), '\n' + code + '\n\n');
    }

    await vscode.workspace.applyEdit(edit);
    await document.save();
    vscode.window.showInformationMessage(
      'Swing Toolkit: Code generated in ' + path.basename(document.uri.fsPath)
    );
  }

  async _applyFullClass(document, code) {
    const text    = document.getText();
    const pkgMatch = text.match(/^(package\s+[\w.]+\s*;)/m);
    const prefix   = pkgMatch ? pkgMatch[1] + '\n\n' : '';
    const edit     = new vscode.WorkspaceEdit();
    const fullRange = new vscode.Range(
      document.positionAt(0),
      document.positionAt(text.length)
    );
    edit.replace(document.uri, fullRange, prefix + code);
    await vscode.workspace.applyEdit(edit);
    await document.save();
    vscode.window.showInformationMessage(
      'Swing Toolkit: Full class written to ' + path.basename(document.uri.fsPath)
    );
  }

  hasActiveEditor() {
    return this._lastFocusedUri !== null && this._editors.has(this._lastFocusedUri);
  }

  postMessageToActiveEditor(msg) {
    if (!this._lastFocusedUri) return;
    const entry = this._editors.get(this._lastFocusedUri);
    if (!entry) return;
    entry.webviewPanel.webview.postMessage(msg);
    entry.webviewPanel.reveal(undefined, false);
  }

  _getHtml() {
    const compDefsJson = JSON.stringify(COMP_DEFS);
    const paletteHtml  = buildPaletteHtml();

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
:root{
  --bg:var(--vscode-editor-background,#1e1e1e);
  --sidebar:var(--vscode-sideBar-background,#252526);
  --fg:var(--vscode-foreground,#ccc);
  --dim:var(--vscode-descriptionForeground,#888);
  --border:var(--vscode-tab-border,rgba(255,255,255,.1));
  --accent:var(--vscode-button-background,#0e639c);
  --input-bg:var(--vscode-input-background,#3c3c3c);
  --input-bd:var(--vscode-input-border,#555);
  --focus:var(--vscode-focusBorder,#007fd4);
  --tabs-bg:var(--vscode-editorGroupHeader-tabsBackground,#252526);
  --tab-afg:var(--vscode-tab-activeForeground,#fff);
  --tab-ifg:var(--vscode-tab-inactiveForeground,#888);
  --tab-line:var(--vscode-tab-activeBorderTop,#007fd4);
  --fl-bg:#f0f0f0;--fl-btn:#d9d9d9;--fl-btn-bd:#999;
  --fl-input:#fff;--fl-input-bd:#7a7a7a;--fl-text:#1a1a1a;
  --fl-accent:#0054cf;--fl-sel:rgba(0,84,207,.18);
  --fl-title-bg:#3c3f41;--fl-title-fg:#bbbcbe;
}
html,body{height:100%;overflow:hidden;background:var(--bg);color:var(--fg);
  font-family:var(--vscode-font-family,'Segoe UI',system-ui,sans-serif);font-size:13px}
#app{display:flex;flex-direction:column;height:100vh}

/* Top toolbar bar — single strip */
#top-bar{display:flex;align-items:center;height:32px;flex-shrink:0;gap:5px;padding:0 8px;
  background:var(--tabs-bg);border-bottom:1px solid var(--border);user-select:none;overflow:hidden}
#btn-source{display:flex;align-items:center;gap:4px;background:none;border:none;
  color:var(--tab-ifg);font:inherit;font-size:11px;cursor:pointer;padding:3px 8px 3px 4px;
  border-radius:3px;transition:color .1s,background .1s;white-space:nowrap;flex-shrink:0}
#btn-source:hover{color:var(--tab-afg);background:rgba(255,255,255,.06)}
.tb-div{width:1px;height:16px;background:var(--border);flex-shrink:0;margin:0 3px}
.tb-lbl{font-size:11px;color:var(--dim);white-space:nowrap}
.tb-sel{background:var(--input-bg);border:1px solid var(--input-bd);color:var(--fg);
  font:inherit;font-size:11px;padding:2px 5px;border-radius:3px;outline:none}
.tb-btn{background:var(--sidebar);border:1px solid var(--border);color:var(--fg);
  font:inherit;font-size:11px;padding:3px 8px;border-radius:3px;cursor:pointer;transition:background .12s;white-space:nowrap}
.tb-btn:hover{background:rgba(255,255,255,.07)}
.tb-btn.on{background:rgba(0,127,212,.25);border-color:var(--focus);color:#60b8ff}
.tb-btn.accent{background:var(--accent);border:none;color:#fff}
.tb-btn.accent:hover{opacity:.85}
.tb-btn.danger{background:#c0392b;border:none;color:#fff}
.tb-btn-sm{background:var(--sidebar);border:1px solid var(--border);color:var(--fg);
  font-size:13px;padding:2px 5px;border-radius:3px;cursor:pointer}
.tb-btn-sm:hover{background:rgba(0,127,212,.2);border-color:var(--focus)}
#align-tools{display:none;align-items:center;gap:2px}
#align-tools.vis{display:flex}
.sep{flex:1}

/* Main */
#main{display:flex;flex:1;overflow:hidden}

/* Palette section (right panel top) */
#pal-section{flex:0 1 340px;border-bottom:1px solid var(--border);display:flex;flex-direction:column;min-height:120px;}
#pal-search-wrap{padding:5px 6px 3px;flex-shrink:0}
#pal-search{width:100%;background:var(--input-bg);border:1px solid var(--input-bd);
  color:var(--fg);font:inherit;font-size:11px;padding:4px 8px;border-radius:3px;outline:none}
#pal-search:focus{border-color:var(--focus)}
#pal-scroll{flex:1;overflow-y:auto;padding:2px 0 8px;min-height:0}
.pal-cat-label{padding:7px 8px 3px;font-size:10px;font-weight:700;letter-spacing:.06em;
  text-transform:uppercase;color:var(--dim);user-select:none}
.pal-grid{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:0 6px 6px}
.pal-card{display:flex;flex-direction:column;align-items:center;justify-content:center;
  gap:4px;padding:8px 4px 6px;background:rgba(255,255,255,.03);
  border:1px solid var(--border);border-radius:5px;cursor:pointer;
  transition:background .12s,border-color .1s;user-select:none}
.pal-card:hover{background:rgba(255,255,255,.07);border-color:var(--focus)}
.pal-card.placing{background:rgba(0,127,212,.2);border-color:var(--focus)}
.pal-card svg{width:20px;height:20px;opacity:.8}
.pal-card-label{font-size:9.5px;color:var(--dim);text-align:center;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;width:100%;padding:0 2px}

/* Canvas */
#canvas-area{flex:1;overflow:auto;background:#0d0d0d;
  display:flex;align-items:flex-start;justify-content:flex-start;padding:28px;position:relative}
#canvas-frame{position:relative;flex-shrink:0;background:var(--fl-bg);
  box-shadow:0 8px 40px rgba(0,0,0,.9),0 0 0 1px rgba(0,0,0,.4);
  display:flex;flex-direction:column}
#canvas-titlebar{height:28px;flex-shrink:0;background:#3c3f41;
  display:flex;align-items:center;padding:0 8px;gap:6px;user-select:none;
  font-size:12px;color:#bbbcbe;border-bottom:1px solid #555}
#canvas-titlebar-dots{display:flex;gap:5px;margin-right:6px}
#canvas-titlebar-dots span{width:11px;height:11px;border-radius:50%;display:inline-block}
#canvas-title-text{flex:1;text-align:center;font-size:12px}
#canvas-inner{position:relative;flex:1}
#canvas-inner{position:relative}
#canvas-grid{position:absolute;inset:0;pointer-events:none;
  background-image:linear-gradient(rgba(0,0,0,.06) 1px,transparent 1px),
    linear-gradient(90deg,rgba(0,0,0,.06) 1px,transparent 1px);
  background-size:8px 8px}
#overlay-layer{position:absolute;inset:0}
#place-badge{display:none;position:absolute;top:10px;left:50%;transform:translateX(-50%);
  background:var(--accent);color:#fff;font-size:11px;padding:5px 16px;border-radius:20px;
  z-index:30;white-space:nowrap;pointer-events:none;box-shadow:0 2px 10px rgba(0,0,0,.4)}
#placement-ghost{position:fixed;pointer-events:none;z-index:10000;display:none;
  align-items:center;justify-content:center;min-width:60px;min-height:22px;
  padding:4px 12px;background:rgba(0,127,212,.18);border:1.5px solid rgba(0,127,212,.85);
  border-radius:4px;font-size:11px;color:#60b8ff;white-space:nowrap;
  box-shadow:0 2px 8px rgba(0,0,0,.4);transform:translate(-50%,-50%)}

/* Overlays */
.comp-ov{position:absolute;cursor:move;border:1.5px solid transparent;
  transition:border-color .1s;overflow:visible}
.comp-ov:hover{border-color:rgba(0,127,212,.45)}
.comp-ov.selected{border:2px solid var(--focus) !important;
  box-shadow:0 0 0 2px rgba(0,127,212,.15)}
.comp-ov.dragging{cursor:grabbing;opacity:.82;
  box-shadow:0 8px 24px rgba(0,0,0,.6)}
.handle{position:absolute;width:7px;height:7px;background:var(--focus);
  border:1.5px solid #fff;border-radius:1px;z-index:10;
  box-shadow:0 1px 3px rgba(0,0,0,.4)}
.handle[data-d="nw"]{top:-4px;left:-4px;cursor:nw-resize}
.handle[data-d="n"]{top:-4px;left:50%;transform:translateX(-50%);cursor:n-resize}
.handle[data-d="ne"]{top:-4px;right:-4px;cursor:ne-resize}
.handle[data-d="e"]{top:50%;right:-4px;transform:translateY(-50%);cursor:e-resize}
.handle[data-d="se"]{bottom:-4px;right:-4px;cursor:se-resize}
.handle[data-d="s"]{bottom:-4px;left:50%;transform:translateX(-50%);cursor:s-resize}
.handle[data-d="sw"]{bottom:-4px;left:-4px;cursor:sw-resize}
.handle[data-d="w"]{top:50%;left:-4px;transform:translateY(-50%);cursor:w-resize}

/* Component mockups */
.sw-mock{width:100%;height:100%;overflow:hidden;box-sizing:border-box;pointer-events:none}
.sw-JButton,.sw-JToggleButton{display:flex;align-items:center;justify-content:center;
  background:linear-gradient(180deg,#f0f0f0 0%,#d9d9d9 100%);
  border:1px solid var(--fl-btn-bd);border-radius:3px;color:var(--fl-text);
  font:12px 'Segoe UI',Dialog,sans-serif;padding:0 12px;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.6)}
.sw-JToggleButton.sw-toggled{background:linear-gradient(180deg,#bdd7f0 0%,#a8c8e8 100%);
  border-color:#5a96c8;color:#003366}
.sw-JLabel{display:flex;align-items:center;color:var(--fl-text);
  font:12px 'Segoe UI',Dialog,sans-serif;padding:0 2px;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sw-JTextField{display:flex;align-items:center;background:var(--fl-input);
  border:1px solid var(--fl-input-bd);border-radius:2px;color:var(--fl-text);
  font:12px 'Segoe UI',monospace;padding:0 6px;
  box-shadow:inset 0 1px 2px rgba(0,0,0,.08)}
.sw-cursor{display:inline-block;width:1.5px;height:13px;background:#1a1a1a;
  margin-right:2px;flex-shrink:0;animation:blink 1s step-end infinite}
@keyframes blink{0%,100%{opacity:1}50%{opacity:0}}
.sw-JTextArea{background:var(--fl-input);border:1px solid var(--fl-input-bd);
  border-radius:2px;color:var(--fl-text);font:12px 'Segoe UI',monospace;
  padding:4px 6px;line-height:1.45;box-shadow:inset 0 1px 2px rgba(0,0,0,.08)}
.sw-JPasswordField{display:flex;align-items:center;background:var(--fl-input);
  border:1px solid var(--fl-input-bd);border-radius:2px;color:var(--fl-text);
  padding:0 8px;letter-spacing:4px;font-size:14px;
  box-shadow:inset 0 1px 2px rgba(0,0,0,.08)}
.sw-JCheckBox,.sw-JRadioButton{display:flex;align-items:center;gap:6px;
  color:var(--fl-text);font:12px 'Segoe UI',Dialog,sans-serif;padding:0 4px}
.sw-checkbox{width:13px;height:13px;flex-shrink:0;background:#fff;
  border:1px solid #777;border-radius:2px;
  display:flex;align-items:center;justify-content:center;
  color:#fff;font-size:9px;font-weight:bold}
.sw-checkbox.sw-checked{background:var(--fl-accent);border-color:var(--fl-accent)}
.sw-radio{width:13px;height:13px;flex-shrink:0;background:#fff;
  border:1px solid #777;border-radius:50%;
  display:flex;align-items:center;justify-content:center}
.sw-radio.sw-checked{background:var(--fl-accent);border-color:var(--fl-accent)}
.sw-radio-dot{width:5px;height:5px;background:#fff;border-radius:50%}
.sw-JComboBox{display:flex;align-items:center;background:var(--fl-input);
  border:1px solid var(--fl-input-bd);border-radius:2px;color:var(--fl-text);
  font:12px 'Segoe UI',Dialog,sans-serif;padding:0 0 0 6px;overflow:hidden;
  box-shadow:inset 0 1px 2px rgba(0,0,0,.06)}
.sw-cmb-text{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sw-cmb-arrow{width:20px;flex-shrink:0;display:flex;align-items:center;justify-content:center;
  background:linear-gradient(180deg,#f0f0f0 0%,#d9d9d9 100%);
  border-left:1px solid var(--fl-input-bd);
  height:100%;font-size:10px;color:#444}
.sw-JSlider{display:flex;align-items:center;padding:0 8px;background:transparent}
.sw-slider-track{position:relative;flex:1;height:4px;background:rgba(0,0,0,.15);border-radius:2px}
.sw-slider-fill{position:absolute;left:0;top:0;bottom:0;background:var(--fl-accent);border-radius:2px}
.sw-slider-thumb{position:absolute;top:50%;transform:translate(-50%,-50%);width:14px;height:14px;
  background:linear-gradient(180deg,#f0f0f0,#d9d9d9);border:1px solid #999;border-radius:50%;
  box-shadow:0 1px 3px rgba(0,0,0,.3)}
.sw-JSpinner{display:flex;align-items:center;background:var(--fl-input);
  border:1px solid var(--fl-input-bd);border-radius:2px;overflow:hidden}
.sw-spin-val{flex:1;text-align:center;color:var(--fl-text);font:12px 'Segoe UI',monospace;padding:0 4px}
.sw-spin-btns{display:flex;flex-direction:column;background:linear-gradient(180deg,#f0f0f0,#d9d9d9);
  border-left:1px solid var(--fl-input-bd);height:100%}
.sw-spin-btns>div{flex:1;display:flex;align-items:center;justify-content:center;
  font-size:8px;color:#555;line-height:1}
.sw-spin-btns>div+div{border-top:1px solid var(--fl-input-bd)}
.sw-JProgressBar{position:relative;background:rgba(0,0,0,.08);
  border:1px solid var(--fl-input-bd);border-radius:3px;overflow:hidden}
.sw-pb-fill{position:absolute;left:0;top:0;bottom:0;
  background:linear-gradient(90deg,#0054cf,#3a7bd5);border-radius:3px}
.sw-pb-text{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;
  font-size:10px;font-weight:600;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.4)}
.sw-JPanel{width:100%;height:100%;background:rgba(0,0,0,.025);
  border:1px dashed rgba(0,0,0,.3)}
.sw-JList{background:var(--fl-input);border:1px solid var(--fl-input-bd);border-radius:2px;overflow:hidden}
.sw-list-item{padding:2px 6px;font:11px 'Segoe UI',sans-serif;color:var(--fl-text);
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-bottom:1px solid rgba(0,0,0,.06)}
.sw-list-sel{background:var(--fl-accent);color:#fff}
.sw-JTable{display:flex;flex-direction:column;background:var(--fl-input);
  border:1px solid var(--fl-input-bd);border-radius:2px;overflow:hidden}
.sw-table-head{display:flex;background:#e0e0e0;border-bottom:1px solid var(--fl-input-bd)}
.sw-table-row{display:flex;border-bottom:1px solid rgba(0,0,0,.06)}
.sw-table-cell{flex:1;padding:2px 6px;font-size:11px;color:var(--fl-text);
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sw-table-head .sw-table-cell{font-weight:600;font-size:10px;color:#444}

/* Right panel (palette + nav + properties) */
#right-panel{width:232px;flex-shrink:0;background:var(--sidebar);
  border-left:1px solid var(--border);display:flex;flex-direction:column;overflow:hidden}
#nav-section{flex-shrink:0;border-bottom:1px solid var(--border)}
#props-section{flex:1;display:flex;flex-direction:column;overflow:hidden}
.panel-hdr{padding:6px 10px;font-size:10px;font-weight:700;letter-spacing:.06em;
  text-transform:uppercase;color:var(--dim);border-bottom:1px solid var(--border);user-select:none}
#nav-list{max-height:130px;overflow-y:auto}
.nav-item{padding:3px 10px;font-size:11px;cursor:pointer;white-space:nowrap;
  overflow:hidden;text-overflow:ellipsis}
.nav-item:hover{background:rgba(255,255,255,.05)}
.nav-item.sel{background:rgba(0,127,212,.2);color:#60b8ff}
.nav-empty{padding:8px 10px;font-size:11px;color:var(--dim);font-style:italic}
#props-content{flex:1;overflow-y:auto}
.props-none{padding:16px 10px;font-size:11px;color:var(--dim);text-align:center;font-style:italic}
.props-type-hdr{padding:8px 10px 5px;font-size:11px;font-weight:600;color:var(--fg);
  border-bottom:1px solid var(--border)}
.props-section{padding:5px 10px 3px;font-size:10px;font-weight:700;letter-spacing:.06em;
  text-transform:uppercase;color:var(--dim);margin-top:3px}
.geom-row{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px 10px}
.geom-field{display:flex;flex-direction:column;gap:2px}
.geom-field label{font-size:10px;color:var(--dim)}
.geom-field input{background:var(--input-bg);border:1px solid var(--input-bd);color:var(--fg);
  font:inherit;font-size:11px;padding:3px 5px;border-radius:3px;outline:none;width:100%}
.geom-field input:focus{border-color:var(--focus)}
.prop-row{padding:4px 10px 3px;border-bottom:1px solid rgba(255,255,255,.03)}
.prop-lbl{font-size:10.5px;color:var(--dim);margin-bottom:2px}
.prop-inp{width:100%;background:var(--input-bg);border:1px solid var(--input-bd);
  color:var(--fg);font:inherit;font-size:11px;padding:3px 6px;border-radius:3px;outline:none}
.prop-inp:focus{border-color:var(--focus)}
.prop-inp[type=color]{height:24px;padding:1px 2px;cursor:pointer}
.prop-inp[type=checkbox]{width:auto;cursor:pointer}
.prop-ta{height:56px;resize:vertical}
.prop-hint{font-size:10px;color:var(--dim);margin-top:1px}
.props-actions{display:flex;gap:6px;padding:8px 10px}
.props-btn{flex:1;background:var(--accent);border:none;color:#fff;
  font:inherit;font-size:11px;padding:5px;border-radius:3px;cursor:pointer}
.props-btn:hover{opacity:.85}
.props-btn.danger{background:#c0392b}

/* Status bar */
#status-bar{height:22px;flex-shrink:0;display:flex;align-items:center;gap:0;padding:0 10px;
  background:var(--tabs-bg);border-top:1px solid var(--border);font-size:10.5px;
  color:var(--dim);user-select:none;overflow:hidden}
.sb-item{padding:0 10px;border-right:1px solid var(--border);white-space:nowrap;line-height:22px}
.sb-item:first-child{padding-left:0}
.sb-sep{flex:1}
.sb-item.accent{color:var(--focus)}

/* Context menu */
#ctx-menu{position:fixed;z-index:99999;background:var(--sidebar);border:1px solid var(--border);
  border-radius:5px;padding:3px 0;box-shadow:0 4px 20px rgba(0,0,0,.6);min-width:160px;display:none}
.ctx-item{padding:5px 14px;font-size:11.5px;cursor:pointer;color:var(--fg);white-space:nowrap}
.ctx-item:hover{background:rgba(255,255,255,.07)}
.ctx-item.disabled{opacity:.35;pointer-events:none}
.ctx-item.danger{color:#e06060}
.ctx-sep{height:1px;background:var(--border);margin:3px 0}
.ctx-shortcut{float:right;opacity:.45;margin-left:20px;font-size:10px}
</style>
</head>
<body>
<div id="app">
  <div id="top-bar">
    <button id="btn-source">
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="15 18 9 12 15 6"/></svg>
      Source
    </button>
    <div class="tb-div"></div>
    <span class="tb-lbl">Canvas</span>
    <select class="tb-sel" id="canvas-size-sel">
      <option value="800x600">800 × 600</option>
      <option value="1280x720">1280 × 720</option>
      <option value="1920x1080">1920 × 1080</option>
      <option value="400x300">400 × 300</option>
      <option value="600x400">600 × 400</option>
    </select>
    <span class="tb-lbl">Zoom</span>
    <select class="tb-sel" id="zoom-sel">
      <option value="0.5">50%</option>
      <option value="0.75">75%</option>
      <option value="1" selected>100%</option>
      <option value="1.25">125%</option>
      <option value="1.5">150%</option>
      <option value="2">200%</option>
    </select>
    <button class="tb-btn on" id="btn-snap">Snap</button>
    <div id="align-tools">
      <div class="tb-div"></div>
      <span class="tb-lbl">Align:</span>
      <button class="tb-btn-sm" id="align-left"   title="Align Left">&#x22A2;</button>
      <button class="tb-btn-sm" id="align-hcenter" title="Center H">&#x2194;</button>
      <button class="tb-btn-sm" id="align-right"  title="Align Right">&#x22A3;</button>
      <button class="tb-btn-sm" id="align-top"    title="Align Top">&#x22A4;</button>
      <button class="tb-btn-sm" id="align-vcenter" title="Center V">&#x2195;</button>
      <button class="tb-btn-sm" id="align-bottom" title="Align Bottom">&#x22A5;</button>
    </div>
    <span class="sep"></span>
    <button class="tb-btn danger" id="btn-clear">Clear</button>
    <button class="tb-btn" id="btn-gen-class">&#x1F4C4; Full Class</button>
    <span class="sb-item" id="tb-autosave" style="font-size:10px;opacity:.5;padding:0 6px"></span>
  </div>

  <div id="main">
    <div id="canvas-area">
      <div id="place-badge">&#x2726; Click to place &middot; <span id="place-type-text"></span> &middot; ESC cancel</div>
      <div id="canvas-frame">
        <div id="canvas-titlebar">
          <div id="canvas-titlebar-dots">
            <span style="background:#ff5f57"></span>
            <span style="background:#febc2e"></span>
            <span style="background:#28c840"></span>
          </div>
          <span id="canvas-title-text">Frame</span>
        </div>
        <div id="canvas-inner">
          <div id="canvas-grid"></div>
          <div id="overlay-layer"></div>
        </div>
      </div>
    </div>

    <div id="right-panel">
      <div id="pal-section">
        <div class="panel-hdr">Components</div>
        <div id="pal-search-wrap">
          <input id="pal-search" type="text" placeholder="Search..." autocomplete="off" spellcheck="false">
        </div>
        <div id="pal-scroll">${paletteHtml}</div>
      </div>
      <div id="nav-section">
        <div class="panel-hdr">Navigator</div>
        <div id="nav-list"><div class="nav-empty">No components</div></div>
      </div>
      <div id="props-section">
        <div class="panel-hdr">Properties</div>
        <div id="props-content"><div class="props-none">Select a component</div></div>
      </div>
    </div>
  </div>
  <div id="status-bar">
    <span class="sb-item" id="sb-pos">x: —  y: —</span>
    <span class="sb-item" id="sb-size">w: —  h: —</span>
    <span class="sb-item" id="sb-zoom">100%</span>
    <span class="sb-sep"></span>
    <span class="sb-item" id="sb-count">0 components</span>
  </div>
</div>
<div id="ctx-menu">
  <div class="ctx-item" id="ctx-dup">Duplicate<span class="ctx-shortcut">Ctrl+D</span></div>
  <div class="ctx-item" id="ctx-front">Bring to Front</div>
  <div class="ctx-item" id="ctx-back">Send to Back</div>
  <div class="ctx-sep"></div>
  <div class="ctx-item danger" id="ctx-del">Delete<span class="ctx-shortcut">Del</span></div>
</div>
<div id="placement-ghost"></div>

<script>
var COMP_DEFS = ${compDefsJson};

// ── State ──────────────────────────────────────────────────────────
var STATE        = { canvas:{ w:800, h:600 }, components:[] };
var undoStack    = [], redoStack = [];
var selId        = null;
var dZoom        = 1;
var snapEnabled  = true;
var placementType = null;
var filePath     = null;
var clipboard    = null;
var vscodeApi;
var ghostMoveL   = null;

// ── Helpers ────────────────────────────────────────────────────────
function snap(v) { return snapEnabled ? Math.round(v/8)*8 : Math.round(v); }
function escHtml(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function escAttr(s) { return String(s).replace(/"/g,'&quot;'); }
function deepClone(o) { return JSON.parse(JSON.stringify(o)); }
function pushHistory() {
  undoStack.push(deepClone(STATE));
  if (undoStack.length > 50) undoStack.shift();
  redoStack = [];
}

// ── Mockup HTML ────────────────────────────────────────────────────
function mockupHtml(comp) {
  var t = comp.type, p = comp.props, tx = escHtml(p.text || '');
  switch(t) {
    case 'JButton':
      return '<div class="sw-mock sw-JButton">' + (tx||'Button') + '</div>';
    case 'JToggleButton':
      return '<div class="sw-mock sw-JToggleButton' + (p.selected==='true'?' sw-toggled':'') + '">' + (tx||'Toggle') + '</div>';
    case 'JLabel':
      return '<div class="sw-mock sw-JLabel">' + (tx||'Label') + '</div>';
    case 'JTextField':
      return '<div class="sw-mock sw-JTextField"><span class="sw-cursor"></span>' + (tx?'<span>'+tx+'</span>':'') + '</div>';
    case 'JTextArea':
      var lines = (p.text||'').split('\\n').slice(0,5).map(function(l){return escHtml(l);});
      return '<div class="sw-mock sw-JTextArea">' + lines.join('<br>') + '</div>';
    case 'JPasswordField':
      return '<div class="sw-mock sw-JPasswordField">&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;</div>';
    case 'JCheckBox':
      var ck = p.selected==='true';
      return '<div class="sw-mock sw-JCheckBox">' +
        '<div class="sw-checkbox' + (ck?' sw-checked':'') + '">' + (ck?'&#x2713;':'') + '</div>' +
        '<span>' + (tx||'CheckBox') + '</span></div>';
    case 'JRadioButton':
      var rd = p.selected==='true';
      return '<div class="sw-mock sw-JRadioButton">' +
        '<div class="sw-radio' + (rd?' sw-checked':'') + '">' + (rd?'<div class="sw-radio-dot"></div>':'') + '</div>' +
        '<span>' + (tx||'RadioButton') + '</span></div>';
    case 'JComboBox':
      var fi = escHtml((p.items||'Item 1').split('\\n')[0]);
      return '<div class="sw-mock sw-JComboBox"><span class="sw-cmb-text">' + fi + '</span><div class="sw-cmb-arrow">&#x25BE;</div></div>';
    case 'JSlider':
      var mn=parseInt(p.min||'0'), mx=parseInt(p.max||'100'), vl=parseInt(p.value||'50');
      var pc = mx>mn ? ((vl-mn)/(mx-mn)*100).toFixed(1) : '50';
      return '<div class="sw-mock sw-JSlider"><div class="sw-slider-track">' +
        '<div class="sw-slider-fill" style="width:'+pc+'%"></div>' +
        '<div class="sw-slider-thumb" style="left:'+pc+'%"></div></div></div>';
    case 'JSpinner':
      return '<div class="sw-mock sw-JSpinner"><span class="sw-spin-val">0</span>' +
        '<div class="sw-spin-btns"><div>&#9650;</div><div>&#9660;</div></div></div>';
    case 'JProgressBar':
      var pm=parseInt(p.min||'0'),px2=parseInt(p.max||'100'),pv=parseInt(p.value||'40');
      var pp = px2>pm ? ((pv-pm)/(px2-pm)*100).toFixed(1) : '40';
      return '<div class="sw-mock sw-JProgressBar"><div class="sw-pb-fill" style="width:'+pp+'%"></div>' +
        '<span class="sw-pb-text">'+pp+'%</span></div>';
    case 'JPanel':
      return '<div class="sw-mock sw-JPanel"></div>';
    case 'JList':
      var litems = (p.items||'Item 1\\nItem 2').split('\\n').slice(0,6);
      return '<div class="sw-mock sw-JList">' +
        litems.map(function(i,idx){ return '<div class="sw-list-item'+(idx===0?' sw-list-sel':'')+'">'+escHtml(i)+'</div>'; }).join('') +
        '</div>';
    case 'JTable':
      return '<div class="sw-mock sw-JTable">' +
        '<div class="sw-table-head"><div class="sw-table-cell">Col 1</div><div class="sw-table-cell">Col 2</div></div>' +
        '<div class="sw-table-row"><div class="sw-table-cell">A</div><div class="sw-table-cell">B</div></div>' +
        '<div class="sw-table-row"><div class="sw-table-cell">C</div><div class="sw-table-cell">D</div></div>' +
        '</div>';
    default:
      return '<div class="sw-mock" style="background:#44f;color:#fff;font-size:10px;padding:2px">'+t+'</div>';
  }
}

function applyMockupStyle(div, comp) {
  var mock = div.querySelector('.sw-mock');
  if (!mock) return;
  var p = comp.props;
  if (p.fontFamily) mock.style.fontFamily = p.fontFamily;
  if (p.fontSize)   mock.style.fontSize   = p.fontSize + 'px';
  if (p.fontBold)   mock.style.fontWeight = p.fontBold   === 'true' ? 'bold'   : '';
  if (p.fontItalic) mock.style.fontStyle  = p.fontItalic === 'true' ? 'italic' : '';
  if (p.background && comp.type !== 'JLabel') mock.style.backgroundColor = p.background;
  if (p.foreground) mock.style.color = p.foreground;
  if (p.enabled === 'false') mock.style.opacity = '0.42';
  else mock.style.opacity = '';
}

// ── Status bar ─────────────────────────────────────────────────────
function updateStatusBar() {
  var c = selId ? STATE.components.find(function(c){return c.id===selId;}) : null;
  document.getElementById('sb-pos').textContent  = c ? 'x: '+c.x+'  y: '+c.y : 'x: —  y: —';
  document.getElementById('sb-size').textContent = c ? 'w: '+c.w+'  h: '+c.h : 'w: —  h: —';
  document.getElementById('sb-count').textContent = STATE.components.length + ' component' + (STATE.components.length===1?'':'s');
  document.getElementById('sb-zoom').textContent = Math.round(dZoom*100)+'%';
}

// ── Render ─────────────────────────────────────────────────────────
function renderAll() { renderCanvas(); renderNav(); updateCanvasSize(); updateStatusBar(); }

function renderCanvas() {
  var layer = document.getElementById('overlay-layer');
  layer.innerHTML = '';
  STATE.components.forEach(function(comp) { layer.appendChild(createOverlay(comp)); });
}

function createOverlay(comp) {
  var div = document.createElement('div');
  div.className = 'comp-ov' + (comp.id === selId ? ' selected' : '');
  div.style.left   = (comp.x * dZoom) + 'px';
  div.style.top    = (comp.y * dZoom) + 'px';
  div.style.width  = (comp.w * dZoom) + 'px';
  div.style.height = (comp.h * dZoom) + 'px';
  div.dataset.id   = comp.id;
  div.innerHTML    = mockupHtml(comp);
  applyMockupStyle(div, comp);

  if (comp.id === selId) {
    ['nw','n','ne','e','se','s','sw','w'].forEach(function(d) {
      var h = document.createElement('div');
      h.className = 'handle'; h.dataset.d = d;
      h.addEventListener('mousedown', function(e) { e.stopPropagation(); startResize(e, comp, d); });
      div.appendChild(h);
    });
  }

  div.addEventListener('mousedown', function(e) {
    if (e.button !== 0) return;
    e.stopPropagation();
    selectComp(comp.id);
    if (!e.target.dataset.d) startMove(e, comp, div);
  });
  div.addEventListener('dblclick', function(e) {
    e.stopPropagation();
    selectComp(comp.id);
    setTimeout(function() {
      var inp = document.querySelector('#props-content [data-key="text"]');
      if (!inp) inp = document.querySelector('#props-content [data-key="items"]');
      if (inp) { inp.focus(); inp.select(); }
    }, 60);
  });
  div.addEventListener('contextmenu', function(e) {
    e.preventDefault(); e.stopPropagation();
    selectComp(comp.id);
    showCtxMenu(e.clientX, e.clientY);
  });
  return div;
}

function updateCanvasSize() {
  var inner = document.getElementById('canvas-inner');
  var frame = document.getElementById('canvas-frame');
  var w = (STATE.canvas.w * dZoom), h = (STATE.canvas.h * dZoom);
  inner.style.width  = w + 'px';
  inner.style.height = h + 'px';
  frame.style.width  = w + 'px';
  var g = document.getElementById('canvas-grid');
  g.style.backgroundSize = (8*dZoom) + 'px ' + (8*dZoom) + 'px';
  var title = document.getElementById('canvas-title-text');
  if (title) title.textContent = (filePath ? filePath.replace(/\\\\/g,'/').split('/').pop().replace(/\\.java$/,'') : 'Frame') + '  ['+STATE.canvas.w+'×'+STATE.canvas.h+']';
}

// ── Selection ──────────────────────────────────────────────────────
function selectComp(id) {
  selId = id;
  renderCanvas();
  var comp = STATE.components.find(function(c){ return c.id === id; });
  if (comp) showProps(comp);
  renderNav();
  document.getElementById('align-tools').classList.add('vis');
  updateStatusBar();
}

function deselectAll() {
  selId = null;
  renderCanvas();
  renderNav();
  document.getElementById('props-content').innerHTML = '<div class="props-none">Select a component</div>';
  document.getElementById('align-tools').classList.remove('vis');
  updateStatusBar();
}

// ── Move ───────────────────────────────────────────────────────────
var moveState = null;
function startMove(e, comp, ovDiv) {
  if (placementType) return;
  ovDiv.classList.add('dragging');
  moveState = { id:comp.id, sx:e.clientX, sy:e.clientY, ox:comp.x, oy:comp.y, ov:ovDiv };
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onMoveEnd);
}
function onMove(e) {
  if (!moveState) return;
  var nx = snap(moveState.ox + (e.clientX-moveState.sx)/dZoom);
  var ny = snap(moveState.oy + (e.clientY-moveState.sy)/dZoom);
  moveState.ov.style.left = (nx*dZoom)+'px';
  moveState.ov.style.top  = (ny*dZoom)+'px';
  moveState.px = nx; moveState.py = ny;
  document.getElementById('sb-pos').textContent = 'x: '+nx+'  y: '+ny;
}
function onMoveEnd() {
  window.removeEventListener('mousemove', onMove);
  window.removeEventListener('mouseup', onMoveEnd);
  if (!moveState) return;
  moveState.ov.classList.remove('dragging');
  if (moveState.px !== undefined) {
    pushHistory();
    var c = STATE.components.find(function(c){ return c.id===moveState.id; });
    if (c) { c.x=moveState.px; c.y=moveState.py; }
  }
  var id = moveState.id; moveState = null;
  selectComp(id); saveState();
}

// ── Resize ─────────────────────────────────────────────────────────
var resizeState = null;
function startResize(e, comp, dir) {
  resizeState = { id:comp.id, dir:dir, sx:e.clientX, sy:e.clientY,
    ox:comp.x, oy:comp.y, ow:comp.w, oh:comp.h };
  window.addEventListener('mousemove', onResize);
  window.addEventListener('mouseup', onResizeEnd);
}
function onResize(e) {
  if (!resizeState) return;
  var dx=(e.clientX-resizeState.sx)/dZoom, dy=(e.clientY-resizeState.sy)/dZoom;
  var d=resizeState.dir, x=resizeState.ox, y=resizeState.oy, w=resizeState.ow, h=resizeState.oh;
  if (d.indexOf('e')>=0) w=Math.max(20,snap(w+dx));
  if (d.indexOf('s')>=0) h=Math.max(10,snap(h+dy));
  if (d.indexOf('w')>=0){var nx=snap(x+dx);w=Math.max(20,w+(x-nx));x=nx;}
  if (d.indexOf('n')>=0){var ny=snap(y+dy);h=Math.max(10,h+(y-ny));y=ny;}
  resizeState.px=Math.round(x);resizeState.py=Math.round(y);
  resizeState.pw=Math.round(w);resizeState.ph=Math.round(h);
  var ov=document.querySelector('[data-id="'+resizeState.id+'"]');
  if(ov){ov.style.left=(resizeState.px*dZoom)+'px';ov.style.top=(resizeState.py*dZoom)+'px';
    ov.style.width=(resizeState.pw*dZoom)+'px';ov.style.height=(resizeState.ph*dZoom)+'px';}
  document.getElementById('sb-pos').textContent  = 'x: '+resizeState.px+'  y: '+resizeState.py;
  document.getElementById('sb-size').textContent = 'w: '+resizeState.pw+'  h: '+resizeState.ph;
}
function onResizeEnd() {
  window.removeEventListener('mousemove', onResize);
  window.removeEventListener('mouseup', onResizeEnd);
  if (!resizeState) return;
  if (resizeState.pw !== undefined) {
    pushHistory();
    var c=STATE.components.find(function(c){return c.id===resizeState.id;});
    if(c){c.x=resizeState.px;c.y=resizeState.py;c.w=resizeState.pw;c.h=resizeState.ph;}
  }
  var id=resizeState.id; resizeState=null;
  selectComp(id); saveState();
}

// ── Add / Delete / Duplicate ───────────────────────────────────────
function addComponent(type, x, y) {
  var def = COMP_DEFS[type]; if (!def) return;
  pushHistory();
  var id = 'c'+Date.now();
  var props = {};
  var dk = Object.keys(def.defaults||{});
  for (var i=0;i<dk.length;i++) props[dk[i]] = def.defaults[dk[i]];
  STATE.components.push({ id:id, type:type, x:snap(x), y:snap(y), w:def.w, h:def.h, props:props });
  renderCanvas(); renderNav(); selectComp(id); saveState();
}

function deleteSelected() {
  if (!selId) return;
  pushHistory();
  STATE.components = STATE.components.filter(function(c){return c.id!==selId;});
  selId=null; renderAll();
  document.getElementById('props-content').innerHTML='<div class="props-none">Select a component</div>';
  document.getElementById('align-tools').classList.remove('vis');
  saveState();
}

function duplicateSelected() {
  var comp = STATE.components.find(function(c){return c.id===selId;}); if (!comp) return;
  pushHistory();
  var nc = deepClone(comp); nc.id='c'+Date.now(); nc.x=snap(comp.x+20); nc.y=snap(comp.y+20);
  delete nc.props.varName;
  STATE.components.push(nc); renderCanvas(); renderNav(); selectComp(nc.id); saveState();
}

// ── Z-order ────────────────────────────────────────────────────────
function bringToFront() {
  var idx=STATE.components.findIndex(function(c){return c.id===selId;}); if(idx<0) return;
  pushHistory();
  STATE.components.push(STATE.components.splice(idx,1)[0]);
  renderCanvas(); selectComp(selId); saveState();
}
function sendToBack() {
  var idx=STATE.components.findIndex(function(c){return c.id===selId;}); if(idx<0) return;
  pushHistory();
  STATE.components.unshift(STATE.components.splice(idx,1)[0]);
  renderCanvas(); selectComp(selId); saveState();
}

// ── Context menu ───────────────────────────────────────────────────
function showCtxMenu(x, y) {
  var menu=document.getElementById('ctx-menu');
  menu.style.left=x+'px'; menu.style.top=y+'px'; menu.style.display='block';
  var vp=document.documentElement;
  var mr=menu.getBoundingClientRect();
  if(mr.right>vp.clientWidth)  menu.style.left=(x-(mr.right-vp.clientWidth)-4)+'px';
  if(mr.bottom>vp.clientHeight) menu.style.top=(y-(mr.bottom-vp.clientHeight)-4)+'px';
}

// ── Align ──────────────────────────────────────────────────────────
function alignComp(dir) {
  var c = STATE.components.find(function(c){return c.id===selId;}); if (!c) return;
  pushHistory();
  var cw=STATE.canvas.w, ch=STATE.canvas.h;
  if(dir==='left')    c.x=0;
  if(dir==='right')   c.x=cw-c.w;
  if(dir==='hcenter') c.x=Math.round((cw-c.w)/2);
  if(dir==='top')     c.y=0;
  if(dir==='bottom')  c.y=ch-c.h;
  if(dir==='vcenter') c.y=Math.round((ch-c.h)/2);
  selectComp(selId); saveState();
}

// ── Undo/Redo ──────────────────────────────────────────────────────
function undo() {
  if (!undoStack.length) return;
  redoStack.push(deepClone(STATE)); STATE=undoStack.pop();
  selId=null; renderAll();
  document.getElementById('props-content').innerHTML='<div class="props-none">Select a component</div>';
  document.getElementById('align-tools').classList.remove('vis');
}
function redo() {
  if (!redoStack.length) return;
  undoStack.push(deepClone(STATE)); STATE=redoStack.pop();
  selId=null; renderAll();
  document.getElementById('props-content').innerHTML='<div class="props-none">Select a component</div>';
  document.getElementById('align-tools').classList.remove('vis');
}

// ── Navigator ──────────────────────────────────────────────────────
var AUTO_PFX = {JButton:'btn',JLabel:'lbl',JTextField:'txt',JTextArea:'txa',
  JPasswordField:'pwd',JCheckBox:'chk',JRadioButton:'rdb',JToggleButton:'tgl',
  JComboBox:'cmb',JList:'lst',JSlider:'sld',JSpinner:'spn',
  JProgressBar:'prg',JPanel:'pnl',JTable:'tbl'};
function autoVar(type, id) {
  var pfx = AUTO_PFX[type]||(type.charAt(1).toLowerCase()+type.slice(2));
  var idx = STATE.components.findIndex(function(c){return c.id===id;});
  return pfx+(idx+1);
}
function renderNav() {
  var list = document.getElementById('nav-list');
  if (!STATE.components.length) { list.innerHTML='<div class="nav-empty">No components</div>'; return; }
  list.innerHTML = STATE.components.map(function(c) {
    var name = (c.props.varName&&c.props.varName.trim()) ? c.props.varName : autoVar(c.type,c.id);
    return '<div class="nav-item'+(c.id===selId?' sel':'')+'" onclick="selectComp(\''+c.id+'\')">'+
      escHtml(c.type)+' — '+escHtml(name)+'</div>';
  }).join('');
}

// ── Properties panel ───────────────────────────────────────────────
function showProps(comp) {
  if (!comp) { deselectAll(); return; }
  var def = COMP_DEFS[comp.type], meta = def ? def.props : [];
  var panel = document.getElementById('props-content');
  var html = '<div class="props-type-hdr">'+escHtml(comp.type)+'</div>';
  html += '<div class="props-section">Geometry</div>';
  html += '<div class="geom-row">';
  html += '<div class="geom-field"><label>X</label><input type="number" data-geom="x" value="'+comp.x+'"></div>';
  html += '<div class="geom-field"><label>Y</label><input type="number" data-geom="y" value="'+comp.y+'"></div>';
  html += '<div class="geom-field"><label>W</label><input type="number" data-geom="w" value="'+comp.w+'"></div>';
  html += '<div class="geom-field"><label>H</label><input type="number" data-geom="h" value="'+comp.h+'"></div>';
  html += '</div>';
  if (meta.length) {
    html += '<div class="props-section">Properties</div>';
    for (var i=0;i<meta.length;i++) {
      var key=meta[i], val=comp.props[key]!==undefined?comp.props[key]:'';
      html += '<div class="prop-row"><div class="prop-lbl">'+escHtml(key)+'</div>';
      if (key==='varName') {
        html += '<input type="text" class="prop-inp" data-key="varName" value="'+escAttr(val)+'" placeholder="auto">';
        html += '<div class="prop-hint">e.g. btnSubmit</div>';
      } else if (key==='fontFamily') {
        var fams=['SansSerif','Serif','Monospaced','Dialog'];
        html += '<select class="prop-inp" data-key="fontFamily">';
        for(var fi=0;fi<fams.length;fi++) html+='<option value="'+fams[fi]+'"'+(val===fams[fi]?' selected':'')+'>'+fams[fi]+'</option>';
        html += '</select>';
      } else if (key==='fontSize') {
        html += '<input type="number" class="prop-inp" data-key="fontSize" min="8" max="72" value="'+(val||'12')+'">';
      } else if (['fontBold','fontItalic','selected','enabled','editable','lineWrap'].indexOf(key)>=0) {
        var ck = val==='true'||(val===''&&key==='enabled');
        html += '<input type="checkbox" class="prop-inp" data-key="'+key+'"'+(ck?' checked':'')+' style="margin-top:3px">';
      } else if (key==='background'||key==='foreground') {
        var clr = val||(key==='background'?'#2b2d30':'#bbbcbe');
        html += '<input type="color" class="prop-inp" data-key="'+key+'" value="'+escAttr(clr)+'">';
      } else if (key==='items') {
        html += '<textarea class="prop-inp prop-ta" data-key="'+key+'">'+escHtml(val)+'</textarea>';
      } else if (['min','max','value'].indexOf(key)>=0) {
        html += '<input type="number" class="prop-inp" data-key="'+key+'" value="'+(val||'0')+'">';
      } else {
        html += '<input type="text" class="prop-inp" data-key="'+key+'" value="'+escAttr(val)+'">';
      }
      html += '</div>';
    }
  }
  html += '<div class="props-actions"><button class="props-btn" onclick="duplicateSelected()">Duplicate</button>' +
    '<button class="props-btn danger" onclick="deleteSelected()">Delete</button></div>';
  panel.innerHTML = html;

  panel.querySelectorAll('[data-geom]').forEach(function(inp) {
    inp.addEventListener('change', function() {
      var v=parseInt(inp.value)||0, g=inp.dataset.geom;
      var c2=STATE.components.find(function(c){return c.id===selId;}); if(!c2) return;
      pushHistory();
      if(g==='x')c2.x=v; else if(g==='y')c2.y=v;
      else if(g==='w')c2.w=Math.max(10,v); else if(g==='h')c2.h=Math.max(10,v);
      renderCanvas(); updateCanvasSize(); selectComp(selId); saveState();
    });
  });

  panel.querySelectorAll('[data-key]').forEach(function(inp) {
    var ev = inp.type==='checkbox'?'change':(inp.tagName==='TEXTAREA'?'input':'change');
    inp.addEventListener(ev, function() {
      var value = inp.type==='checkbox'?inp.checked.toString():inp.value;
      var k = inp.dataset.key;
      var c3=STATE.components.find(function(c){return c.id===selId;}); if(!c3) return;
      pushHistory(); c3.props[k]=value;
      var ov=document.querySelector('[data-id="'+selId+'"]');
      if(ov){
        ov.innerHTML=mockupHtml(c3); applyMockupStyle(ov,c3);
        if(c3.id===selId){
          ['nw','n','ne','e','se','s','sw','w'].forEach(function(d){
            var h2=document.createElement('div');h2.className='handle';h2.dataset.d=d;
            h2.addEventListener('mousedown',function(e){e.stopPropagation();startResize(e,c3,d);});
            ov.appendChild(h2);
          });
        }
      }
      renderNav(); saveState();
    });
  });
}

// ── Code generation ────────────────────────────────────────────────
var CG_PFX = {JButton:'btn',JLabel:'lbl',JTextField:'txt',JTextArea:'txa',
  JPasswordField:'pwd',JCheckBox:'chk',JRadioButton:'rdb',JToggleButton:'tgl',
  JComboBox:'cmb',JList:'lst',JSlider:'sld',JSpinner:'spn',
  JProgressBar:'prg',JPanel:'pnl',JSeparator:'sep',JTable:'tbl'};
var ACT_L = ['JButton','JCheckBox','JRadioButton','JComboBox','JToggleButton'];
var CHG_L = ['JSlider','JSpinner'];
var TXT_T = ['JButton','JLabel','JTextField','JTextArea','JCheckBox','JRadioButton','JToggleButton'];

function escJava(s) { return s.replace(/\\/g,'\\\\').replace(/"/g,'\\"').replace(/\n/g,'\\n'); }

function buildCode() {
  var comps=STATE.components, cw=STATE.canvas.w, ch=STATE.canvas.h;
  var counters={}, idToVar={}, used={};
  comps.forEach(function(c) {
    var cv=c.props.varName;
    if(cv&&cv.trim()&&/^[a-z][a-zA-Z0-9_]*$/.test(cv.trim())){
      var base=cv.trim(), suf=2;
      while(used[base]) base=cv.trim()+suf++;
      idToVar[c.id]=base; used[base]=true;
    } else {
      var pfx=CG_PFX[c.type]||(c.type.charAt(1).toLowerCase()+c.type.slice(2));
      counters[pfx]=(counters[pfx]||0)+1;
      var nm=pfx+counters[pfx];
      idToVar[c.id]=nm; used[nm]=true;
    }
  });
  var fields='', init='    private void initComponents() {\\n';
  init += '        setLayout(null);\\n';
  init += '        getContentPane().setPreferredSize(new java.awt.Dimension('+cw+', '+ch+'));\\n';
  init += '        pack();\\n\\n';
  var handlers='';
  comps.forEach(function(c) {
    var vn=idToVar[c.id], ty=c.type, p=c.props;
    fields += '    private javax.swing.'+ty+' '+vn+';\\n';
    init   += '        '+vn+' = new javax.swing.'+ty+'();\\n';
    if(p.text && TXT_T.indexOf(ty)>=0) init+='        '+vn+'.setText("'+escJava(p.text)+'");\\n';
    if(p.selected) init+='        '+vn+'.setSelected('+p.selected+');\\n';
    if(p.enabled==='false') init+='        '+vn+'.setEnabled(false);\\n';
    if(p.editable==='false') init+='        '+vn+'.setEditable(false);\\n';
    if(p.toolTipText) init+='        '+vn+'.setToolTipText("'+escJava(p.toolTipText)+'");\\n';
    if(p.background) init+='        '+vn+'.setBackground(java.awt.Color.decode("'+p.background+'"));\\n';
    if(p.foreground) init+='        '+vn+'.setForeground(java.awt.Color.decode("'+p.foreground+'"));\\n';
    if(p.lineWrap==='true'){init+='        '+vn+'.setLineWrap(true);\\n        '+vn+'.setWrapStyleWord(true);\\n';}
    if(p.items&&ty==='JComboBox') p.items.split('\\n').forEach(function(it){var t2=it.trim();if(t2)init+='        '+vn+'.addItem("'+escJava(t2)+'");\\n';});
    if(p.items&&ty==='JList'){
      var lmn=vn+'Model';
      init+='        javax.swing.DefaultListModel<String> '+lmn+' = new javax.swing.DefaultListModel<>();\\n';
      p.items.split('\\n').forEach(function(it){var t2=it.trim();if(t2)init+='        '+lmn+'.addElement("'+escJava(t2)+'");\\n';});
      init+='        '+vn+'.setModel('+lmn+');\\n';
    }
    if(p.min) init+='        '+vn+'.setMinimum('+p.min+');\\n';
    if(p.max) init+='        '+vn+'.setMaximum('+p.max+');\\n';
    if(p.value&&(ty==='JSlider'||ty==='JProgressBar')) init+='        '+vn+'.setValue('+p.value+');\\n';
    if(p.fontFamily||p.fontSize||p.fontBold||p.fontItalic){
      var fam=p.fontFamily||'SansSerif', fsz=parseInt(p.fontSize||'12');
      var sty=(p.fontBold==='true'?1:0)|(p.fontItalic==='true'?2:0);
      init+='        '+vn+'.setFont(new java.awt.Font("'+fam+'", '+sty+', '+fsz+'));\\n';
    }
    if(ACT_L.indexOf(ty)>=0){
      var ah=vn+'ActionPerformed';
      init+='        '+vn+'.addActionListener(evt -> '+ah+'(evt));\\n';
      handlers+='    private void '+ah+'(java.awt.event.ActionEvent evt) {\\n        // TODO\\n    }\\n\\n';
    } else if(CHG_L.indexOf(ty)>=0){
      var ch2=vn+'StateChanged';
      init+='        '+vn+'.addChangeListener(evt -> '+ch2+'(evt));\\n';
      handlers+='    private void '+ch2+'(javax.swing.event.ChangeEvent evt) {\\n        // TODO\\n    }\\n\\n';
    }
    init+='        '+vn+'.setBounds('+c.x+', '+c.y+', '+c.w+', '+c.h+');\\n';
    init+='        add('+vn+');\\n\\n';
  });
  init += '    }\\n';
  var HR1 = '// \\u2500\\u2500 Generated by Swing Toolkit Designer \\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\n';
  var HR2 = '// \\u2500\\u2500 End Generated \\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500\\u2500';
  var out = HR1;
  out += '// Ensure your class imports: import java.awt.*; import javax.swing.*;\\n';
  out += '// Fields\\n' + fields + '\\n';
  out += '// Called from your constructor: initComponents();\\n' + init;
  if(handlers) out += '\\n// Event handlers\\n' + handlers;
  out += HR2;
  return out;
}

// ── Full class generation ──────────────────────────────────────────
function buildFullClass() {
  var raw = filePath ? filePath.replace(/\\\\/g,'/').split('/').pop().replace(/\\.java$/,'') : 'MyFrame';
  var className = raw || 'MyFrame';
  var comps=STATE.components, cw=STATE.canvas.w, ch=STATE.canvas.h;
  var counters={}, idToVar={}, used={};
  comps.forEach(function(c){
    var cv=c.props.varName;
    if(cv&&cv.trim()&&/^[a-z][a-zA-Z0-9_]*$/.test(cv.trim())){
      var base=cv.trim(),suf=2; while(used[base])base=cv.trim()+suf++;
      idToVar[c.id]=base; used[base]=true;
    } else {
      var pfx=CG_PFX[c.type]||(c.type.charAt(1).toLowerCase()+c.type.slice(2));
      counters[pfx]=(counters[pfx]||0)+1; var nm=pfx+counters[pfx];
      idToVar[c.id]=nm; used[nm]=true;
    }
  });
  var fields='', body='', handlers='';
  comps.forEach(function(c){
    var vn=idToVar[c.id], ty=c.type, p=c.props;
    fields += '    private '+ty+' '+vn+';\\n';
    body   += '        '+vn+' = new '+ty+'();\\n';
    if(p.text&&TXT_T.indexOf(ty)>=0) body+='        '+vn+'.setText("'+escJava(p.text)+'");\\n';
    if(p.selected) body+='        '+vn+'.setSelected('+p.selected+');\\n';
    if(p.enabled==='false') body+='        '+vn+'.setEnabled(false);\\n';
    if(p.editable==='false') body+='        '+vn+'.setEditable(false);\\n';
    if(p.toolTipText) body+='        '+vn+'.setToolTipText("'+escJava(p.toolTipText)+'");\\n';
    if(p.background) body+='        '+vn+'.setBackground(Color.decode("'+p.background+'"));\\n';
    if(p.foreground) body+='        '+vn+'.setForeground(Color.decode("'+p.foreground+'"));\\n';
    if(p.lineWrap==='true'){body+='        '+vn+'.setLineWrap(true);\\n        '+vn+'.setWrapStyleWord(true);\\n';}
    if(p.items&&ty==='JComboBox') p.items.split('\\n').forEach(function(it){var t2=it.trim();if(t2)body+='        '+vn+'.addItem("'+escJava(t2)+'");\\n';});
    if(p.items&&ty==='JList'){
      var lmn=vn+'Model';
      body+='        DefaultListModel<String> '+lmn+' = new DefaultListModel<>();\\n';
      p.items.split('\\n').forEach(function(it){var t2=it.trim();if(t2)body+='        '+lmn+'.addElement("'+escJava(t2)+'");\\n';});
      body+='        '+vn+'.setModel('+lmn+');\\n';
    }
    if(p.min) body+='        '+vn+'.setMinimum('+p.min+');\\n';
    if(p.max) body+='        '+vn+'.setMaximum('+p.max+');\\n';
    if(p.value&&(ty==='JSlider'||ty==='JProgressBar')) body+='        '+vn+'.setValue('+p.value+');\\n';
    if(p.fontFamily||p.fontSize||p.fontBold||p.fontItalic){
      var fam=p.fontFamily||'SansSerif',fsz=parseInt(p.fontSize||'12');
      var sty=(p.fontBold==='true'?1:0)|(p.fontItalic==='true'?2:0);
      body+='        '+vn+'.setFont(new Font("'+fam+'", '+sty+', '+fsz+'));\\n';
    }
    if(ACT_L.indexOf(ty)>=0){
      var ah=vn+'ActionPerformed';
      body+='        '+vn+'.addActionListener(evt -> '+ah+'(evt));\\n';
      handlers+='    private void '+ah+'(ActionEvent evt) {\\n        // TODO\\n    }\\n\\n';
    } else if(CHG_L.indexOf(ty)>=0){
      var ch2=vn+'StateChanged';
      body+='        '+vn+'.addChangeListener(evt -> '+ch2+'(evt));\\n';
      handlers+='    private void '+ch2+'(ChangeEvent evt) {\\n        // TODO\\n    }\\n\\n';
    }
    body+='        '+vn+'.setBounds('+c.x+', '+c.y+', '+c.w+', '+c.h+');\\n';
    body+='        add('+vn+');\\n\\n';
  });
  var out = '';
  out += 'import java.awt.*;\\n';
  out += 'import java.awt.event.*;\\n';
  out += 'import javax.swing.*;\\n\\n';
  out += 'public class '+className+' extends JFrame {\\n\\n';
  if(fields) out += fields+'\\n';
  out += '    public '+className+'() {\\n';
  out += '        super("'+className+'");\\n';
  out += '        setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);\\n';
  out += '        initComponents();\\n';
  out += '        setLocationRelativeTo(null);\\n';
  out += '        setVisible(true);\\n';
  out += '    }\\n\\n';
  out += '    private void initComponents() {\\n';
  out += '        setLayout(null);\\n';
  out += '        getContentPane().setPreferredSize(new Dimension('+cw+', '+ch+'));\\n';
  out += '        pack();\\n\\n';
  out += body;
  out += '    }\\n';
  if(handlers) out += '\\n'+handlers;
  out += '    public static void main(String[] args) {\\n';
  out += '        SwingUtilities.invokeLater(() -> new '+className+'());\\n';
  out += '    }\\n';
  out += '}\\n';
  return out;
}

// ── Persistence + Auto Code Gen ────────────────────────────────────
var _codeGenTimer = null;
function scheduleCodeGen() {
  if (!filePath || !vscodeApi) return;
  if (_codeGenTimer) clearTimeout(_codeGenTimer);
  var lbl = document.getElementById('tb-autosave');
  if (lbl) lbl.textContent = '...';
  _codeGenTimer = setTimeout(function() {
    var code = buildCode();
    vscodeApi.postMessage({ type:'generateCode', code:code });
    if (lbl) lbl.textContent = '✓ Saved';
    setTimeout(function(){ if(lbl) lbl.textContent=''; }, 2000);
  }, 600);
}

function saveState() {
  if (!filePath || !vscodeApi) return;
  vscodeApi.postMessage({ type:'saveState', filePath:filePath, stateJson:JSON.stringify(STATE) });
  scheduleCodeGen();
}

// ── Placement ──────────────────────────────────────────────────────
function activatePlacement(type) {
  placementType = type;
  document.querySelectorAll('.pal-card').forEach(function(c){c.classList.toggle('placing',c.dataset.type===type);});
  document.getElementById('place-badge').style.display = 'flex';
  document.getElementById('place-type-text').textContent = type;
  document.getElementById('canvas-area').style.cursor = 'crosshair';
  var ghost = document.getElementById('placement-ghost');
  ghost.textContent = '+ ' + type; ghost.style.display = 'flex';
  if (ghostMoveL) document.removeEventListener('mousemove', ghostMoveL);
  ghostMoveL = function(e){ ghost.style.left=e.clientX+'px'; ghost.style.top=e.clientY+'px'; };
  document.addEventListener('mousemove', ghostMoveL);
}
function cancelPlacement() {
  placementType = null;
  document.querySelectorAll('.pal-card').forEach(function(c){c.classList.remove('placing');});
  document.getElementById('place-badge').style.display = 'none';
  document.getElementById('canvas-area').style.cursor = '';
  document.getElementById('placement-ghost').style.display = 'none';
  if (ghostMoveL) { document.removeEventListener('mousemove', ghostMoveL); ghostMoveL=null; }
}

// ── Keyboard ───────────────────────────────────────────────────────
document.addEventListener('keydown', function(e) {
  var inInp = e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA';
  var ctrl = e.ctrlKey||e.metaKey;
  if (e.key==='Escape'&&placementType){ cancelPlacement(); return; }
  if (ctrl&&!e.shiftKey&&e.key==='z'){ e.preventDefault(); undo(); return; }
  if (ctrl&&(e.key==='y'||(e.key==='z'&&e.shiftKey))){ e.preventDefault(); redo(); return; }
  if ((e.key==='Delete'||e.key==='Backspace')&&!inInp){ deleteSelected(); return; }
  if (ctrl&&!inInp&&selId) {
    if (e.key==='c'){
      var c=STATE.components.find(function(c){return c.id===selId;}); if(c) clipboard=deepClone(c); return;
    }
    if (e.key==='v'&&clipboard){
      e.preventDefault(); pushHistory();
      var nc=deepClone(clipboard); nc.id='c'+Date.now();
      nc.x=snap(clipboard.x+20); nc.y=snap(clipboard.y+20); delete nc.props.varName;
      STATE.components.push(nc); renderCanvas(); renderNav(); selectComp(nc.id); saveState(); return;
    }
    if (e.key==='d'){ e.preventDefault(); duplicateSelected(); return; }
  }
  if (!inInp&&selId&&e.key.startsWith('Arrow')){
    e.preventDefault();
    var c2=STATE.components.find(function(c){return c.id===selId;}); if(!c2) return;
    pushHistory(); var d2=e.shiftKey?8:1;
    if(e.key==='ArrowLeft') c2.x-=d2; if(e.key==='ArrowRight') c2.x+=d2;
    if(e.key==='ArrowUp')   c2.y-=d2; if(e.key==='ArrowDown')  c2.y+=d2;
    renderCanvas(); selectComp(selId); saveState();
  }
});

// ── Init UI ────────────────────────────────────────────────────────
function initUI() {
  document.getElementById('btn-source').addEventListener('click', function(){
    vscodeApi.postMessage({ type:'openInDefaultEditor' });
  });
  document.getElementById('canvas-size-sel').addEventListener('change', function(e){
    var p=e.target.value.split('x');
    pushHistory(); STATE.canvas.w=parseInt(p[0]); STATE.canvas.h=parseInt(p[1]);
    updateCanvasSize(); saveState();
  });
  document.getElementById('zoom-sel').addEventListener('change', function(e){
    dZoom=parseFloat(e.target.value); updateCanvasSize(); renderCanvas(); updateStatusBar();
  });
  document.getElementById('btn-snap').addEventListener('click', function(){
    snapEnabled=!snapEnabled;
    document.getElementById('btn-snap').classList.toggle('on',snapEnabled);
  });
  document.getElementById('btn-clear').addEventListener('click', function(){
    if(!STATE.components.length) return;
    pushHistory(); STATE.components=[]; selId=null; renderAll();
    document.getElementById('props-content').innerHTML='<div class="props-none">Select a component</div>';
    document.getElementById('align-tools').classList.remove('vis'); saveState();
  });
  document.getElementById('btn-gen-class').addEventListener('click', function(){
    var code=buildFullClass(); saveState();
    vscodeApi.postMessage({ type:'generateFullClass', code:code });
  });
  ['left','hcenter','right','top','vcenter','bottom'].forEach(function(dir){
    var btn=document.getElementById('align-'+dir);
    if(btn) btn.addEventListener('click',function(){alignComp(dir);});
  });

  // Canvas click-to-place and deselect
  var layer = document.getElementById('overlay-layer');
  layer.addEventListener('mousedown', function(e){ if(e.target===layer) deselectAll(); });
  layer.addEventListener('click', function(e){
    if (!placementType) return;
    var rect=canvasRect();
    var x=Math.round((e.clientX-rect.left)/dZoom), y=Math.round((e.clientY-rect.top)/dZoom);
    var ty=placementType; cancelPlacement(); addComponent(ty,x,y);
  });
  // Drag-drop from palette — accept on both overlay-layer and canvas-area padding
  function canvasRect() { return document.getElementById('canvas-inner').getBoundingClientRect(); }
  function handleDrop(e) {
    e.preventDefault();
    var ty=e.dataTransfer.getData('swing/type'); if(!ty) return;
    var rect=canvasRect();
    var x=Math.max(0,Math.min(STATE.canvas.w-20,Math.round((e.clientX-rect.left)/dZoom)));
    var y=Math.max(0,Math.min(STATE.canvas.h-10,Math.round((e.clientY-rect.top)/dZoom)));
    addComponent(ty,x,y);
  }
  function allowDrop(e){ e.preventDefault(); e.dataTransfer.dropEffect='copy'; }
  layer.addEventListener('dragover', allowDrop);
  layer.addEventListener('drop', handleDrop);
  var canvasArea=document.getElementById('canvas-area');
  canvasArea.addEventListener('dragover', allowDrop);
  canvasArea.addEventListener('drop', handleDrop);

  // Palette cards
  document.querySelectorAll('.pal-card').forEach(function(card){
    card.addEventListener('click', function(){
      var ty=card.dataset.type;
      if(placementType===ty){ cancelPlacement(); return; }
      activatePlacement(ty);
    });
    card.setAttribute('draggable','true');
    card.addEventListener('dragstart', function(e){
      e.dataTransfer.setData('swing/type', card.dataset.type);
      e.dataTransfer.effectAllowed='copy';
    });
  });

  // Palette search
  document.getElementById('pal-search').addEventListener('input', function(e){
    var q=e.target.value.trim().toLowerCase();
    document.querySelectorAll('.pal-card').forEach(function(c){
      c.style.display=(!q||c.dataset.label.toLowerCase().indexOf(q)>=0)?'':'none';
    });
    document.querySelectorAll('.pal-cat').forEach(function(cat){
      var vis=Array.from(cat.querySelectorAll('.pal-card')).some(function(c){return c.style.display!=='none';});
      cat.style.display=vis?'':'none';
    });
  });

  // Context menu
  var ctxMenu=document.getElementById('ctx-menu');
  document.addEventListener('click', function(){ ctxMenu.style.display='none'; });
  document.addEventListener('contextmenu', function(e){
    if(!e.target.closest('.comp-ov')) ctxMenu.style.display='none';
  });
  document.getElementById('ctx-dup').addEventListener('click',  function(e){ e.stopPropagation(); ctxMenu.style.display='none'; duplicateSelected(); });
  document.getElementById('ctx-front').addEventListener('click', function(e){ e.stopPropagation(); ctxMenu.style.display='none'; bringToFront(); });
  document.getElementById('ctx-back').addEventListener('click',  function(e){ e.stopPropagation(); ctxMenu.style.display='none'; sendToBack(); });
  document.getElementById('ctx-del').addEventListener('click',   function(e){ e.stopPropagation(); ctxMenu.style.display='none'; deleteSelected(); });
}

// ── Messages from extension ────────────────────────────────────────
window.addEventListener('message', function(e) {
  var msg=e.data;
  if (msg.type==='designReady'){
    filePath=msg.filePath||null;
    if(msg.savedState){try{STATE=JSON.parse(msg.savedState);}catch(_){}}
    renderAll();
    document.getElementById('props-content').innerHTML='<div class="props-none">Select a component</div>';
    document.getElementById('align-tools').classList.remove('vis');
    var csel=document.getElementById('canvas-size-sel');
    var key=STATE.canvas.w+'x'+STATE.canvas.h;
    for(var i=0;i<csel.options.length;i++){if(csel.options[i].value===key){csel.selectedIndex=i;break;}}
  }
  if (msg.type==='startPlacement'&&msg.componentType){
    activatePlacement(msg.componentType);
  }
});

// ── Boot ───────────────────────────────────────────────────────────
vscodeApi = acquireVsCodeApi();
initUI();
updateCanvasSize();
vscodeApi.postMessage({ type:'ready' });
</script>
</body>
</html>`;
  }
}

module.exports = { FrameEditorProvider };
