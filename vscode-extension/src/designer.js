'use strict';

const vscode = require('vscode');

const PROPS_META = {
  JButton:        ['text','enabled','toolTipText','background','foreground','font_size','font_bold'],
  JLabel:         ['text','enabled','toolTipText','background','foreground','font_size','font_bold'],
  JTextField:     ['text','editable','toolTipText','background','foreground'],
  JTextArea:      ['text','editable','lineWrap','toolTipText','background','foreground'],
  JPasswordField: ['enabled','toolTipText'],
  JCheckBox:      ['text','selected','enabled','background','foreground'],
  JRadioButton:   ['text','selected','enabled','background','foreground'],
  JComboBox:      ['items','enabled','toolTipText'],
  JSlider:        ['min','max','value','enabled'],
  JSpinner:       ['enabled'],
  JProgressBar:   ['value','enabled'],
  JPanel:         ['background','toolTipText'],
  JList:          ['items','enabled'],
  JTable:         ['enabled'],
};

function getHtml(port) {
  const propsMetaJson = JSON.stringify(PROPS_META);

  return /* html */`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy"
  content="default-src 'none';
           connect-src http://127.0.0.1:${port};
           img-src http://127.0.0.1:${port} data:;
           script-src 'unsafe-inline';
           style-src 'unsafe-inline'">
<style>
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --bg:      var(--vscode-editor-background, #1e1e1e);
    --sidebar: var(--vscode-sideBar-background, #252526);
    --fg:      var(--vscode-foreground, #ccc);
    --dim:     var(--vscode-descriptionForeground, #888);
    --border:  var(--vscode-panel-border, rgba(255,255,255,0.1));
    --hover:   var(--vscode-list-hoverBackground, #2a2d2e);
    --accent:  var(--vscode-button-background, #0e639c);
    --input:   var(--vscode-input-background, #3c3c3c);
    --input-bd:var(--vscode-input-border, #555);
    --focus:   var(--vscode-focusBorder, #007fd4);
    --sel:     rgba(0,127,212,0.3);
  }
  html, body { height: 100%; background: var(--bg); color: var(--fg);
    font-family: var(--vscode-font-family, system-ui); font-size: 12px; overflow: hidden; }

  /* ── Layout ── */
  .shell    { display:flex; flex-direction:column; height:100vh; }
  .toolbar  { display:flex; align-items:center; gap:8px; padding:6px 10px;
              background:var(--sidebar); border-bottom:1px solid var(--border); flex-shrink:0; }
  .body     { display:flex; flex:1; overflow:hidden; }
  .canvas-area { flex:1; overflow:auto; background:#111; display:flex; position:relative;
                 align-items:flex-start; justify-content:flex-start; padding:20px; }
  .props    { width:200px; flex-shrink:0; background:var(--sidebar);
              border-left:1px solid var(--border); overflow-y:auto; }

  /* ── Toolbar ── */
  .tb-label  { font-size:11px; color:var(--dim); }
  .tb-select { background:var(--input); border:1px solid var(--input-bd); color:var(--fg);
               font-family:inherit; font-size:11px; padding:3px 6px; border-radius:3px; outline:none; }
  .tb-btn    { background:var(--accent); border:none; color:#fff; font-family:inherit;
               font-size:11px; padding:4px 12px; border-radius:3px; cursor:pointer;
               transition:opacity .15s; }
  .tb-btn:hover { opacity:.85; }
  .tb-btn.danger { background:#c53030; }
  .sep       { flex:1; }

  /* ── Placement badge ── */
  #placeBadge {
    display: none;
    position: absolute;
    top: 8px; left: 50%; transform: translateX(-50%);
    background: #007fd4; color: #fff;
    font-size: 11px; padding: 5px 14px;
    border-radius: 20px; z-index: 30;
    white-space: nowrap; pointer-events: none;
    box-shadow: 0 2px 8px rgba(0,0,0,0.4);
  }

  /* ── Canvas wrap ── */
  .canvas-wrap  { position:relative; flex-shrink:0; box-shadow:0 4px 24px rgba(0,0,0,.6); }
  .canvas-img   { display:block; }
  .canvas-grid  { position:absolute; inset:0; pointer-events:none;
                  background-image:
                    linear-gradient(rgba(255,255,255,.04) 1px, transparent 1px),
                    linear-gradient(90deg, rgba(255,255,255,.04) 1px, transparent 1px);
                  background-size:10px 10px; }
  .canvas-drop  { position:absolute; inset:0; }

  /* ── Component overlays ── */
  .comp-ov { position:absolute; cursor:move; border:1px solid transparent;
             transition:border-color .1s; }
  .comp-ov:hover { border-color:rgba(0,127,212,.5); }
  .comp-ov.selected { border:2px solid #007fd4 !important;
                      box-shadow:0 0 0 1px rgba(0,127,212,.3); }
  /* resize handles */
  .handle { position:absolute; width:7px; height:7px;
            background:#007fd4; border:1px solid #fff; border-radius:1px; z-index:10; }
  .handle[data-d="nw"] { top:-4px; left:-4px; cursor:nw-resize; }
  .handle[data-d="n"]  { top:-4px; left:50%; transform:translateX(-50%); cursor:n-resize; }
  .handle[data-d="ne"] { top:-4px; right:-4px; cursor:ne-resize; }
  .handle[data-d="e"]  { top:50%; right:-4px; transform:translateY(-50%); cursor:e-resize; }
  .handle[data-d="se"] { bottom:-4px; right:-4px; cursor:se-resize; }
  .handle[data-d="s"]  { bottom:-4px; left:50%; transform:translateX(-50%); cursor:s-resize; }
  .handle[data-d="sw"] { bottom:-4px; left:-4px; cursor:sw-resize; }
  .handle[data-d="w"]  { top:50%; left:-4px; transform:translateY(-50%); cursor:w-resize; }

  /* ── Drag ghost ── */
  .drag-ghost { position:fixed; pointer-events:none; background:var(--accent); color:#fff;
                font-size:11px; padding:4px 10px; border-radius:20px; opacity:0;
                white-space:nowrap; z-index:9999; transition:opacity .1s; }

  /* ── Properties panel ── */
  .props-header { padding:8px 10px 6px; font-size:10px; font-weight:700;
                  letter-spacing:.07em; text-transform:uppercase; color:var(--dim);
                  border-bottom:1px solid var(--border); }
  .props-none   { padding:16px 10px; font-size:11px; color:var(--dim); text-align:center; }
  .prop-row     { padding:5px 10px 4px; border-bottom:1px solid rgba(255,255,255,.04); }
  .prop-label   { font-size:10.5px; color:var(--dim); margin-bottom:3px; }
  .prop-input   { width:100%; background:var(--input); border:1px solid var(--input-bd);
                  color:var(--fg); font-family:inherit; font-size:11px; padding:3px 6px;
                  border-radius:3px; outline:none; }
  .prop-input:focus { border-color:var(--focus); }
  .prop-input[type=color] { height:24px; padding:1px 2px; cursor:pointer; }
  .prop-input[type=checkbox] { width:auto; cursor:pointer; }
  .prop-ta { height:60px; resize:vertical; }
  .props-section { padding:6px 10px 4px; font-size:10px; font-weight:600;
                   text-transform:uppercase; letter-spacing:.06em; color:var(--dim);
                   border-bottom:1px solid var(--border); margin-top:4px; }
  .geom-row  { display:grid; grid-template-columns:1fr 1fr; gap:4px; padding:5px 10px; }
  .geom-field { display:flex; flex-direction:column; gap:2px; }
  .geom-field label { font-size:10px; color:var(--dim); }
  .geom-field input  { background:var(--input); border:1px solid var(--input-bd);
                        color:var(--fg); font-family:inherit; font-size:11px;
                        padding:3px 5px; border-radius:3px; outline:none; }

  /* ── Loading/Error ── */
  .overlay { position:fixed; inset:0; display:flex; align-items:center;
             justify-content:center; flex-direction:column; gap:12px;
             background:var(--bg); z-index:100; }
  .spinner { width:28px; height:28px; border:3px solid rgba(255,255,255,.1);
             border-top-color:var(--accent); border-radius:50%;
             animation:spin .7s linear infinite; }
  @keyframes spin { to { transform:rotate(360deg); } }
  .err { color:#f87171; font-size:12px; text-align:center; max-width:360px; white-space:pre-wrap; }
</style>
</head>
<body>

<div class="overlay" id="overlay">
  <div class="spinner"></div>
  <div id="overlayMsg" style="color:var(--dim);font-size:12px">Starting Swing Designer…</div>
</div>

<div class="shell" id="shell" style="display:none">
  <!-- Toolbar -->
  <div class="toolbar">
    <span class="tb-label">Canvas</span>
    <select class="tb-select" id="canvasSize">
      <option value="800x600">800 × 600</option>
      <option value="1280x720">1280 × 720</option>
      <option value="1920x1080">1920 × 1080</option>
      <option value="400x300">400 × 300</option>
    </select>
    <span class="tb-label" style="margin-left:8px">Zoom</span>
    <select class="tb-select" id="zoomSel">
      <option value="0.5">50%</option>
      <option value="0.75">75%</option>
      <option value="1" selected>100%</option>
      <option value="1.25">125%</option>
      <option value="1.5">150%</option>
    </select>
    <span class="sep"></span>
    <button class="tb-btn danger" id="btnClear">Clear All</button>
    <button class="tb-btn" id="btnGenerate">⚡ Generate Code</button>
  </div>

  <!-- Body -->
  <div class="body">
    <!-- Canvas -->
    <div class="canvas-area" id="canvasArea">
      <div id="placeBadge">✦ Click to place · <span id="placeType"></span> · ESC to cancel</div>
      <div class="canvas-wrap" id="canvasWrap">
        <img class="canvas-img" id="canvasImg" alt="canvas">
        <div class="canvas-grid" id="canvasGrid"></div>
        <div class="canvas-drop" id="canvasDrop"></div>
      </div>
    </div>

    <!-- Properties -->
    <div class="props">
      <div class="props-header">Properties</div>
      <div id="propsContent"><div class="props-none">Select a component</div></div>
    </div>
  </div>
</div>

<!-- Drag ghost -->
<div class="drag-ghost" id="ghost"></div>

<script>
const vscode     = acquireVsCodeApi();
const API        = 'http://127.0.0.1:${port}';
const PROPS_META = ${propsMetaJson};

let state   = { components: [], canvas: { w: 800, h: 600 } };
let selId   = null;
let zoom    = 1.0;
let placementType = null;

// ── API helpers ───────────────────────────────────────────────────────────────
async function getState()  { const r = await fetch(API + '/state');   return r.json(); }
async function getRender() { return API + '/render?t=' + Date.now(); }

async function cmd(action, params = {}) {
  const body = new URLSearchParams({ action, ...params }).toString();
  const r = await fetch(API + '/command', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  return r.json();
}

async function refresh() {
  state = await getState();
  renderOverlays();
  document.getElementById('canvasImg').src = await getRender();
  updateCanvasSize();
}

// ── Canvas size / zoom ────────────────────────────────────────────────────────
function updateCanvasSize() {
  const w = state.canvas.w * zoom;
  const h = state.canvas.h * zoom;
  const wrap = document.getElementById('canvasWrap');
  wrap.style.width  = w + 'px';
  wrap.style.height = h + 'px';
  document.getElementById('canvasImg').style.width  = w + 'px';
  document.getElementById('canvasImg').style.height = h + 'px';
  document.getElementById('canvasGrid').style.backgroundSize = (10*zoom) + 'px ' + (10*zoom) + 'px';
}

document.getElementById('zoomSel').addEventListener('change', e => {
  zoom = parseFloat(e.target.value);
  updateCanvasSize();
  renderOverlays();
});

document.getElementById('canvasSize').addEventListener('change', async e => {
  const [w, h] = e.target.value.split('x').map(Number);
  await cmd('canvas', { w, h });
  await refresh();
});

// ── Overlays ──────────────────────────────────────────────────────────────────
function renderOverlays() {
  const drop = document.getElementById('canvasDrop');
  drop.innerHTML = '';
  for (const comp of state.components) {
    const div = createOverlay(comp);
    drop.appendChild(div);
  }
}

function createOverlay(comp) {
  const div = document.createElement('div');
  div.className = 'comp-ov' + (comp.id === selId ? ' selected' : '');
  div.style.left   = (comp.x * zoom) + 'px';
  div.style.top    = (comp.y * zoom) + 'px';
  div.style.width  = (comp.w * zoom) + 'px';
  div.style.height = (comp.h * zoom) + 'px';
  div.dataset.id   = comp.id;

  // Click to select
  div.addEventListener('mousedown', e => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const isHandle = e.target.hasAttribute('data-d');
    if (!isHandle) startMove(e, comp);
    selectComp(comp.id);
  });

  // Delete key
  div.addEventListener('keydown', e => {
    if (e.key === 'Delete' || e.key === 'Backspace') deleteSelected();
  });
  div.tabIndex = 0;

  // Resize handles (only on selected)
  if (comp.id === selId) {
    ['nw','n','ne','e','se','s','sw','w'].forEach(d => {
      const h = document.createElement('div');
      h.className = 'handle';
      h.dataset.d = d;
      h.addEventListener('mousedown', e => {
        e.stopPropagation();
        startResize(e, comp, d);
      });
      div.appendChild(h);
    });
  }

  return div;
}

// ── Selection ─────────────────────────────────────────────────────────────────
function selectComp(id) {
  selId = id;
  renderOverlays();
  showProps(state.components.find(c => c.id === id));
}

function deselectAll() {
  selId = null;
  renderOverlays();
  document.getElementById('propsContent').innerHTML = '<div class="props-none">Select a component</div>';
}

document.getElementById('canvasDrop').addEventListener('mousedown', e => {
  if (e.target === document.getElementById('canvasDrop') ||
      e.target === document.getElementById('canvasWrap')) {
    deselectAll();
  }
});

// ── Drag to move ──────────────────────────────────────────────────────────────
let moveState = null;

function startMove(e, comp) {
  moveState = {
    id: comp.id,
    startMX: e.clientX, startMY: e.clientY,
    origX: comp.x, origY: comp.y,
    overlay: document.querySelector(\`[data-id="\${comp.id}"]\`),
  };
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup',   onMoveEnd);
}

function onMove(e) {
  if (!moveState) return;
  const dx = (e.clientX - moveState.startMX) / zoom;
  const dy = (e.clientY - moveState.startMY) / zoom;
  const nx = Math.round((moveState.origX + dx) / 1) * 1; // no snap for now
  const ny = Math.round((moveState.origY + dy) / 1) * 1;
  // Optimistic update of overlay
  if (moveState.overlay) {
    moveState.overlay.style.left = (nx * zoom) + 'px';
    moveState.overlay.style.top  = (ny * zoom) + 'px';
  }
  moveState.pendingX = nx;
  moveState.pendingY = ny;
}

async function onMoveEnd() {
  window.removeEventListener('mousemove', onMove);
  window.removeEventListener('mouseup',   onMoveEnd);
  if (!moveState) return;
  const { id, pendingX, pendingY } = moveState;
  moveState = null;
  if (pendingX !== undefined) {
    await cmd('move', { id, x: pendingX, y: pendingY });
    await refresh();
    selectComp(id);
  }
}

// ── Resize ────────────────────────────────────────────────────────────────────
let resizeState = null;

function startResize(e, comp, direction) {
  resizeState = {
    id: comp.id, dir: direction,
    startMX: e.clientX, startMY: e.clientY,
    origX: comp.x, origY: comp.y,
    origW: comp.w, origH: comp.h,
  };
  window.addEventListener('mousemove', onResize);
  window.addEventListener('mouseup',   onResizeEnd);
}

function onResize(e) {
  if (!resizeState) return;
  const dx = (e.clientX - resizeState.startMX) / zoom;
  const dy = (e.clientY - resizeState.startMY) / zoom;
  const d  = resizeState.dir;

  let { origX: x, origY: y, origW: w, origH: h } = resizeState;

  if (d.includes('e')) w = Math.max(20, w + dx);
  if (d.includes('s')) h = Math.max(10, h + dy);
  if (d.includes('w')) { x = x + dx; w = Math.max(20, w - dx); }
  if (d.includes('n')) { y = y + dy; h = Math.max(10, h - dy); }

  resizeState.pendingX = Math.round(x);
  resizeState.pendingY = Math.round(y);
  resizeState.pendingW = Math.round(w);
  resizeState.pendingH = Math.round(h);

  // Optimistic update
  const ov = document.querySelector(\`[data-id="\${resizeState.id}"]\`);
  if (ov) {
    ov.style.left   = (resizeState.pendingX * zoom) + 'px';
    ov.style.top    = (resizeState.pendingY * zoom) + 'px';
    ov.style.width  = (resizeState.pendingW * zoom) + 'px';
    ov.style.height = (resizeState.pendingH * zoom) + 'px';
  }
}

async function onResizeEnd() {
  window.removeEventListener('mousemove', onResize);
  window.removeEventListener('mouseup',   onResizeEnd);
  if (!resizeState) return;
  const { id, pendingX, pendingY, pendingW, pendingH } = resizeState;
  resizeState = null;
  if (pendingW !== undefined) {
    await cmd('move',   { id, x: pendingX, y: pendingY });
    await cmd('resize', { id, w: pendingW, h: pendingH });
    await refresh();
    selectComp(id);
  }
}

// ── Delete ────────────────────────────────────────────────────────────────────
async function deleteSelected() {
  if (!selId) return;
  const id = selId;
  selId = null;
  await cmd('delete', { id });
  await refresh();
}

document.addEventListener('keydown', e => {
  if ((e.key === 'Delete' || e.key === 'Backspace') &&
      e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
    deleteSelected();
  }
});

// ── Placement mode (triggered by sidebar panel via extension) ─────────────────
window.addEventListener('message', e => {
  const msg = e.data;
  if (msg.type === 'startPlacement') {
    placementType = msg.componentType;
    document.getElementById('placeType').textContent = msg.componentType;
    document.getElementById('placeBadge').style.display = 'block';
    document.getElementById('canvasDrop').style.cursor = 'crosshair';
  }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && placementType) cancelPlacement();
});

function cancelPlacement() {
  placementType = null;
  document.getElementById('placeBadge').style.display = 'none';
  document.getElementById('canvasDrop').style.cursor = '';
}

// Canvas accepts drops
const canvasDrop = document.getElementById('canvasDrop');

canvasDrop.addEventListener('dragover', e => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });

canvasDrop.addEventListener('drop', async e => {
  e.preventDefault();
  const type = e.dataTransfer.getData('swing/type');
  if (!type) return;
  document.getElementById('ghost').style.opacity = '0';
  const rect = canvasDrop.getBoundingClientRect();
  const x = Math.round((e.clientX - rect.left) / zoom);
  const y = Math.round((e.clientY - rect.top)  / zoom);
  await placeComponent(type, x, y);
});

canvasDrop.addEventListener('click', async e => {
  if (!placementType) return;
  const rect = canvasDrop.getBoundingClientRect();
  const x = Math.round((e.clientX - rect.left) / zoom);
  const y = Math.round((e.clientY - rect.top)  / zoom);
  const type = placementType;
  cancelPlacement();
  await placeComponent(type, x, y);
});

async function placeComponent(type, x, y) {
  const newState = await cmd('add', { type, x, y });
  state = newState;
  renderOverlays();
  document.getElementById('canvasImg').src = await getRender();
  if (state.components.length > 0) {
    selectComp(state.components[state.components.length - 1].id);
  }
}

// ── Properties panel ──────────────────────────────────────────────────────────
function showProps(comp) {
  if (!comp) { deselectAll(); return; }
  const meta  = PROPS_META[comp.type] || [];
  const panel = document.getElementById('propsContent');
  let html = '';

  // Type label
  html += \`<div style="padding:8px 10px 4px;font-size:11px;font-weight:600;color:var(--fg)">\${comp.type}</div>\`;

  // Geometry
  html += \`<div class="props-section">Geometry</div>
  <div class="geom-row">
    <div class="geom-field"><label>X</label><input type="number" data-geom="x" value="\${comp.x}"></div>
    <div class="geom-field"><label>Y</label><input type="number" data-geom="y" value="\${comp.y}"></div>
    <div class="geom-field"><label>W</label><input type="number" data-geom="w" value="\${comp.w}"></div>
    <div class="geom-field"><label>H</label><input type="number" data-geom="h" value="\${comp.h}"></div>
  </div>\`;

  // Properties
  if (meta.length > 0) {
    html += '<div class="props-section">Properties</div>';
    meta.forEach(key => {
      const val = comp.props[key] ?? '';
      html += '<div class="prop-row">';
      html += \`<div class="prop-label">\${key}</div>\`;

      if (key === 'selected' || key === 'enabled' || key === 'editable' || key === 'lineWrap' || key === 'font_bold') {
        const checked = val === 'true' || val === '' && (key === 'enabled');
        html += \`<input type="checkbox" class="prop-input" data-key="\${key}" \${checked ? 'checked' : ''}>\`;
      } else if (key === 'background' || key === 'foreground') {
        const color = val || (key === 'background' ? '#2d2d30' : '#cccccc');
        html += \`<input type="color" class="prop-input" data-key="\${key}" value="\${color}">\`;
      } else if (key === 'items') {
        html += \`<textarea class="prop-input prop-ta" data-key="\${key}">\${escHtml(val)}</textarea>\`;
      } else if (key === 'min' || key === 'max' || key === 'value' || key === 'font_size') {
        html += \`<input type="number" class="prop-input" data-key="\${key}" value="\${val || (key==='font_size'?'14':'0')}">\`;
      } else {
        html += \`<input type="text" class="prop-input" data-key="\${key}" value="\${escAttr(val)}">\`;
      }
      html += '</div>';
    });
  }

  // Delete button
  html += \`<div style="padding:10px">
    <button onclick="deleteSelected()" style="width:100%;background:#c53030;border:none;color:#fff;padding:5px;border-radius:3px;cursor:pointer;font-family:inherit;font-size:11px">Delete Component</button>
  </div>\`;

  panel.innerHTML = html;

  // Geometry changes
  panel.querySelectorAll('[data-geom]').forEach(input => {
    input.addEventListener('change', async () => {
      const val = parseInt(input.value) || 0;
      const geom = input.dataset.geom;
      const comp2 = state.components.find(c => c.id === selId);
      if (!comp2) return;
      if (geom === 'x' || geom === 'y') {
        const nx = geom === 'x' ? val : comp2.x;
        const ny = geom === 'y' ? val : comp2.y;
        await cmd('move', { id: selId, x: nx, y: ny });
      } else {
        const nw = geom === 'w' ? val : comp2.w;
        const nh = geom === 'h' ? val : comp2.h;
        await cmd('resize', { id: selId, w: nw, h: nh });
      }
      await refresh();
      selectComp(selId);
    });
  });

  // Property changes
  panel.querySelectorAll('[data-key]').forEach(input => {
    const eventType = (input.type === 'checkbox') ? 'change' :
                      (input.tagName === 'TEXTAREA') ? 'input' : 'change';
    input.addEventListener(eventType, async () => {
      let value;
      if (input.type === 'checkbox') value = input.checked.toString();
      else value = input.value;
      await cmd('property', { id: selId, key: input.dataset.key, value });
      await refresh();
      selectComp(selId);
    });
  });
}

// ── Toolbar actions ───────────────────────────────────────────────────────────
document.getElementById('btnClear').addEventListener('click', async () => {
  const ids = state.components.map(c => c.id);
  for (const id of ids) await cmd('delete', { id });
  deselectAll();
  await refresh();
});

document.getElementById('btnGenerate').addEventListener('click', async () => {
  const r    = await fetch(API + '/generate');
  const data = await r.json();
  vscode.postMessage({ type: 'generateCode', code: data.code });
});

// ── Helpers ───────────────────────────────────────────────────────────────────
function escHtml(s)  { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function escAttr(s)  { return String(s).replace(/"/g,'&quot;').replace(/\\\\/g,'\\\\\\\\').replace(/\`/g,'\\\\u0060'); }

// ── Init ──────────────────────────────────────────────────────────────────────
(async () => {
  try {
    await refresh();
    document.getElementById('overlay').style.display = 'none';
    document.getElementById('shell').style.display   = 'flex';
  } catch (err) {
    document.getElementById('overlay').innerHTML = \`
      <div class="err">❌ Could not connect to Swing Designer Server\\n\\n\${err.message}</div>
    \`;
  }
})();
</script>
</body>
</html>`;
}

class DesignerPanelProvider {
  static open(context, port) {
    const panel = vscode.window.createWebviewPanel(
      'swingDesigner',
      'Swing Designer',
      vscode.ViewColumn.One,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [],
      }
    );
    panel.webview.html = getHtml(port);
    return panel;
  }
}

module.exports = { DesignerPanelProvider };
