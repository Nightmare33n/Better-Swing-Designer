'use strict';

const vscode = require('vscode');

// ── Snippet bodies ────────────────────────────────────────────────────────────
const SNIPPETS = {
  jpanel:       'JPanel ${1:panel} = new JPanel();\n$0',
  jborder:      'JPanel ${1:panel} = new JPanel(new BorderLayout());\n${1:panel}.add(${2:component}, BorderLayout.${3|CENTER,NORTH,SOUTH,EAST,WEST|});\n$0',
  jgrid:        'JPanel ${1:panel} = new JPanel(new GridLayout(${2:2}, ${3:2}, ${4:4}, ${5:4}));\n$0',
  jboxy:        'JPanel ${1:panel} = new JPanel();\n${1:panel}.setLayout(new BoxLayout(${1:panel}, BoxLayout.Y_AXIS));\n$0',
  jscroll:      'JScrollPane ${1:scroll} = new JScrollPane(${2:component});\n$0',
  jsplit:       'JSplitPane ${1:split} = new JSplitPane(\n\tJSplitPane.${2|HORIZONTAL_SPLIT,VERTICAL_SPLIT|},\n\t${3:left},\n\t${4:right}\n);\n${1:split}.setDividerLocation(${5:200});\n${1:split}.setOneTouchExpandable(true);\n$0',
  jtab:         'JTabbedPane ${1:tabs} = new JTabbedPane();\n${1:tabs}.addTab("${2:Tab 1}", ${3:panel1});\n${1:tabs}.addTab("${4:Tab 2}", ${5:panel2});\n$0',
  jtoolbar:     'JToolBar ${1:toolbar} = new JToolBar();\n${1:toolbar}.setFloatable(false);\nJButton ${2:btn} = new JButton("${3:Action}");\n${2:btn}.addActionListener(e -> { $0 });\n${1:toolbar}.add(${2:btn});',

  jbutton:      'JButton ${1:button} = new JButton("${2:Click Me}");\n${1:button}.addActionListener(e -> {\n\t$0\n});',
  jcheck:       'JCheckBox ${1:checkBox} = new JCheckBox("${2:Enable}");\n${1:checkBox}.addItemListener(e -> {\n\tboolean checked = ${1:checkBox}.isSelected();\n\t$0\n});',
  jradio:       'ButtonGroup ${1:group} = new ButtonGroup();\nJRadioButton ${2:radio1} = new JRadioButton("${3:Option A}");\nJRadioButton ${4:radio2} = new JRadioButton("${5:Option B}");\n${1:group}.add(${2:radio1});\n${1:group}.add(${4:radio2});\n${2:radio1}.setSelected(true);\n$0',
  jslider:      'JSlider ${1:slider} = new JSlider(${2:0}, ${3:100}, ${4:50});\n${1:slider}.setMajorTickSpacing(${5:25});\n${1:slider}.setPaintTicks(true);\n${1:slider}.setPaintLabels(true);\n${1:slider}.addChangeListener(e -> {\n\tint value = ${1:slider}.getValue();\n\t$0\n});',
  jspinner:     'JSpinner ${1:spinner} = new JSpinner(new SpinnerNumberModel(${2:0}, ${3:0}, ${4:100}, ${5:1}));\n${1:spinner}.addChangeListener(e -> {\n\tint value = (int) ${1:spinner}.getValue();\n\t$0\n});',

  jlabel:       'JLabel ${1:label} = new JLabel("${2:Text}");\n${1:label}.setFont(new Font("SansSerif", Font.${3|PLAIN,BOLD,ITALIC|}, ${4:14}));\n$0',
  jtextfield:   'JTextField ${1:field} = new JTextField(${2:20});\n$0',
  jta:          'JTextArea ${1:textArea} = new JTextArea(${2:8}, ${3:30});\n${1:textArea}.setLineWrap(true);\n${1:textArea}.setWrapStyleWord(true);\nJScrollPane ${1:textArea}Scroll = new JScrollPane(${1:textArea});\n$0',
  jpw:          'JPasswordField ${1:password} = new JPasswordField(${2:20});\n$0',

  jcombo:       'String[] ${1:items} = { "${2:Option 1}", "${3:Option 2}" };\nJComboBox<String> ${4:combo} = new JComboBox<>(${1:items});\n${4:combo}.addActionListener(e -> {\n\tString selected = (String) ${4:combo}.getSelectedItem();\n\t$0\n});',
  jlist:        'DefaultListModel<String> ${1:model} = new DefaultListModel<>();\n${1:model}.addElement("${2:Item 1}");\nJList<String> ${3:list} = new JList<>(${1:model});\nJScrollPane ${3:list}Scroll = new JScrollPane(${3:list});\n$0',
  jtable:       'String[] ${1:cols} = { "${2:Col 1}", "${3:Col 2}" };\nObject[][] ${4:data} = { { "${5:A}", "${6:B}" } };\nJTable ${7:table} = new JTable(${4:data}, ${1:cols});\n${7:table}.setFillsViewportHeight(true);\nJScrollPane ${7:table}Scroll = new JScrollPane(${7:table});\n$0',
  jprogressbar: 'JProgressBar ${1:progress} = new JProgressBar(${2:0}, ${3:100});\n${1:progress}.setValue(${4:0});\n${1:progress}.setStringPainted(true);\n$0',

  jframe:       'JFrame ${1:frame} = new JFrame("${2:Title}");\n${1:frame}.setSize(${3:800}, ${4:600});\n${1:frame}.setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);\n${1:frame}.setLocationRelativeTo(null);\n${1:frame}.setVisible(true);\n$0',
  jdialog:      'JDialog ${1:dialog} = new JDialog(${2:parentFrame}, "${3:Dialog Title}", true);\n${1:dialog}.setSize(${4:400}, ${5:300});\n${1:dialog}.setLocationRelativeTo(${2:parentFrame});\n${1:dialog}.setDefaultCloseOperation(JDialog.DISPOSE_ON_CLOSE);\n$0\n${1:dialog}.setVisible(true);',
  jfc:          'JFileChooser ${1:fc} = new JFileChooser();\nint result = ${1:fc}.showOpenDialog(${2:this});\nif (result == JFileChooser.APPROVE_OPTION) {\n\tFile file = ${1:fc}.getSelectedFile();\n\t$0\n}',
  jcolor:       'Color ${1:color} = JColorChooser.showDialog(${2:this}, "${3:Pick a Color}", Color.WHITE);\nif (${1:color} != null) {\n\t$0\n}',
  jmsg:         'JOptionPane.showMessageDialog(${1:this}, "${2:Message}", "${3:Title}", JOptionPane.${4|INFORMATION_MESSAGE,WARNING_MESSAGE,ERROR_MESSAGE|});',
  jconfirm:     'int result = JOptionPane.showConfirmDialog(${1:this}, "${2:Are you sure?}", "${3:Confirm}", JOptionPane.YES_NO_OPTION);\nif (result == JOptionPane.YES_OPTION) {\n\t$0\n}',

  jmenubar:     'JMenuBar ${1:menuBar} = new JMenuBar();\nJMenu ${2:menu} = new JMenu("${3:File}");\nJMenuItem ${4:item} = new JMenuItem("${5:Open}");\n${4:item}.addActionListener(e -> { $0 });\n${2:menu}.add(${4:item});\n${1:menuBar}.add(${2:menu});\nsetJMenuBar(${1:menuBar});',

  swingworker:  'new SwingWorker<${1:Void}, ${2:Void}>() {\n\t@Override\n\tprotected ${1:Void} doInBackground() throws Exception {\n\t\t$0\n\t\treturn null;\n\t}\n\t@Override\n\tprotected void done() {\n\t\ttry { get(); } catch (Exception e) { e.printStackTrace(); }\n\t}\n}.execute();',
  jtimer:       'Timer ${1:timer} = new Timer(${2:1000}, e -> {\n\t$0\n});\n${1:timer}.start();',
  invokelater:  'SwingUtilities.invokeLater(() -> {\n\t$0\n});',
  paintcomp:    '@Override\nprotected void paintComponent(Graphics g) {\n\tsuper.paintComponent(g);\n\tGraphics2D g2 = (Graphics2D) g.create();\n\tg2.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);\n\t$0\n\tg2.dispose();\n}',
};

// ── Component catalogue ───────────────────────────────────────────────────────
const CATEGORIES = [
  {
    id: 'containers', label: 'Containers',
    items: [
      { key: 'jpanel',    label: 'JPanel' },
      { key: 'jborder',   label: 'BorderLayout' },
      { key: 'jgrid',     label: 'GridLayout' },
      { key: 'jboxy',     label: 'BoxLayout' },
      { key: 'jscroll',   label: 'JScrollPane' },
      { key: 'jsplit',    label: 'JSplitPane' },
      { key: 'jtab',      label: 'JTabbedPane' },
      { key: 'jtoolbar',  label: 'JToolBar' },
    ]
  },
  {
    id: 'inputs', label: 'Buttons & Toggles',
    items: [
      { key: 'jbutton',   label: 'JButton' },
      { key: 'jcheck',    label: 'JCheckBox' },
      { key: 'jradio',    label: 'JRadioButton' },
      { key: 'jslider',   label: 'JSlider' },
      { key: 'jspinner',  label: 'JSpinner' },
    ]
  },
  {
    id: 'text', label: 'Text',
    items: [
      { key: 'jlabel',      label: 'JLabel' },
      { key: 'jtextfield',  label: 'JTextField' },
      { key: 'jta',         label: 'JTextArea' },
      { key: 'jpw',         label: 'JPasswordField' },
    ]
  },
  {
    id: 'selection', label: 'Selection',
    items: [
      { key: 'jcombo',    label: 'JComboBox' },
      { key: 'jlist',     label: 'JList' },
      { key: 'jtable',    label: 'JTable' },
    ]
  },
  {
    id: 'display', label: 'Display',
    items: [
      { key: 'jprogressbar', label: 'JProgressBar' },
    ]
  },
  {
    id: 'windows', label: 'Windows & Dialogs',
    items: [
      { key: 'jframe',    label: 'JFrame' },
      { key: 'jdialog',   label: 'JDialog' },
      { key: 'jfc',       label: 'JFileChooser' },
      { key: 'jcolor',    label: 'JColorChooser' },
      { key: 'jmsg',      label: 'Message' },
      { key: 'jconfirm',  label: 'Confirm' },
    ]
  },
  {
    id: 'menus', label: 'Menus',
    items: [
      { key: 'jmenubar',  label: 'JMenuBar' },
    ]
  },
  {
    id: 'utils', label: 'Utilities',
    items: [
      { key: 'swingworker', label: 'SwingWorker' },
      { key: 'jtimer',      label: 'Timer' },
      { key: 'invokelater', label: 'invokeLater' },
      { key: 'paintcomp',   label: 'paintComponent' },
    ]
  },
];

// ── Designer type mapping (snippet key → Java class name) ─────────────────────
const DESIGNER_TYPE = {
  jbutton:    'JButton',
  jcheck:     'JCheckBox',
  jradio:     'JRadioButton',
  jslider:    'JSlider',
  jspinner:   'JSpinner',
  jlabel:     'JLabel',
  jtextfield: 'JTextField',
  jta:        'JTextArea',
  jpw:        'JPasswordField',
  jcombo:     'JComboBox',
  jlist:      'JList',
  jtable:     'JTable',
  jpanel:        'JPanel',
  jprogressbar:  'JProgressBar',
};

// ── SVG icons ─────────────────────────────────────────────────────────────────
const ICONS = {
  jpanel:      `<rect x="2" y="2" width="20" height="20" rx="3" stroke-width="1.8"/>`,
  jborder:     `<rect x="2" y="2" width="20" height="20" rx="3" stroke-width="1.8"/><line x1="12" y1="2" x2="12" y2="22" stroke-width="1.2"/><line x1="2" y1="12" x2="22" y2="12" stroke-width="1.2"/>`,
  jgrid:       `<rect x="2" y="2" width="20" height="20" rx="3" stroke-width="1.8"/><line x1="10" y1="2" x2="10" y2="22" stroke-width="1.2"/><line x1="2" y1="10" x2="22" y2="10" stroke-width="1.2"/><line x1="2" y1="16" x2="22" y2="16" stroke-width="1.2"/>`,
  jboxy:       `<rect x="3" y="2" width="18" height="6" rx="2" stroke-width="1.8"/><rect x="3" y="10" width="18" height="5" rx="2" stroke-width="1.8"/><rect x="3" y="17" width="18" height="5" rx="2" stroke-width="1.8"/>`,
  jscroll:     `<rect x="2" y="2" width="16" height="20" rx="2" stroke-width="1.8"/><rect x="18.5" y="4" width="3.5" height="6" rx="1.75" fill="currentColor" stroke="none"/><line x1="5" y1="8" x2="15" y2="8" stroke-width="1.3"/><line x1="5" y1="12" x2="15" y2="12" stroke-width="1.3"/><line x1="5" y1="16" x2="11" y2="16" stroke-width="1.3"/>`,
  jsplit:      `<rect x="2" y="2" width="20" height="20" rx="3" stroke-width="1.8"/><line x1="12" y1="4" x2="12" y2="20" stroke-dasharray="3 2" stroke-width="1.5"/>`,
  jtab:        `<path d="M2 9 L2 20 Q2 22 4 22 L20 22 Q22 22 22 20 L22 9 Z" stroke-width="1.8"/><path d="M2 9 L7 9 L7 5 Q7 3 9 3 L14 3 Q16 3 16 5 L16 9 L22 9" stroke-width="1.8" fill="none"/>`,
  jtoolbar:    `<rect x="2" y="7" width="20" height="10" rx="2" stroke-width="1.8"/><rect x="4.5" y="9.5" width="3.5" height="5" rx="1" fill="currentColor" stroke="none" opacity="0.5"/><rect x="10" y="9.5" width="3.5" height="5" rx="1" stroke-width="1.5"/><rect x="15.5" y="9.5" width="3.5" height="5" rx="1" stroke-width="1.5"/>`,

  jbutton:     `<rect x="2" y="7" width="20" height="10" rx="4" stroke-width="1.8"/><line x1="9" y1="12" x2="15" y2="12" stroke-width="2" stroke-linecap="round"/>`,
  jcheck:      `<rect x="2" y="3" width="10" height="10" rx="2" stroke-width="1.8"/><polyline points="4.5,8.5 7,11 11,6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><line x1="16" y1="8" x2="22" y2="8" stroke-width="1.8"/><rect x="2" y="17" width="10" height="5" rx="2" stroke-width="1.8" opacity="0.4"/><line x1="16" y1="19.5" x2="22" y2="19.5" stroke-width="1.8" opacity="0.4"/>`,
  jradio:      `<circle cx="8" cy="8" r="5.5" stroke-width="1.8"/><circle cx="8" cy="8" r="2" fill="currentColor" stroke="none"/><line x1="15" y1="8" x2="22" y2="8" stroke-width="1.8"/><circle cx="8" cy="18" r="5.5" stroke-width="1.8" opacity="0.4"/><line x1="15" y1="18" x2="22" y2="18" stroke-width="1.8" opacity="0.4"/>`,
  jslider:     `<line x1="2" y1="12" x2="22" y2="12" stroke-width="2"/><circle cx="15" cy="12" r="4" fill="var(--bg,#1e1e1e)" stroke="currentColor" stroke-width="2"/>`,
  jspinner:    `<rect x="2" y="7" width="15" height="10" rx="2" stroke-width="1.8"/><line x1="17" y1="7" x2="17" y2="12"/><polyline points="16,8.5 18,6.5 20,8.5" stroke-width="1.5" stroke-linejoin="round"/><polyline points="16,15.5 18,17.5 20,15.5" stroke-width="1.5" stroke-linejoin="round"/><line x1="17" y1="12" x2="17" y2="17"/>`,

  jlabel:      `<text x="3" y="17" font-size="15" font-weight="700" font-family="sans-serif" fill="currentColor" stroke="none">Aa</text>`,
  jtextfield:  `<rect x="2" y="7" width="20" height="10" rx="2" stroke-width="1.8"/><line x1="5.5" y1="10" x2="5.5" y2="14" stroke-width="1.5"/>`,
  jta:         `<rect x="2" y="2" width="20" height="20" rx="2" stroke-width="1.8"/><line x1="5" y1="8" x2="19" y2="8" stroke-width="1.3"/><line x1="5" y1="12" x2="19" y2="12" stroke-width="1.3"/><line x1="5" y1="16" x2="13" y2="16" stroke-width="1.3"/><line x1="17" y1="18" x2="20" y2="18" stroke-width="1.3"/><line x1="18.5" y1="16.5" x2="18.5" y2="19.5" stroke-width="1.3"/>`,
  jpw:         `<rect x="2" y="7" width="20" height="10" rx="2" stroke-width="1.8"/><circle cx="8" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="16" cy="12" r="1.5" fill="currentColor" stroke="none"/>`,

  jcombo:      `<rect x="2" y="7" width="20" height="10" rx="2" stroke-width="1.8"/><line x1="16" y1="7" x2="16" y2="17" stroke-width="1.3"/><polyline points="17.5,10.5 19,12.5 20.5,10.5" stroke-width="1.5" stroke-linejoin="round"/>`,
  jlist:       `<rect x="2" y="2" width="20" height="20" rx="2" stroke-width="1.8"/><rect x="4" y="5.5" width="16" height="3" rx="1" fill="currentColor" stroke="none" opacity="0.5"/><line x1="4" y1="13" x2="20" y2="13" stroke-width="1.3"/><line x1="4" y1="17" x2="20" y2="17" stroke-width="1.3"/>`,
  jtable:      `<rect x="2" y="2" width="20" height="20" rx="2" stroke-width="1.8"/><line x1="2" y1="8" x2="22" y2="8" stroke-width="1.5"/><line x1="11" y1="2" x2="11" y2="22" stroke-width="1.3"/><rect x="3" y="3" width="7" height="4.5" rx="0.5" fill="currentColor" stroke="none" opacity="0.3"/>`,

  jframe:      `<rect x="2" y="4" width="20" height="17" rx="2" stroke-width="1.8"/><line x1="2" y1="9" x2="22" y2="9" stroke-width="1.5"/><circle cx="5.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="9" cy="6.5" r="1.2" fill="currentColor" stroke="none"/>`,
  jdialog:     `<rect x="3" y="5" width="18" height="15" rx="2" stroke-width="1.8"/><line x1="3" y1="10" x2="21" y2="10" stroke-width="1.5"/><rect x="5" y="14" width="5" height="3" rx="1.5" fill="currentColor" stroke="none" opacity="0.6"/><rect x="13" y="14" width="5" height="3" rx="1.5" stroke-width="1.5"/>`,
  jfc:         `<path d="M4 3 L14 3 L14 7 L20 7 L20 21 L4 21 Z" stroke-width="1.8" stroke-linejoin="round"/><polyline points="14,3 14,7 20,7" stroke-width="1.8" fill="none" stroke-linejoin="round"/><line x1="7" y1="12" x2="17" y2="12" stroke-width="1.3"/><line x1="7" y1="16" x2="14" y2="16" stroke-width="1.3"/>`,
  jcolor:      `<circle cx="12" cy="12" r="9" stroke-width="1.8"/><path d="M12 3 A9 9 0 0 1 21 12" fill="currentColor" opacity="0.2" stroke="none"/><path d="M12 3 A9 9 0 0 0 3 12" fill="currentColor" opacity="0.5" stroke="none"/><circle cx="12" cy="12" r="3" fill="currentColor" opacity="0.4" stroke="none"/>`,
  jmsg:        `<circle cx="12" cy="12" r="9" stroke-width="1.8"/><line x1="12" y1="11" x2="12" y2="16" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="8" r="1.2" fill="currentColor" stroke="none"/>`,
  jconfirm:    `<circle cx="12" cy="12" r="9" stroke-width="1.8"/><line x1="12" y1="7" x2="12" y2="13" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="16.5" r="1.2" fill="currentColor" stroke="none"/>`,

  jmenubar:    `<rect x="2" y="2" width="20" height="6" rx="1.5" stroke-width="1.8"/><line x1="5" y1="5" x2="9" y2="5" stroke-width="2" stroke-linecap="round"/><line x1="11" y1="5" x2="15" y2="5" stroke-width="2" stroke-linecap="round"/><rect x="2" y="11" width="20" height="11" rx="1.5" stroke-width="1.8"/>`,

  swingworker: `<circle cx="12" cy="12" r="8" stroke-width="1.8" stroke-dasharray="5 3"/><polyline points="16,9 20,12 17,15" stroke-width="1.8" stroke-linejoin="round"/>`,
  jtimer:      `<circle cx="12" cy="13" r="8" stroke-width="1.8"/><line x1="12" y1="13" x2="12" y2="8.5" stroke-width="2" stroke-linecap="round"/><line x1="12" y1="13" x2="15.5" y2="15" stroke-width="2" stroke-linecap="round"/><line x1="9" y1="3" x2="15" y2="3" stroke-width="2" stroke-linecap="round"/>`,
  invokelater: `<polyline points="5,8 12,15 19,8" stroke-width="2" stroke-linejoin="round"/><line x1="12" y1="4" x2="12" y2="15" stroke-width="2" stroke-linecap="round"/><line x1="5" y1="20" x2="19" y2="20" stroke-width="2" stroke-linecap="round"/>`,
  paintcomp:    `<path d="M4 20 L16 6 L19 9 L7 22 Z" stroke-width="1.8" stroke-linejoin="round"/><circle cx="19" cy="17" r="3" stroke-width="1.8"/>`,
  jprogressbar: `<rect x="2" y="9" width="20" height="6" rx="3" stroke-width="1.8"/><rect x="2" y="9" width="13" height="6" rx="3" fill="currentColor" stroke="none" opacity="0.5"/>`,
};

function icon(key) {
  const paths = ICONS[key] || `<rect x="4" y="4" width="16" height="16" rx="2" stroke-width="1.8"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}

// ── WebviewView provider ──────────────────────────────────────────────────────
class ComponentPanelProvider {
  /**
   * @param {(msg: {type:string, key:string}) => void} [onAction]
   *   If provided, called for every message instead of the default insert-snippet behavior.
   */
  constructor(onAction) {
    this._view  = null;
    this._onAction = onAction || null;
  }

  resolveWebviewView(webviewView) {
    this._view = webviewView;

    webviewView.webview.options = { enableScripts: true };
    webviewView.webview.html = this._getHtml();

    webviewView.webview.onDidReceiveMessage(msg => {
      if (msg.type !== 'insert') return;

      if (this._onAction) {
        this._onAction(msg);
        return;
      }

      // Default: insert snippet at cursor
      const snippet = SNIPPETS[msg.key];
      if (!snippet) return;
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showWarningMessage('Swing Toolkit: Open a Java file first.');
        return;
      }
      editor.insertSnippet(new vscode.SnippetString(snippet));
    });
  }

  _getHtml() {
    const categoriesJson = JSON.stringify(
      CATEGORIES.map(cat => ({
        ...cat,
        items: cat.items.map(item => ({
          ...item,
          svg: icon(item.key),
        })),
      }))
    );

    return /* html */`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Swing Components</title>
<style>
  :root {
    --bg:       var(--vscode-sideBar-background, #1e1e1e);
    --card-bg:  var(--vscode-editor-background, #252526);
    --hover-bg: var(--vscode-list-hoverBackground, #2a2d2e);
    --active-bg:var(--vscode-list-activeSelectionBackground, #094771);
    --fg:       var(--vscode-foreground, #cccccc);
    --fg-dim:   var(--vscode-descriptionForeground, #888);
    --border:   var(--vscode-widget-border, rgba(255,255,255,0.08));
    --accent:   var(--vscode-button-background, #0e639c);
    --input-bg: var(--vscode-input-background, #3c3c3c);
    --input-bd: var(--vscode-input-border, transparent);
    --focus:    var(--vscode-focusBorder, #007fd4);
    --radius:   6px;
  }
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: var(--bg);
    color: var(--fg);
    font-family: var(--vscode-font-family, system-ui, sans-serif);
    font-size: var(--vscode-font-size, 13px);
    padding: 10px 8px 24px;
    user-select: none;
  }
  /* ── Search ── */
  .search-wrap {
    position: sticky;
    top: 0;
    background: var(--bg);
    padding-bottom: 10px;
    z-index: 10;
  }
  .search {
    width: 100%;
    background: var(--input-bg);
    border: 1px solid var(--input-bd);
    border-radius: var(--radius);
    color: var(--fg);
    font-family: inherit;
    font-size: inherit;
    padding: 6px 10px 6px 30px;
    outline: none;
    transition: border-color 0.15s;
  }
  .search:focus { border-color: var(--focus); }
  .search-icon {
    position: absolute;
    left: 8px;
    top: 50%;
    transform: translateY(-50%);
    opacity: 0.5;
    pointer-events: none;
  }
  /* ── Category ── */
  .category { margin-bottom: 4px; }
  .cat-header {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 4px 5px;
    cursor: pointer;
    border-radius: 4px;
    transition: background 0.1s;
  }
  .cat-header:hover { background: var(--hover-bg); }
  .cat-arrow {
    width: 14px;
    height: 14px;
    opacity: 0.6;
    transition: transform 0.2s;
    flex-shrink: 0;
  }
  .cat-arrow.collapsed { transform: rotate(-90deg); }
  .cat-label {
    font-size: 10.5px;
    font-weight: 600;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: var(--fg-dim);
  }
  .cat-count {
    margin-left: auto;
    font-size: 10px;
    color: var(--fg-dim);
    opacity: 0.6;
  }
  /* ── Grid ── */
  .cat-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(70px, 1fr));
    gap: 5px;
    padding: 4px 2px 8px;
    overflow: hidden;
  }
  .cat-grid.collapsed { display: none; }
  /* ── Card ── */
  .card {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 5px;
    padding: 10px 6px 8px;
    background: var(--card-bg);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    cursor: grab;
    transition: background 0.12s, border-color 0.12s, transform 0.1s, box-shadow 0.12s;
    position: relative;
    overflow: hidden;
  }
  .card::after {
    content: '';
    position: absolute;
    inset: 0;
    background: transparent;
    border-radius: var(--radius);
    transition: background 0.3s;
    pointer-events: none;
  }
  .card:hover {
    background: var(--hover-bg);
    border-color: var(--focus);
    box-shadow: 0 2px 8px rgba(0,0,0,0.25);
  }
  .card:active, .card.inserting {
    transform: scale(0.94);
    border-color: var(--accent);
  }
  .card.inserting::after {
    background: rgba(255,255,255,0.06);
    animation: ripple 0.35s ease-out forwards;
  }
  @keyframes ripple {
    from { background: rgba(255,255,255,0.12); }
    to   { background: transparent; }
  }
  .card.dragging {
    opacity: 0.5;
    cursor: grabbing;
  }
  .card svg {
    width: 22px;
    height: 22px;
    flex-shrink: 0;
    opacity: 0.85;
  }
  .card-label {
    font-size: 10.5px;
    color: var(--fg);
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    width: 100%;
    opacity: 0.9;
  }
  /* ── Drag ghost ── */
  #drag-ghost {
    position: fixed;
    pointer-events: none;
    background: var(--accent);
    color: #fff;
    font-size: 11px;
    font-family: inherit;
    padding: 4px 10px;
    border-radius: 20px;
    opacity: 0;
    transition: opacity 0.1s;
    white-space: nowrap;
    z-index: 9999;
  }
  /* ── Hint ── */
  .hint {
    text-align: center;
    font-size: 11px;
    color: var(--fg-dim);
    opacity: 0.55;
    padding: 6px 0 2px;
    letter-spacing: 0.02em;
  }
  /* ── Empty state ── */
  .empty {
    text-align: center;
    color: var(--fg-dim);
    font-size: 12px;
    padding: 24px 12px;
    opacity: 0.6;
    display: none;
  }
</style>
</head>
<body>

<div class="search-wrap">
  <div style="position:relative">
    <svg class="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="22" y2="22"/></svg>
    <input class="search" type="text" id="search" placeholder="Search components..." autocomplete="off" spellcheck="false">
  </div>
</div>

<p class="hint">Click or drag to insert at cursor</p>

<div id="list"></div>
<div class="empty" id="empty">No components match your search.</div>
<div id="drag-ghost"></div>

<script>
  const vscode = acquireVsCodeApi();
  const CATEGORIES = ${categoriesJson};

  const listEl   = document.getElementById('list');
  const searchEl = document.getElementById('search');
  const emptyEl  = document.getElementById('empty');
  const ghost    = document.getElementById('drag-ghost');

  let draggingKey = null;

  // ── Render ──────────────────────────────────────────────────────────────────
  function render(filter = '') {
    listEl.innerHTML = '';
    let totalVisible = 0;

    CATEGORIES.forEach(cat => {
      const items = filter
        ? cat.items.filter(i => i.label.toLowerCase().includes(filter.toLowerCase()))
        : cat.items;

      if (items.length === 0) return;
      totalVisible += items.length;

      const section = document.createElement('div');
      section.className = 'category';
      section.dataset.id = cat.id;

      // Header
      const header = document.createElement('div');
      header.className = 'cat-header';
      header.innerHTML = \`
        <svg class="cat-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="6,9 12,15 18,9"/>
        </svg>
        <span class="cat-label">\${cat.label}</span>
        <span class="cat-count">\${items.length}</span>
      \`;

      // Grid
      const grid = document.createElement('div');
      grid.className = 'cat-grid';

      items.forEach(item => {
        const card = document.createElement('div');
        card.className = 'card';
        card.dataset.key = item.key;
        card.draggable = true;
        card.innerHTML = \`\${item.svg}<span class="card-label">\${item.label}</span>\`;

        card.addEventListener('click', () => insertComponent(item.key, item.label, card));

        card.addEventListener('dragstart', e => {
          draggingKey = item.key;
          card.classList.add('dragging');
          ghost.textContent = item.label;
          ghost.style.opacity = '1';
          e.dataTransfer.effectAllowed = 'copy';
          e.dataTransfer.setDragImage(new Image(), 0, 0);
        });

        card.addEventListener('drag', e => {
          if (e.clientX === 0 && e.clientY === 0) return;
          ghost.style.left = (e.clientX + 12) + 'px';
          ghost.style.top  = (e.clientY - 14) + 'px';
        });

        card.addEventListener('dragend', () => {
          card.classList.remove('dragging');
          ghost.style.opacity = '0';
          if (draggingKey) {
            insertComponent(draggingKey, item.label, card);
            draggingKey = null;
          }
        });

        grid.appendChild(card);
      });

      // Toggle collapse
      let collapsed = false;
      header.addEventListener('click', () => {
        collapsed = !collapsed;
        grid.classList.toggle('collapsed', collapsed);
        header.querySelector('.cat-arrow').classList.toggle('collapsed', collapsed);
      });

      section.appendChild(header);
      section.appendChild(grid);
      listEl.appendChild(section);
    });

    emptyEl.style.display = totalVisible === 0 ? 'block' : 'none';
  }

  function insertComponent(key, label, cardEl) {
    cardEl.classList.add('inserting');
    setTimeout(() => cardEl.classList.remove('inserting'), 350);
    vscode.postMessage({ type: 'insert', key });
  }

  // ── Search ──────────────────────────────────────────────────────────────────
  searchEl.addEventListener('input', () => render(searchEl.value.trim()));

  // ── Init ────────────────────────────────────────────────────────────────────
  render();
</script>
</body>
</html>`;
  }
}

module.exports = { ComponentPanelProvider, SNIPPETS, DESIGNER_TYPE };
