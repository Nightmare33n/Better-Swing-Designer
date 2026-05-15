'use strict';

// ── Look & Feel helpers ───────────────────────────────────────────────────────
const LAF_IMPORT = {
  'flatlaf-dark':  'import com.formdev.flatlaf.FlatDarkLaf;',
  'flatlaf-light': 'import com.formdev.flatlaf.FlatLightLaf;',
  'nimbus':        'import javax.swing.UIManager;',
  'system':        'import javax.swing.UIManager;',
};

const LAF_SETUP = {
  'flatlaf-dark':  'FlatDarkLaf.setup();',
  'flatlaf-light': 'FlatLightLaf.setup();',
  'nimbus': `try {
            for (UIManager.LookAndFeelInfo info : UIManager.getInstalledLookAndFeels()) {
                if ("Nimbus".equals(info.getName())) {
                    UIManager.setLookAndFeel(info.getClassName());
                    break;
                }
            }
        } catch (Exception ignored) {}`,
  'system': `try {
            UIManager.setLookAndFeel(UIManager.getSystemLookAndFeelClassName());
        } catch (Exception ignored) {}`,
};

const LAF_BACKGROUND = {
  'flatlaf-dark':  'new Color(43, 43, 43)',
  'flatlaf-light': 'new Color(242, 242, 242)',
  'nimbus':        'new Color(214, 217, 223)',
  'system':        'null',
};

const LAF_FOREGROUND = {
  'flatlaf-dark':  'new Color(220, 220, 220)',
  'flatlaf-light': 'new Color(30, 30, 30)',
  'nimbus':        'new Color(30, 30, 30)',
  'system':        'null',
};

// ── Window size helpers ───────────────────────────────────────────────────────
function windowSizeCode(size) {
  if (size === 'fullscreen') {
    return `setSize(1280, 720);
        setExtendedState(JFrame.MAXIMIZED_BOTH);`;
  }
  const [w, h] = size.split('x');
  return `setSize(${w}, ${h});`;
}

// ── Templates ─────────────────────────────────────────────────────────────────
function mainJava(pkg, config) {
  const lafImport = LAF_IMPORT[config.laf];
  const lafSetup  = LAF_SETUP[config.laf];

  return `package ${pkg};

${lafImport}
import javax.swing.SwingUtilities;

public class Main {
    public static void main(String[] args) {
        ${lafSetup}
        SwingUtilities.invokeLater(() -> new MainWindow().setVisible(true));
    }
}
`;
}

function mainWindowJava(pkg, appName, config) {
  const bg = LAF_BACKGROUND[config.laf];
  const fg = LAF_FOREGROUND[config.laf];
  const sizeCode = windowSizeCode(config.windowSize);
  const darkText = config.laf === 'flatlaf-dark';
  const subtitleColor = darkText ? 'new Color(160, 160, 160)' : 'new Color(120, 120, 130)';

  return `package ${pkg};

import javax.swing.*;
import javax.swing.border.EmptyBorder;
import java.awt.*;

public class MainWindow extends JFrame {

    public MainWindow() {
        setTitle("${appName}");
        ${sizeCode}
        setMinimumSize(new Dimension(400, 300));
        setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
        setLocationRelativeTo(null);
        initComponents();
    }

    private void initComponents() {
        JPanel root = new JPanel(new BorderLayout());
        root.setBorder(new EmptyBorder(32, 32, 32, 32));
        ${bg !== 'null' ? `root.setBackground(${bg});` : ''}

        JLabel title = new JLabel("${appName}", SwingConstants.CENTER);
        title.setFont(new Font("SansSerif", Font.BOLD, 36));
        ${fg !== 'null' ? `title.setForeground(${fg});` : ''}

        JLabel subtitle = new JLabel("Edit MainWindow.java to get started", SwingConstants.CENTER);
        subtitle.setFont(new Font("SansSerif", Font.PLAIN, 15));
        subtitle.setForeground(${subtitleColor});

        JPanel center = new JPanel();
        center.setLayout(new BoxLayout(center, BoxLayout.Y_AXIS));
        center.setOpaque(false);
        title.setAlignmentX(Component.CENTER_ALIGNMENT);
        subtitle.setAlignmentX(Component.CENTER_ALIGNMENT);
        center.add(Box.createVerticalGlue());
        center.add(title);
        center.add(Box.createVerticalStrut(12));
        center.add(subtitle);
        center.add(Box.createVerticalGlue());

        root.add(center, BorderLayout.CENTER);
        setContentPane(root);
    }
}
`;
}

function buildGradle(pkg, projectName, config) {
  const jv = config.javaVersion;
  const useFlatLaf = config.laf.startsWith('flatlaf');

  const deps = useFlatLaf
    ? `\n    implementation 'com.formdev:flatlaf:3.4'\n`
    : '\n    // Swing is bundled with the JDK — no external dependencies needed\n';

  return `plugins {
    id 'java'
    id 'application'
}

application {
    mainClass = '${pkg}.Main'
}

java {
    sourceCompatibility = JavaVersion.VERSION_${jv}
    targetCompatibility = JavaVersion.VERSION_${jv}
}

repositories {
    mavenCentral()
}

dependencies {${deps}}

jar {
    manifest {
        attributes 'Main-Class': '${pkg}.Main'
    }
    from {
        configurations.runtimeClasspath.collect {
            it.isDirectory() ? it : zipTree(it)
        }
    }
    duplicatesStrategy = DuplicatesStrategy.EXCLUDE
}
`;
}

function settingsGradle(projectName) {
  return `rootProject.name = '${projectName}'\n`;
}

function gradleWrapperProperties() {
  return `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-8.7-bin.zip
networkTimeout=10000
validateDistributionUrl=true
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
`;
}

function vscodeSettings() {
  return JSON.stringify({
    "java.project.sourcePaths": ["src/main/java"],
    "java.project.outputPath": "build/classes",
    "java.project.referencedLibraries": [],
    "editor.formatOnSave": true
  }, null, 2) + '\n';
}

function gitignore() {
  return `.gradle/
build/
*.class
*.jar
!gradle/wrapper/gradle-wrapper.jar
`;
}

module.exports = {
  mainJava,
  mainWindowJava,
  buildGradle,
  settingsGradle,
  gradleWrapperProperties,
  vscodeSettings,
  gitignore,
};
