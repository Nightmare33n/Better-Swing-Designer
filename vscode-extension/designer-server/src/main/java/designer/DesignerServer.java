package designer;

import com.formdev.flatlaf.FlatDarkLaf;
import com.google.gson.*;
import com.sun.net.httpserver.*;

import javax.swing.*;
import javax.swing.border.*;
import java.awt.*;
import java.awt.image.BufferedImage;
import javax.imageio.ImageIO;
import java.io.*;
import java.net.*;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;

public class DesignerServer {

    // ── Component record ──────────────────────────────────────────────────────
    static class CompInfo {
        String id, type;
        int x, y, w, h;
        final Map<String, String> props = new LinkedHashMap<>();
        JComponent comp;
    }

    // ── State ─────────────────────────────────────────────────────────────────
    private final Map<String, CompInfo> components = new LinkedHashMap<>();
    private final AtomicInteger idSeq = new AtomicInteger(1);
    private JFrame  designFrame;
    private JPanel  canvas;
    private int     canvasW = 800, canvasH = 600;
    private HttpServer httpServer;

    // ── Start ─────────────────────────────────────────────────────────────────
    public void start(int port) throws Exception {
        SwingUtilities.invokeAndWait(() -> {
            try { FlatDarkLaf.setup(); } catch (Exception ignored) {}

            canvas = new JPanel(null);
            canvas.setBackground(new Color(45, 45, 48));
            canvas.setSize(canvasW, canvasH);
            canvas.setPreferredSize(new Dimension(canvasW, canvasH));

            designFrame = new JFrame("__swing_designer__");
            designFrame.setUndecorated(true);
            designFrame.setType(Window.Type.UTILITY);
            designFrame.setContentPane(canvas);
            designFrame.pack();
            designFrame.setLocation(-10000, 0);
            designFrame.setDefaultCloseOperation(JFrame.DO_NOTHING_ON_CLOSE);
            designFrame.setVisible(true);
        });

        httpServer = HttpServer.create(new InetSocketAddress("127.0.0.1", port), 0);
        httpServer.setExecutor(Executors.newFixedThreadPool(4));
        httpServer.createContext("/", this::route);
        httpServer.start();
    }

    public int getPort() {
        return httpServer.getAddress().getPort();
    }

    // ── Router ────────────────────────────────────────────────────────────────
    private void route(HttpExchange ex) throws IOException {
        ex.getResponseHeaders().add("Access-Control-Allow-Origin", "*");
        ex.getResponseHeaders().add("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        ex.getResponseHeaders().add("Access-Control-Allow-Headers", "Content-Type");

        if (ex.getRequestMethod().equals("OPTIONS")) {
            ex.sendResponseHeaders(204, -1);
            return;
        }

        try {
            switch (ex.getRequestURI().getPath()) {
                case "/render":   handleRender(ex);   break;
                case "/state":    handleState(ex);    break;
                case "/command":  handleCommand(ex);  break;
                case "/generate": handleGenerate(ex); break;
                case "/save":     handleSave(ex);     break;
                case "/load":     handleLoad(ex);     break;
                case "/restore":  handleRestore(ex);  break;
                default:          sendText(ex, 404, "Not found");
            }
        } catch (Exception e) {
            e.printStackTrace();
            try { sendText(ex, 500, e.getMessage()); } catch (Exception ignored) {}
        }
    }

    // ── /render  →  PNG ───────────────────────────────────────────────────────
    private void handleRender(HttpExchange ex) throws Exception {
        int w = canvasW, h = canvasH;
        BufferedImage[] out = new BufferedImage[1];

        SwingUtilities.invokeAndWait(() -> {
            BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
            Graphics2D g = img.createGraphics();
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING,      RenderingHints.VALUE_ANTIALIAS_ON);
            g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
            canvas.paintAll(g);
            g.dispose();
            out[0] = img;
        });

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        ImageIO.write(out[0], "PNG", baos);
        byte[] bytes = baos.toByteArray();
        ex.getResponseHeaders().add("Content-Type", "image/png");
        ex.getResponseHeaders().add("Cache-Control", "no-store");
        ex.sendResponseHeaders(200, bytes.length);
        ex.getResponseBody().write(bytes);
        ex.getResponseBody().close();
    }

    // ── /state  →  JSON ───────────────────────────────────────────────────────
    private void handleState(HttpExchange ex) throws Exception {
        sendJson(ex, 200, buildStateJson());
    }

    // ── /command  ←  form-encoded body ────────────────────────────────────────
    private void handleCommand(HttpExchange ex) throws Exception {
        Map<String, String> p = parseForm(new String(ex.getRequestBody().readAllBytes(), "UTF-8"));
        String action = p.getOrDefault("action", "");

        switch (action) {
            case "add":      doAdd(p);      break;
            case "move":     doMove(p);     break;
            case "resize":   doResize(p);   break;
            case "property": doProperty(p); break;
            case "delete":   doDelete(p);   break;
            case "canvas":   doCanvas(p);   break;
            default: sendText(ex, 400, "Unknown action: " + action); return;
        }

        sendJson(ex, 200, buildStateJson());
    }

    // ── /generate  →  Java code ───────────────────────────────────────────────
    private void handleGenerate(HttpExchange ex) throws Exception {
        String code = CodeGenerator.generate(new ArrayList<>(components.values()), canvasW, canvasH);
        sendJson(ex, 200, "{\"code\":" + jsonStr(code) + "}");
    }

    // ── /save  →  persist state to .swing.json ────────────────────────────────
    private void handleSave(HttpExchange ex) throws Exception {
        String query = ex.getRequestURI().getQuery();
        Map<String, String> params = parseForm(query != null ? query : "");
        String filePath = params.get("file");
        if (filePath == null || filePath.isEmpty()) {
            sendText(ex, 400, "Missing file param"); return;
        }
        Files.writeString(Paths.get(filePath), buildStateJson());
        sendJson(ex, 200, "{\"ok\":true}");
    }

    // ── /load  ←  restore state from .swing.json ─────────────────────────────
    private void handleLoad(HttpExchange ex) throws Exception {
        String query = ex.getRequestURI().getQuery();
        Map<String, String> params = parseForm(query != null ? query : "");
        String filePath = params.get("file");
        if (filePath == null || filePath.isEmpty()) {
            sendJson(ex, 200, buildStateJson()); return;
        }
        Path path = Paths.get(filePath);
        if (!Files.exists(path)) {
            sendJson(ex, 200, buildStateJson()); return;
        }
        loadFromJson(Files.readString(path));
        sendJson(ex, 200, buildStateJson());
    }

    // ── /restore  ←  JSON body (undo/redo) ───────────────────────────────────
    private void handleRestore(HttpExchange ex) throws Exception {
        String body = new String(ex.getRequestBody().readAllBytes(), "UTF-8");
        if (!body.isEmpty()) loadFromJson(body);
        sendJson(ex, 200, buildStateJson());
    }

    // ── Shared state loader ───────────────────────────────────────────────────
    private void loadFromJson(String json) throws Exception {
        JsonObject root = JsonParser.parseString(json).getAsJsonObject();

        // Resize canvas
        if (root.has("canvas")) {
            JsonObject cv = root.getAsJsonObject("canvas");
            canvasW = cv.get("w").getAsInt();
            canvasH = cv.get("h").getAsInt();
            final int fw = canvasW, fh = canvasH;
            SwingUtilities.invokeAndWait(() -> {
                canvas.setSize(fw, fh);
                canvas.setPreferredSize(new Dimension(fw, fh));
                designFrame.pack();
            });
        }

        // Remove all existing components
        final java.util.List<JComponent> toRemove = new ArrayList<>();
        for (CompInfo info : components.values()) toRemove.add(info.comp);
        components.clear();
        if (!toRemove.isEmpty()) {
            SwingUtilities.invokeAndWait(() -> {
                for (JComponent c : toRemove) canvas.remove(c);
                canvas.repaint();
            });
        }

        // Re-add from JSON
        if (root.has("components")) {
            JsonArray arr = root.getAsJsonArray("components");
            int maxId = idSeq.get();
            for (JsonElement el : arr) {
                JsonObject obj = el.getAsJsonObject();
                CompInfo info = new CompInfo();
                info.id   = obj.get("id").getAsString();
                info.type = obj.get("type").getAsString();
                info.x    = obj.get("x").getAsInt();
                info.y    = obj.get("y").getAsInt();
                info.w    = obj.get("w").getAsInt();
                info.h    = obj.get("h").getAsInt();
                if (obj.has("props")) {
                    for (Map.Entry<String, JsonElement> e : obj.getAsJsonObject("props").entrySet()) {
                        info.props.put(e.getKey(), e.getValue().getAsString());
                    }
                }
                try {
                    int num = Integer.parseInt(info.id.substring(1));
                    maxId = Math.max(maxId, num + 1);
                } catch (Exception ignored) {}

                // Create component using a temp to avoid overwriting saved props
                CompInfo buildInfo = new CompInfo();
                buildInfo.id = info.id; buildInfo.type = info.type;
                buildInfo.x  = info.x;  buildInfo.y    = info.y;
                final CompInfo fInfo = info;
                SwingUtilities.invokeAndWait(() -> {
                    JComponent comp = makeComponent(fInfo.type, buildInfo);
                    comp.setBounds(fInfo.x, fInfo.y, fInfo.w, fInfo.h);
                    fInfo.comp = comp;
                    for (Map.Entry<String, String> e : fInfo.props.entrySet()) {
                        applyProp(fInfo, e.getKey(), e.getValue());
                    }
                    canvas.add(comp);
                    canvas.repaint();
                });
                components.put(info.id, info);
            }
            idSeq.set(maxId);
        }
    }

    // ── Commands ──────────────────────────────────────────────────────────────
    private void doAdd(Map<String, String> p) throws Exception {
        String type = p.getOrDefault("type", "JButton");
        int x = parseI(p, "x", 50);
        int y = parseI(p, "y", 50);

        CompInfo info = new CompInfo();
        info.id   = "c" + idSeq.getAndIncrement();
        info.type = type;
        info.x = x;
        info.y = y;

        SwingUtilities.invokeAndWait(() -> {
            JComponent comp = makeComponent(type, info);
            info.comp = comp;
            info.w = comp.getWidth();
            info.h = comp.getHeight();
            canvas.add(comp);
            canvas.revalidate();
            canvas.repaint();
        });

        components.put(info.id, info);
    }

    private void doMove(Map<String, String> p) throws Exception {
        CompInfo info = components.get(p.get("id"));
        if (info == null) return;
        info.x = parseI(p, "x", info.x);
        info.y = parseI(p, "y", info.y);
        SwingUtilities.invokeAndWait(() -> {
            info.comp.setLocation(info.x, info.y);
            canvas.repaint();
        });
    }

    private void doResize(Map<String, String> p) throws Exception {
        CompInfo info = components.get(p.get("id"));
        if (info == null) return;
        info.w = Math.max(20, parseI(p, "w", info.w));
        info.h = Math.max(10, parseI(p, "h", info.h));
        SwingUtilities.invokeAndWait(() -> {
            info.comp.setSize(info.w, info.h);
            canvas.repaint();
        });
    }

    private void doProperty(Map<String, String> p) throws Exception {
        CompInfo info = components.get(p.get("id"));
        if (info == null) return;
        String key   = p.get("key");
        String value = p.getOrDefault("value", "");
        if (key == null) return;
        info.props.put(key, value);
        SwingUtilities.invokeAndWait(() -> {
            applyProp(info, key, value);
            canvas.repaint();
        });
    }

    private void doDelete(Map<String, String> p) throws Exception {
        CompInfo info = components.remove(p.get("id"));
        if (info == null) return;
        SwingUtilities.invokeAndWait(() -> {
            canvas.remove(info.comp);
            canvas.repaint();
        });
    }

    private void doCanvas(Map<String, String> p) throws Exception {
        canvasW = parseI(p, "w", canvasW);
        canvasH = parseI(p, "h", canvasH);
        SwingUtilities.invokeAndWait(() -> {
            canvas.setSize(canvasW, canvasH);
            canvas.setPreferredSize(new Dimension(canvasW, canvasH));
            designFrame.pack();
        });
    }

    // ── Component factory ─────────────────────────────────────────────────────
    private JComponent makeComponent(String type, CompInfo info) {
        switch (type) {
            case "JButton": {
                JButton c = new JButton("Button");
                c.setBounds(info.x, info.y, 110, 30);
                info.props.put("text", "Button");
                return c;
            }
            case "JLabel": {
                JLabel c = new JLabel("Label");
                c.setBounds(info.x, info.y, 80, 22);
                info.props.put("text", "Label");
                return c;
            }
            case "JTextField": {
                JTextField c = new JTextField();
                c.setBounds(info.x, info.y, 160, 26);
                info.props.put("text", "");
                info.props.put("editable", "true");
                return c;
            }
            case "JTextArea": {
                JTextArea c = new JTextArea();
                c.setLineWrap(true);
                c.setWrapStyleWord(true);
                c.setBounds(info.x, info.y, 200, 100);
                info.props.put("text", "");
                info.props.put("lineWrap", "true");
                return c;
            }
            case "JPasswordField": {
                JPasswordField c = new JPasswordField();
                c.setBounds(info.x, info.y, 160, 26);
                return c;
            }
            case "JCheckBox": {
                JCheckBox c = new JCheckBox("CheckBox");
                c.setBounds(info.x, info.y, 120, 26);
                info.props.put("text", "CheckBox");
                info.props.put("selected", "false");
                return c;
            }
            case "JRadioButton": {
                JRadioButton c = new JRadioButton("RadioButton");
                c.setBounds(info.x, info.y, 130, 26);
                info.props.put("text", "RadioButton");
                info.props.put("selected", "false");
                return c;
            }
            case "JComboBox": {
                JComboBox<String> c = new JComboBox<>(new String[]{"Item 1", "Item 2", "Item 3"});
                c.setBounds(info.x, info.y, 160, 26);
                info.props.put("items", "Item 1\nItem 2\nItem 3");
                return c;
            }
            case "JSlider": {
                JSlider c = new JSlider(0, 100, 50);
                c.setBounds(info.x, info.y, 160, 36);
                info.props.put("min",   "0");
                info.props.put("max",   "100");
                info.props.put("value", "50");
                return c;
            }
            case "JSpinner": {
                JSpinner c = new JSpinner(new SpinnerNumberModel(0, 0, 100, 1));
                c.setBounds(info.x, info.y, 90, 26);
                return c;
            }
            case "JPanel": {
                JPanel c = new JPanel(null);
                c.setBorder(new LineBorder(new Color(100, 100, 100), 1));
                c.setBackground(new Color(55, 55, 58));
                c.setBounds(info.x, info.y, 200, 150);
                return c;
            }
            case "JList": {
                DefaultListModel<String> model = new DefaultListModel<>();
                model.addElement("Item 1");
                model.addElement("Item 2");
                JList<String> list = new JList<>(model);
                JScrollPane c = new JScrollPane(list);
                c.setBounds(info.x, info.y, 160, 100);
                info.props.put("items", "Item 1\nItem 2");
                return c;
            }
            case "JTable": {
                JTable table = new JTable(
                    new Object[][]{{"A","B"},{"C","D"}},
                    new String[]{"Col 1","Col 2"}
                );
                JScrollPane c = new JScrollPane(table);
                c.setBounds(info.x, info.y, 240, 120);
                return c;
            }
            case "JProgressBar": {
                JProgressBar c = new JProgressBar(0, 100);
                c.setValue(40);
                c.setStringPainted(true);
                c.setBounds(info.x, info.y, 180, 24);
                info.props.put("value", "40");
                info.props.put("min",   "0");
                info.props.put("max",   "100");
                return c;
            }
            default: {
                JLabel c = new JLabel("?" + type);
                c.setBounds(info.x, info.y, 100, 26);
                return c;
            }
        }
    }

    // ── Property application ──────────────────────────────────────────────────
    private void applyProp(CompInfo info, String key, String value) {
        JComponent comp = info.comp;
        // For scroll-wrapped components, some props target the inner component
        JComponent inner = (comp instanceof JScrollPane)
            ? (JComponent) ((JScrollPane) comp).getViewport().getView()
            : comp;
        try {
            switch (key) {
                case "text":
                    if (inner instanceof AbstractButton) ((AbstractButton) inner).setText(value);
                    else if (inner instanceof JLabel)     ((JLabel) inner).setText(value);
                    else if (inner instanceof JTextField) ((JTextField) inner).setText(value);
                    else if (inner instanceof JTextArea)  ((JTextArea) inner).setText(value);
                    break;
                case "selected":
                    if (inner instanceof AbstractButton) ((AbstractButton) inner).setSelected(Boolean.parseBoolean(value));
                    break;
                case "enabled":
                    comp.setEnabled(Boolean.parseBoolean(value));
                    inner.setEnabled(Boolean.parseBoolean(value));
                    break;
                case "editable":
                    if (inner instanceof JTextField) ((JTextField) inner).setEditable(Boolean.parseBoolean(value));
                    if (inner instanceof JTextArea)  ((JTextArea)  inner).setEditable(Boolean.parseBoolean(value));
                    break;
                case "lineWrap":
                    if (inner instanceof JTextArea) ((JTextArea) inner).setLineWrap(Boolean.parseBoolean(value));
                    break;
                case "toolTipText":
                    comp.setToolTipText(value.isEmpty() ? null : value);
                    break;
                case "background":
                    if (!value.isEmpty()) { comp.setBackground(Color.decode(value)); inner.setBackground(Color.decode(value)); }
                    break;
                case "foreground":
                    if (!value.isEmpty()) { comp.setForeground(Color.decode(value)); inner.setForeground(Color.decode(value)); }
                    break;
                case "items":
                    if (inner instanceof JComboBox) {
                        @SuppressWarnings("unchecked")
                        JComboBox<String> cb = (JComboBox<String>) inner;
                        cb.removeAllItems();
                        for (String item : value.split("\n")) {
                            String t = item.trim();
                            if (!t.isEmpty()) cb.addItem(t);
                        }
                    } else if (inner instanceof JList) {
                        @SuppressWarnings("unchecked")
                        JList<String> lst = (JList<String>) inner;
                        DefaultListModel<String> model = new DefaultListModel<>();
                        for (String item : value.split("\n")) {
                            String t = item.trim();
                            if (!t.isEmpty()) model.addElement(t);
                        }
                        lst.setModel(model);
                    }
                    break;
                case "min":
                    if (inner instanceof JSlider)      ((JSlider)      inner).setMinimum(Integer.parseInt(value));
                    if (inner instanceof JProgressBar) ((JProgressBar) inner).setMinimum(Integer.parseInt(value));
                    break;
                case "max":
                    if (inner instanceof JSlider)      ((JSlider)      inner).setMaximum(Integer.parseInt(value));
                    if (inner instanceof JProgressBar) ((JProgressBar) inner).setMaximum(Integer.parseInt(value));
                    break;
                case "value":
                    if (inner instanceof JSlider)      ((JSlider)      inner).setValue(Integer.parseInt(value));
                    if (inner instanceof JProgressBar) ((JProgressBar) inner).setValue(Integer.parseInt(value));
                    break;
                case "fontFamily":
                case "fontSize":
                case "fontBold":
                case "fontItalic": {
                    Font cur = inner.getFont();
                    String family = info.props.getOrDefault("fontFamily", cur.getFamily());
                    int size;
                    try { size = Integer.parseInt(info.props.getOrDefault("fontSize", String.valueOf(cur.getSize()))); }
                    catch (Exception e) { size = cur.getSize(); }
                    boolean bold   = "true".equals(info.props.getOrDefault("fontBold",   "false"));
                    boolean italic = "true".equals(info.props.getOrDefault("fontItalic", "false"));
                    int style = (bold ? Font.BOLD : 0) | (italic ? Font.ITALIC : 0);
                    Font font = new Font(family, style == 0 ? Font.PLAIN : style, size);
                    inner.setFont(font);
                    break;
                }
                case "border": {
                    Border b;
                    String title = info.props.getOrDefault("borderTitle", "");
                    switch (value) {
                        case "line":           b = BorderFactory.createLineBorder(Color.GRAY);                      break;
                        case "etched-raised":  b = BorderFactory.createEtchedBorder(EtchedBorder.RAISED);           break;
                        case "etched-lowered": b = BorderFactory.createEtchedBorder(EtchedBorder.LOWERED);          break;
                        case "raised-bevel":   b = BorderFactory.createRaisedBevelBorder();                         break;
                        case "lowered-bevel":  b = BorderFactory.createLoweredBevelBorder();                        break;
                        case "titled":         b = BorderFactory.createTitledBorder(title);                         break;
                        default:               b = null;
                    }
                    comp.setBorder(b);
                    break;
                }
                case "borderTitle":
                    if ("titled".equals(info.props.getOrDefault("border", ""))) {
                        comp.setBorder(BorderFactory.createTitledBorder(value));
                    }
                    break;
                // varName has no visual effect — stored in props only
            }
        } catch (Exception ignored) {}
        comp.revalidate();
        comp.repaint();
    }

    // ── JSON helpers ──────────────────────────────────────────────────────────
    private String buildStateJson() {
        StringBuilder sb = new StringBuilder();
        sb.append("{\"components\":[");
        boolean first = true;
        for (CompInfo c : components.values()) {
            if (!first) sb.append(",");
            first = false;
            sb.append("{");
            sb.append("\"id\":").append(jsonStr(c.id)).append(",");
            sb.append("\"type\":").append(jsonStr(c.type)).append(",");
            sb.append("\"x\":").append(c.x).append(",");
            sb.append("\"y\":").append(c.y).append(",");
            sb.append("\"w\":").append(c.w).append(",");
            sb.append("\"h\":").append(c.h).append(",");
            sb.append("\"props\":{");
            boolean fp = true;
            for (Map.Entry<String, String> e : c.props.entrySet()) {
                if (!fp) sb.append(",");
                fp = false;
                sb.append(jsonStr(e.getKey())).append(":").append(jsonStr(e.getValue()));
            }
            sb.append("}}");
        }
        sb.append("],\"canvas\":{\"w\":").append(canvasW).append(",\"h\":").append(canvasH).append("}}");
        return sb.toString();
    }

    static String jsonStr(String s) {
        if (s == null) return "null";
        return "\"" + s.replace("\\", "\\\\")
                       .replace("\"", "\\\"")
                       .replace("\n", "\\n")
                       .replace("\r", "") + "\"";
    }

    private Map<String, String> parseForm(String body) throws Exception {
        Map<String, String> map = new LinkedHashMap<>();
        if (body == null || body.isEmpty()) return map;
        for (String pair : body.split("&")) {
            String[] kv = pair.split("=", 2);
            if (kv.length == 2) {
                map.put(
                    URLDecoder.decode(kv[0], "UTF-8"),
                    URLDecoder.decode(kv[1], "UTF-8")
                );
            }
        }
        return map;
    }

    private int parseI(Map<String, String> p, String key, int def) {
        try { return Integer.parseInt(p.get(key)); } catch (Exception e) { return def; }
    }

    private void sendJson(HttpExchange ex, int code, String json) throws IOException {
        byte[] bytes = json.getBytes("UTF-8");
        ex.getResponseHeaders().add("Content-Type", "application/json; charset=utf-8");
        ex.sendResponseHeaders(code, bytes.length);
        ex.getResponseBody().write(bytes);
        ex.getResponseBody().close();
    }

    private void sendText(HttpExchange ex, int code, String text) throws IOException {
        byte[] bytes = (text == null ? "" : text).getBytes("UTF-8");
        ex.getResponseHeaders().add("Content-Type", "text/plain");
        ex.sendResponseHeaders(code, bytes.length);
        ex.getResponseBody().write(bytes);
        ex.getResponseBody().close();
    }
}
