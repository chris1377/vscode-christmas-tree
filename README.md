# 🎄 Christmas Tree for VS Code

Bring the holiday spirit directly into your workspace with an interactive Christmas tree that reacts to your code health, TODOs, and Git activity in real time.

<p align="center">
  <img src="images/tree-ornaments.png" alt="Christmas Tree decorated with ornaments" width="320" />
</p>

---

## ✨ Features

### 🎨 Interactive Tree & Ornaments
Access your tree anytime from its dedicated **Christmas Tree icon** in the **Activity Bar**:
* **Hang Ornaments:** Choose from 5 ornament colors (Red, Gold, Blue, Purple, Silver) and click anywhere on the tree to decorate it.
* **Drag & Drop:** Drag any ornament (including error/warning indicators) to rearrange your tree.
* **Remove Ornaments:** Double-click or right-click any of your ornaments to remove it, or use the **Clear** button.
* **Persistent State:** Your decorations, theme, and snow preferences are automatically saved across sessions.

---

### 🚦 Real-Time Code Health & Party Mode
Your tree lights react automatically to errors and warnings in your workspace:
* **All Clean:** Green blinking lights (`✔ All clean`).
* **Warnings:** Yellow lights with clickable `!` ornaments.
* **Errors:** Red lights with clickable `✕` ornaments. Hover over any diagnostic ornament to read the message, or click it to jump straight to that line of code.
* **🎉 Party Mode:** Fix all errors in your workspace to trigger a 4-second rainbow light celebration!

| Warnings | Errors | Errors & Warnings | Party Mode |
| :---: | :---: | :---: | :---: |
| <img src="images/tree-warning.png" alt="Tree with warnings" width="180" /> | <img src="images/tree-error.png" alt="Tree with errors" width="180" /> | <img src="images/tree-error-warning.png" alt="Tree with errors and warnings" width="180" /> | <img src="images/tree-party-mode.png" alt="Tree in Party Mode" width="180" /> |

---

### 🎁 Git-Powered Gifts
Every **unpushed local commit** wraps a new colorful gift under your tree (up to 6 visible presents). Push your commits to deliver them!

<p align="center">
  <img src="images/tree-gifts.png" alt="Christmas Tree with Git gifts" width="260" />
</p>

---

### ❄️ Themes & Animated Snow
Customize the vibe of your workspace with **3 built-in themes** (**Classic**, **Snowy**, and **Cyberpunk**) and toggle gentle falling snow in the background.

| Snowy & Animated Snow | Cyberpunk Theme |
| :---: | :---: |
| <img src="images/tree-snow.png" alt="Snowy Christmas Tree" width="240" /> | <img src="images/tree-cyber.png" alt="Cyberpunk Christmas Tree" width="240" /> |

---

### 📊 Status Bar Indicators
Stay festive while you code with two live indicators in the bottom-right **Status Bar**:
* **🎄 Christmas Countdown:** Shows how many days are left until December 25th (click it to open your tree).
* **🎅 Nice / 😈 Naughty List:** Automatically switches between **`🎅 Nice`** (0 errors in your workspace) and **`😈 Naughty`** (errors detected — click it to open the *Problems* panel).

---

### 📝 Editor Gutter Icons
Festive icons appear directly next to your line numbers in the editor gutter:
* **🎁 Gift Icon:** Marks lines containing `TODO` comments (`// TODO`, `# TODO`, `/* TODO`, `<!-- TODO`).
* **❄️ Snowflake Icon:** Marks lines with active errors or warnings.

---

## ⌨️ Commands

Open the Command Palette (`Ctrl + Shift + P` on Windows/Linux, `Cmd + Shift + P` on macOS) to run:

| Command | Description |
| :--- | :--- |
| `Christmas: Toggle Snow` | Turn the falling snow animation on or off. |
| `Christmas: Reset Tree` | Remove all user ornaments and reset diagnostic ornament positions. |

---

## 🚀 Installation

### From VS Code Marketplace
1. Open **VS Code**.
2. Go to the **Extensions** view (`Ctrl + Shift + X`).
3. Search for **`Christmas Tree`** (by `chris1377`) and click **Install**.

### From Source (Local Development)
```bash
git clone [https://github.com/YOUR-USERNAME/vscode-christmas-tree.git](https://github.com/YOUR-USERNAME/vscode-christmas-tree.git)
cd vscode-christmas-tree
npm install
```
Open the folder in VS Code and press **`F5`** to launch the Extension Development Host.

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
