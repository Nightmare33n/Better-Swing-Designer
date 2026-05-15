# Swing Toolkit

[![Version](https://img.shields.io/badge/version-0.1.0-blue.svg)](https://marketplace.visualstudio.com/items?itemName=create-swing-app.swing-toolkit)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A comprehensive Visual Studio Code extension for Java Swing development, providing snippets, build tools, and a visual designer to streamline Swing application development.

## Features

- **Code Snippets**: Pre-built snippets for common Swing components and patterns
- **Build & Run Commands**: Integrated Gradle build support with one-click run, build, and clean operations
- **Visual Designer**: Custom editor for designing Swing frames with drag-and-drop components
- **Component Panel**: Sidebar view with available Swing components
- **Project Support**: Automatic detection of Gradle-based Swing projects

## Installation

### From VS Code Marketplace

1. Open VS Code
2. Go to Extensions (Ctrl+Shift+X)
3. Search for "Swing Toolkit"
4. Click Install

### From Source

1. Clone this repository
2. Run `npm install` in the extension directory
3. Press F5 to launch extension development host
4. Or run `npm run install-ext` to install locally

## Usage

### Getting Started

1. Open a Java project with `build.gradle`
2. The extension activates automatically on Java files
3. Use the Swing Toolkit sidebar for component exploration

### Commands

| Command | Keybinding | Description |
|---------|------------|-------------|
| Swing: Run Project | Ctrl+F5 | Run the Swing application |
| Swing: Build Project | Ctrl+Shift+B | Build the project |
| Swing: Build JAR | | Create executable JAR |
| Swing: Clean | | Clean build artifacts |
| Swing: Open Visual Designer | | Open frame designer for .java files |

### Visual Designer

- Right-click on a Java file and select "Open Visual Designer"
- Drag components from the Components panel
- Edit properties in the designer
- Generate code automatically

### Snippets

Type `swing` in a Java file to see available snippets:
- `swing-frame`: Basic JFrame setup
- `swing-panel`: JPanel with layout
- `swing-button`: JButton component
- And many more...

## Requirements

- VS Code 1.85.0 or higher
- Java Development Kit (JDK) 8 or higher
- Gradle for build management

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

If you encounter any issues or have questions, please [open an issue](https://github.com/create-swing-app/swing-toolkit/issues) on GitHub.

---

Made with hate for Swing developers  :)