const vscode = require('vscode');

async function activate(context) {
    const provider = new ChristmasTreeViewProvider(context);

    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider('christmasTreeView', provider)
    );

    // Listen to real-time errors and warnings
    context.subscriptions.push(
        vscode.languages.onDidChangeDiagnostics(() => {
            provider.updateDiagnostics();
        })
    );

    // Christmas countdown in the bottom Status Bar (next to Copilot)
    const statusBarItem = vscode.window.createStatusBarItem(
        vscode.StatusBarAlignment.Right,
        100
    );
    statusBarItem.command = 'christmasTreeView.focus';
    statusBarItem.tooltip = 'Click to open your Christmas Tree';

    const updateCountdown = () => {
        const now = new Date();
        const year = (now.getMonth() === 11 && now.getDate() > 25)
            ? now.getFullYear() + 1
            : now.getFullYear();
        const christmas = new Date(year, 11, 25); // Month 11 = December

        const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const diffDays = Math.round((christmas - todayMidnight) / (1000 * 60 * 60 * 24));

        if (diffDays === 0) {
            statusBarItem.text = '🎄 Merry Christmas!';
        } else if (diffDays === 1) {
            statusBarItem.text = '🎄 1 day to Christmas';
        } else {
            statusBarItem.text = `🎄 ${diffDays}d to Christmas`;
        }
        statusBarItem.show();
    };

    updateCountdown();
    const countdownInterval = setInterval(updateCountdown, 1000 * 60 * 60); // Update every hour

    context.subscriptions.push(statusBarItem, {
        dispose: () => clearInterval(countdownInterval)
    });

    // Connect to VS Code's built-in Git extension
    await initGit(context, provider);

    // Add Christmas icons (🎁 TODO & ❄️ Errors/Warnings) in the Editor Gutter
    initGutterDecorations(context);

	// "Nice or Naughty" indicator in the Status Bar (next to the countdown)
    const naughtyNiceItem = vscode.window.createStatusBarItem(
        vscode.StatusBarAlignment.Right,
        99
    );
    naughtyNiceItem.command = 'workbench.actions.view.problems';

    const updateNaughtyNice = () => {
        let errors = 0;
        for (const [, diagnostics] of vscode.languages.getDiagnostics()) {
            for (const diag of diagnostics) {
                if (diag.severity === vscode.DiagnosticSeverity.Error) {
                    errors++;
                }
            }
        }

        if (errors === 0) {
            naughtyNiceItem.text = '🎅 Nice';
            naughtyNiceItem.tooltip = '0 errors! You are on the Nice List.';
        } else {
            const label = errors === 1 ? 'error' : 'errors';
            naughtyNiceItem.text = '😈 Naughty';
            naughtyNiceItem.tooltip = `${errors} ${label} found! Click to open Problems.`;
        }
        naughtyNiceItem.show();
    };

    updateNaughtyNice();

    // Register Command Palette actions (Ctrl + Shift + P)
    context.subscriptions.push(
        naughtyNiceItem,
        vscode.languages.onDidChangeDiagnostics(() => updateNaughtyNice()),
        vscode.commands.registerCommand('christmasTree.toggleSnow', () => {
            provider.toggleSnow();
        }),
        vscode.commands.registerCommand('christmasTree.resetTree', () => {
            provider.resetTree();
        })
    );
}

async function initGit(context, provider) {
    const gitExtension = vscode.extensions.getExtension('vscode.git');
    if (!gitExtension) return;

    if (!gitExtension.isActive) {
        await gitExtension.activate();
    }

    const git = gitExtension.exports.getAPI(1);
    provider.setGitApi(git);

    const watchRepo = (repo) => {
        context.subscriptions.push(
            repo.state.onDidChange(() => {
                provider.updateGitGifts();
            })
        );
    };

    git.repositories.forEach(watchRepo);

    context.subscriptions.push(
        git.onDidOpenRepository((repo) => {
            watchRepo(repo);
            provider.updateGitGifts();
        })
    );

    context.subscriptions.push(
        git.onDidCloseRepository(() => {
            provider.updateGitGifts();
        })
    );

    provider.updateGitGifts();
}

function initGutterDecorations(context) {
    const giftSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">
        <rect x="2" y="6" width="12" height="8" rx="1.5" fill="#e63946"/>
        <rect x="7" y="6" width="2" height="8" fill="#ffd166"/>
        <rect x="2" y="9" width="12" height="2" fill="#ffd166"/>
        <path d="M8 6 C6 3, 3 4, 5 6 M8 6 C10 3, 13 4, 11 6" fill="none" stroke="#ffd166" stroke-width="1.5" stroke-linecap="round"/>
    </svg>`;

    const snowSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" stroke="#38bdf8" stroke-width="1.5" stroke-linecap="round">
        <line x1="8" y1="1.5" x2="8" y2="14.5"/>
        <line x1="2.4" y1="4.75" x2="13.6" y2="11.25"/>
        <line x1="13.6" y1="4.75" x2="2.4" y2="11.25"/>
        <circle cx="8" cy="8" r="1.5" fill="#e0f2fe" stroke="none"/>
    </svg>`;

    const todoDecorationType = vscode.window.createTextEditorDecorationType({
        gutterIconPath: vscode.Uri.parse(`data:image/svg+xml;utf8,${encodeURIComponent(giftSvg)}`),
        gutterIconSize: '80%'
    });

    const diagDecorationType = vscode.window.createTextEditorDecorationType({
        gutterIconPath: vscode.Uri.parse(`data:image/svg+xml;utf8,${encodeURIComponent(snowSvg)}`),
        gutterIconSize: '80%'
    });

    const updateEditorDecorations = (editor) => {
        if (!editor) return;

        const doc = editor.document;
        const diagLines = new Set();
        const diagRanges = [];
        const todoRanges = [];

        // 1. Find lines with errors or warnings
        const diagnostics = vscode.languages.getDiagnostics(doc.uri);
        for (const diag of diagnostics) {
            if (
                diag.severity === vscode.DiagnosticSeverity.Error ||
                diag.severity === vscode.DiagnosticSeverity.Warning
            ) {
                const line = diag.range.start.line;
                if (!diagLines.has(line) && line < doc.lineCount) {
                    diagLines.add(line);
                    diagRanges.push(new vscode.Range(line, 0, line, 0));
                }
            }
        }

        // 2. Find lines with TODO comments (skip lines that already have a snowflake)
        const todoRegex = /(?:\/\/|#|\/\*|<!--)\s*TODO\b/i;
        for (let line = 0; line < doc.lineCount; line++) {
            if (diagLines.has(line)) continue;
            if (todoRegex.test(doc.lineAt(line).text)) {
                todoRanges.push(new vscode.Range(line, 0, line, 0));
            }
        }

        editor.setDecorations(diagDecorationType, diagRanges);
        editor.setDecorations(todoDecorationType, todoRanges);
    };

    const updateAllVisibleEditors = () => {
        vscode.window.visibleTextEditors.forEach(updateEditorDecorations);
    };

    // Update when switching tabs, typing, or when diagnostics change
    context.subscriptions.push(
        todoDecorationType,
        diagDecorationType,
        vscode.window.onDidChangeActiveTextEditor((editor) => updateEditorDecorations(editor)),
        vscode.workspace.onDidChangeTextDocument((event) => {
            vscode.window.visibleTextEditors.forEach((editor) => {
                if (editor.document === event.document) {
                    updateEditorDecorations(editor);
                }
            });
        }),
        vscode.languages.onDidChangeDiagnostics(() => updateAllVisibleEditors())
    );

    updateAllVisibleEditors();
}

class ChristmasTreeViewProvider {
    constructor(context) {
        this._context = context;
        this._view = null;
        this._git = null;
    }

    setGitApi(git) {
        this._git = git;
    }

	toggleSnow() {
        const nextSnow = !this._context.globalState.get('snow', false);
        this._context.globalState.update('snow', nextSnow);
        if (this._view) {
            this._view.webview.postMessage({ type: 'setSnow', snow: nextSnow });
        }
    }

    resetTree() {
        this._context.globalState.update('decorations', []);
        this._context.globalState.update('diagPositions', {});
        if (this._view) {
            this._view.webview.postMessage({ type: 'resetTree' });
        }
    }

    resolveWebviewView(webviewView) {
        this._view = webviewView;

        webviewView.webview.options = {
            enableScripts: true
        };

        const state = {
            decorations: this._context.globalState.get('decorations', []),
            diagPositions: this._context.globalState.get('diagPositions', {}),
            theme: this._context.globalState.get('theme', 'classic'),
            snow: this._context.globalState.get('snow', false)
        };

        webviewView.webview.html = this._getHtml(state);

        webviewView.webview.onDidReceiveMessage(async (message) => {
            switch (message.type) {
                case 'save':
                    this._context.globalState.update('decorations', message.decorations);
                    break;
                case 'saveDiagPositions':
                    this._context.globalState.update('diagPositions', message.diagPositions);
                    break;
                case 'savePrefs':
                    this._context.globalState.update('theme', message.theme);
                    this._context.globalState.update('snow', message.snow);
                    break;
                case 'openDiagnostic':
                    await this._openDiagnostic(message.uri, message.line, message.character);
                    break;
                case 'ready':
                    this.updateDiagnostics();
                    this.updateGitGifts();
                    break;
            }
        });

        this.updateDiagnostics();
        this.updateGitGifts();
    }

    async _openDiagnostic(uriString, line, character) {
        try {
            const uri = vscode.Uri.parse(uriString);
            const doc = await vscode.workspace.openTextDocument(uri);
            const pos = new vscode.Position(line, character);
            await vscode.window.showTextDocument(doc, {
                selection: new vscode.Range(pos, pos)
            });
        } catch (err) {
            vscode.window.showErrorMessage('Could not open file for this diagnostic.');
        }
    }

    updateGitGifts() {
        if (!this._view) return;

        let unpushedCommits = 0;
        let hasRepo = false;

        if (this._git && this._git.repositories.length > 0) {
            hasRepo = true;
            for (const repo of this._git.repositories) {
                const ahead = repo.state.HEAD?.ahead || 0;
                unpushedCommits += ahead;
            }
        }

        this._view.webview.postMessage({
            type: 'git',
            unpushedCommits,
            hasRepo
        });
    }

    updateDiagnostics() {
        if (!this._view) return;

        let errors = 0;
        let warnings = 0;
        const errorItems = [];
        const warningItems = [];

        const allDiagnostics = vscode.languages.getDiagnostics();
        for (const [uri, diagnostics] of allDiagnostics) {
            for (const diag of diagnostics) {
                if (diag.severity === vscode.DiagnosticSeverity.Error) {
                    errors++;
                    if (errorItems.length < 14) {
                        errorItems.push({
                            kind: 'error',
                            message: diag.message,
                            uri: uri.toString(),
                            line: diag.range.start.line,
                            character: diag.range.start.character
                        });
                    }
                } else if (diag.severity === vscode.DiagnosticSeverity.Warning) {
                    warnings++;
                    if (warningItems.length < 14) {
                        warningItems.push({
                            kind: 'warning',
                            message: diag.message,
                            uri: uri.toString(),
                            line: diag.range.start.line,
                            character: diag.range.start.character
                        });
                    }
                }
            }
        }

        const items = [...errorItems, ...warningItems].slice(0, 14);

        this._view.webview.postMessage({
            type: 'diagnostics',
            errors,
            warnings,
            items
        });
    }

    _getHtml(state) {
        const initialState = JSON.stringify(state);

        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <style>
        body {
            padding: 10px;
            margin: 0;
            display: flex;
            flex-direction: column;
            align-items: center;
            font-family: var(--vscode-font-family);
            color: var(--vscode-foreground);
            user-select: none;
            position: relative;
            overflow-x: hidden;
            min-height: 100vh;
            box-sizing: border-box;
        }
        #snowCanvas {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            z-index: 0;
        }
        .content {
            position: relative;
            z-index: 1;
            display: flex;
            flex-direction: column;
            align-items: center;
            width: 100%;
        }

        /* Organized Toolbar */
        .toolbar {
            width: 100%;
            max-width: 260px;
            display: flex;
            flex-direction: column;
            gap: 8px;
            margin-bottom: 10px;
            padding: 8px;
            border-radius: 10px;
            background: var(--vscode-editor-background);
            border: 1px solid var(--vscode-widget-border);
            box-sizing: border-box;
        }
        .control-group {
            display: flex;
            flex-direction: column;
            gap: 4px;
        }
        .group-label {
            font-size: 10px;
            text-transform: uppercase;
            letter-spacing: 0.6px;
            opacity: 0.65;
            font-weight: 600;
        }
        .btn-row {
            display: flex;
            flex-wrap: wrap;
            gap: 5px;
            align-items: center;
        }
        button {
            background: var(--vscode-button-secondaryBackground);
            color: var(--vscode-button-secondaryForeground);
            border: 2px solid transparent;
            border-radius: 7px;
            cursor: pointer;
            font-family: inherit;
            transition: transform 0.1s, background 0.15s;
        }
        button:hover {
            transform: scale(1.05);
        }
        button.active {
            border-color: var(--vscode-focusBorder);
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
        }
        .color-btn {
            width: 28px;
            height: 28px;
            padding: 0;
            border-radius: 50%;
            font-size: 13px;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .action-btn {
            padding: 4px 8px;
            font-size: 11px;
            font-weight: 500;
            flex: 1;
            white-space: nowrap;
            text-align: center;
        }
        .danger-btn:hover {
            background: #991b1b;
            color: #ffffff;
        }

        svg {
            width: 100%;
            max-width: 260px;
            height: auto;
            cursor: crosshair;
            filter: drop-shadow(0 6px 10px rgba(0, 0, 0, 0.35));
            touch-action: none;
        }
        .draggable {
            cursor: grab;
        }
        .draggable.dragging {
            cursor: grabbing;
        }
        .status-bar {
            display: flex;
            gap: 10px;
            font-size: 12px;
            margin-top: 6px;
            padding: 5px 10px;
            border-radius: 12px;
            background: var(--vscode-editor-background);
            border: 1px solid var(--vscode-widget-border);
        }
        .status-ok { color: #4ade80; font-weight: bold; }
        .status-warn { color: #facc15; font-weight: bold; }
        .status-err { color: #f87171; font-weight: bold; }
        .status-party {
            font-weight: bold;
            background: linear-gradient(90deg, #f43f5e, #facc15, #4ade80, #38bdf8, #c084fc);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        .gift-info {
            font-size: 11px;
            opacity: 0.85;
            margin-top: 5px;
            text-align: center;
        }
        .hint {
            font-size: 11px;
            opacity: 0.65;
            margin-top: 6px;
            text-align: center;
            line-height: 1.4;
        }

        /* Blinking lights */
        @keyframes blink {
            0%, 100% { opacity: 1; filter: drop-shadow(0 0 5px currentColor); }
            50% { opacity: 0.3; filter: none; }
        }
        .light-bulb {
            animation: blink 1.4s infinite ease-in-out;
        }
        .light-bulb:nth-child(odd) {
            animation-delay: 0.7s;
        }

        /* Party mode rainbow animation */
        @keyframes partyRainbow {
            0%   { fill: #ff0055; color: #ff0055; filter: drop-shadow(0 0 6px #ff0055); }
            25%  { fill: #ffdd00; color: #ffdd00; filter: drop-shadow(0 0 6px #ffdd00); }
            50%  { fill: #00ff88; color: #00ff88; filter: drop-shadow(0 0 6px #00ff88); }
            75%  { fill: #00d4ff; color: #00d4ff; filter: drop-shadow(0 0 6px #00d4ff); }
            100% { fill: #c026d3; color: #c026d3; filter: drop-shadow(0 0 6px #c026d3); }
        }
        .party-mode .light-bulb {
            animation: partyRainbow 0.5s infinite linear !important;
        }
        .party-mode .light-bulb:nth-child(2n) { animation-delay: 0.1s !important; }
        .party-mode .light-bulb:nth-child(3n) { animation-delay: 0.25s !important; }

        /* Cyberpunk tree glow */
        svg.theme-cyberpunk .foliage {
            stroke: #00f5d4;
            stroke-width: 1.4;
            filter: drop-shadow(0 0 4px #00f5d4);
        }
        svg.theme-cyberpunk #topStar {
            fill: #ff00ff;
            stroke: #00f5d4;
            filter: drop-shadow(0 0 6px #ff00ff);
        }
    </style>
</head>
<body>
    <canvas id="snowCanvas"></canvas>

    <div class="content">
        <div class="toolbar">
            <div class="control-group">
                <span class="group-label">Ornaments</span>
                <div class="btn-row">
                    <button class="color-btn active" data-color="red" title="Red ornament">🔴</button>
                    <button class="color-btn" data-color="gold" title="Gold ornament">🟡</button>
                    <button class="color-btn" data-color="blue" title="Blue ornament">🔵</button>
                    <button class="color-btn" data-color="purple" title="Purple ornament">🟣</button>
                    <button class="color-btn" data-color="silver" title="Silver ornament">⚪</button>
                </div>
            </div>

            <div class="control-group">
                <span class="group-label">Scene</span>
                <div class="btn-row">
                    <button class="action-btn" id="themeBtn" title="Switch tree theme">🌲 Classic</button>
                    <button class="action-btn" id="snowBtn" title="Toggle snow">❄️ Snow</button>
                    <button class="action-btn danger-btn" id="clearBtn" title="Clear your ornaments">🗑️ Clear</button>
                </div>
            </div>
        </div>

        <svg id="tree" viewBox="0 0 220 295">
            <defs>
                <!-- Classic theme gradients -->
                <linearGradient id="classic-dark" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#1b5e20"/>
                    <stop offset="100%" stop-color="#0d3b14"/>
                </linearGradient>
                <linearGradient id="classic-mid" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#2e7d32"/>
                    <stop offset="100%" stop-color="#164a1b"/>
                </linearGradient>
                <linearGradient id="classic-light" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#388e3c"/>
                    <stop offset="100%" stop-color="#1b5e20"/>
                </linearGradient>

                <!-- Snowy theme gradients -->
                <linearGradient id="snowy-dark" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#94a3b8"/>
                    <stop offset="100%" stop-color="#475569"/>
                </linearGradient>
                <linearGradient id="snowy-mid" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#cbd5e1"/>
                    <stop offset="100%" stop-color="#64748b"/>
                </linearGradient>
                <linearGradient id="snowy-light" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#f8fafc"/>
                    <stop offset="100%" stop-color="#94a3b8"/>
                </linearGradient>

                <!-- Cyberpunk theme gradients -->
                <linearGradient id="cyberpunk-dark" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#2e1065"/>
                    <stop offset="100%" stop-color="#0f0728"/>
                </linearGradient>
                <linearGradient id="cyberpunk-mid" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#4c1d95"/>
                    <stop offset="100%" stop-color="#1e1b4b"/>
                </linearGradient>
                <linearGradient id="cyberpunk-light" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="#6d28d9"/>
                    <stop offset="100%" stop-color="#312e81"/>
                </linearGradient>

                <!-- 3D Ornaments -->
                <radialGradient id="ball-red" cx="35%" cy="30%" r="65%">
                    <stop offset="0%" stop-color="#ff8fa3"/>
                    <stop offset="45%" stop-color="#e63946"/>
                    <stop offset="100%" stop-color="#780000"/>
                </radialGradient>
                <radialGradient id="ball-gold" cx="35%" cy="30%" r="65%">
                    <stop offset="0%" stop-color="#fff3b0"/>
                    <stop offset="45%" stop-color="#ffb703"/>
                    <stop offset="100%" stop-color="#9e5b00"/>
                </radialGradient>
                <radialGradient id="ball-blue" cx="35%" cy="30%" r="65%">
                    <stop offset="0%" stop-color="#90e0ef"/>
                    <stop offset="45%" stop-color="#0077b6"/>
                    <stop offset="100%" stop-color="#03045e"/>
                </radialGradient>
                <radialGradient id="ball-purple" cx="35%" cy="30%" r="65%">
                    <stop offset="0%" stop-color="#e0aaff"/>
                    <stop offset="45%" stop-color="#7b2cbf"/>
                    <stop offset="100%" stop-color="#3c096c"/>
                </radialGradient>
                <radialGradient id="ball-silver" cx="35%" cy="30%" r="65%">
                    <stop offset="0%" stop-color="#ffffff"/>
                    <stop offset="50%" stop-color="#cbd5e1"/>
                    <stop offset="100%" stop-color="#475569"/>
                </radialGradient>
            </defs>

            <!-- Trunk -->
            <rect id="trunk" x="94" y="230" width="32" height="48" rx="4" fill="#5c3a21" />
            <rect x="94" y="230" width="10" height="48" rx="2" fill="#ffffff" opacity="0.15" />

            <!-- Layered foliage -->
            <path id="layer1" class="foliage" d="M110,150 L20,238 Q65,226 110,238 Q155,226 200,238 Z" />
            <path id="layer2" class="foliage" d="M110,105 L32,190 Q71,179 110,190 Q149,179 188,190 Z" />
            <path id="layer3" class="foliage" d="M110,65 L48,142 Q79,132 110,142 Q141,132 172,142 Z" />
            <path id="layer4" class="foliage" d="M110,32 L68,95 Q89,87 110,95 Q131,87 152,95 Z" />

            <!-- Light strings -->
            <path d="M78,86 Q110,100 142,86" fill="none" stroke="#1f2937" stroke-width="1.5" opacity="0.6"/>
            <path d="M58,132 Q110,150 162,132" fill="none" stroke="#1f2937" stroke-width="1.5" opacity="0.6"/>
            <path d="M44,180 Q110,202 176,180" fill="none" stroke="#1f2937" stroke-width="1.5" opacity="0.6"/>
            <path d="M32,226 Q110,248 188,226" fill="none" stroke="#1f2937" stroke-width="1.5" opacity="0.6"/>

            <!-- Top star -->
            <polygon id="topStar" points="110,8 115,21 129,21 118,29 122,42 110,34 98,42 102,29 91,21 105,21"
                     fill="#ffd700" stroke="#f59e0b" stroke-width="1.5" />

            <!-- Dynamic groups -->
            <g id="gifts"></g>
            <g id="lights"></g>
            <g id="user-ornaments"></g>
            <g id="diag-ornaments"></g>
        </svg>

        <div class="status-bar" id="statusBar">
            <span class="status-ok">✔ All clean</span>
        </div>
        <div class="gift-info" id="giftInfo"></div>

        <div class="hint">
            Click tree to add • Drag any ornament to move<br>
            Double-click / right-click yours to remove • Click errors to jump to code
        </div>
    </div>

    <script>
        const vscode = acquireVsCodeApi();
        const initialState = ${initialState};

        const svg = document.getElementById('tree');
        const lightsGroup = document.getElementById('lights');
        const userOrnamentsGroup = document.getElementById('user-ornaments');
        const diagOrnamentsGroup = document.getElementById('diag-ornaments');
        const giftsGroup = document.getElementById('gifts');
        const statusBar = document.getElementById('statusBar');
        const giftInfo = document.getElementById('giftInfo');
        const colorButtons = document.querySelectorAll('.color-btn');
        const snowBtn = document.getElementById('snowBtn');
        const themeBtn = document.getElementById('themeBtn');
        const clearBtn = document.getElementById('clearBtn');

        let decorations = initialState.decorations || [];
        let diagPositions = initialState.diagPositions || {};
        let currentTheme = initialState.theme || 'classic';
        let snowEnabled = Boolean(initialState.snow);
        let selectedColor = 'red';

        let gitState = { unpushedCommits: 0, hasRepo: false };
        let diagState = { errors: 0, warnings: 0, items: [] };
        let prevErrors = null;
        let partyTimer = null;

        let dragState = null;
        let suppressNextClick = false;

        const themes = ['classic', 'snowy', 'cyberpunk'];
        const themeLabels = {
            classic: '🌲 Classic',
            snowy: '⛄ Snowy',
            cyberpunk: '⚡ Cyber'
        };

        const lightCoords = [
            {x: 84, y: 89}, {x: 101, y: 94}, {x: 119, y: 94}, {x: 136, y: 89},
            {x: 68, y: 136}, {x: 89, y: 141}, {x: 110, y: 143}, {x: 131, y: 141}, {x: 152, y: 136},
            {x: 56, y: 185}, {x: 78, y: 191}, {x: 100, y: 194}, {x: 120, y: 194}, {x: 142, y: 191}, {x: 164, y: 185},
            {x: 46, y: 230}, {x: 72, y: 236}, {x: 98, y: 239}, {x: 122, y: 239}, {x: 148, y: 236}, {x: 174, y: 230}
        ];

        const diagSlots = [
            {x: 110, y: 72}, {x: 92, y: 114}, {x: 128, y: 114},
            {x: 76, y: 160}, {x: 110, y: 164}, {x: 144, y: 160},
            {x: 64, y: 208}, {x: 95, y: 212}, {x: 125, y: 212}, {x: 156, y: 208},
            {x: 110, y: 118}, {x: 88, y: 162}, {x: 132, y: 162}, {x: 110, y: 214}
        ];

        const giftSpecs = [
            { x: 64, y: 256, w: 24, h: 22, box: '#e63946', ribbon: '#ffd166' },
            { x: 132, y: 258, w: 26, h: 20, box: '#2a9d8f', ribbon: '#f4a261' },
            { x: 38, y: 262, w: 22, h: 18, box: '#4361ee', ribbon: '#f72585' },
            { x: 160, y: 260, w: 22, h: 20, box: '#9b5de5', ribbon: '#fee440' },
            { x: 84, y: 264, w: 20, h: 16, box: '#f77f00', ribbon: '#ffffff' },
            { x: 114, y: 265, w: 20, h: 15, box: '#06d6a0', ribbon: '#ef476f' }
        ];

        function clientToSvg(clientX, clientY) {
            const pt = svg.createSVGPoint();
            pt.x = clientX;
            pt.y = clientY;
            const svgP = pt.matrixTransform(svg.getScreenCTM().inverse());
            return {
                x: Math.max(12, Math.min(208, Math.round(svgP.x))),
                y: Math.max(12, Math.min(282, Math.round(svgP.y)))
            };
        }

        function createSvgEl(tag, attrs) {
            const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
            for (const [k, v] of Object.entries(attrs)) {
                el.setAttribute(k, v);
            }
            return el;
        }

        // --- Theme ---
        function applyTheme() {
            svg.classList.remove('theme-classic', 'theme-snowy', 'theme-cyberpunk');
            svg.classList.add('theme-' + currentTheme);
            document.getElementById('layer1').setAttribute('fill', \`url(#\${currentTheme}-dark)\`);
            document.getElementById('layer2').setAttribute('fill', \`url(#\${currentTheme}-mid)\`);
            document.getElementById('layer3').setAttribute('fill', \`url(#\${currentTheme}-light)\`);
            document.getElementById('layer4').setAttribute('fill', \`url(#\${currentTheme}-light)\`);
            document.getElementById('trunk').setAttribute(
                'fill',
                currentTheme === 'cyberpunk' ? '#3b0764' : currentTheme === 'snowy' ? '#64748b' : '#5c3a21'
            );
            themeBtn.textContent = themeLabels[currentTheme];
        }

        themeBtn.addEventListener('click', () => {
            const nextIdx = (themes.indexOf(currentTheme) + 1) % themes.length;
            currentTheme = themes[nextIdx];
            applyTheme();
            vscode.postMessage({ type: 'savePrefs', theme: currentTheme, snow: snowEnabled });
        });

        // --- Snow Animation ---
        const canvas = document.getElementById('snowCanvas');
        const ctx = canvas.getContext('2d');
        let flakes = [];
        let snowAnimId = null;

        function resizeCanvas() {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        }
        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();

        function initFlakes() {
            flakes = Array.from({ length: 45 }, () => ({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                r: Math.random() * 2.2 + 1,
                speed: Math.random() * 0.8 + 0.4,
                drift: Math.random() * 0.6 - 0.3
            }));
        }

        function drawSnow() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            if (!snowEnabled) return;

            ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
            ctx.beginPath();
            for (const f of flakes) {
                ctx.moveTo(f.x, f.y);
                ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                f.y += f.speed;
                f.x += f.drift;
                if (f.y > canvas.height) { f.y = -4; f.x = Math.random() * canvas.width; }
                if (f.x > canvas.width) f.x = 0;
                if (f.x < 0) f.x = canvas.width;
            }
            ctx.fill();
            snowAnimId = requestAnimationFrame(drawSnow);
        }

        function updateSnow() {
            snowBtn.classList.toggle('active', snowEnabled);
            if (snowAnimId) cancelAnimationFrame(snowAnimId);
            if (snowEnabled) {
                if (flakes.length === 0) initFlakes();
                drawSnow();
            } else {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
            }
        }

        snowBtn.addEventListener('click', () => {
            snowEnabled = !snowEnabled;
            updateSnow();
            vscode.postMessage({ type: 'savePrefs', theme: currentTheme, snow: snowEnabled });
        });

        // --- Controls ---
        colorButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                colorButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                selectedColor = btn.dataset.color;
            });
        });

        clearBtn.addEventListener('click', () => {
            decorations = [];
            saveAndRenderUser();
        });

        // --- Drag & Drop (User + Diagnostic ornaments) ---
        svg.addEventListener('pointerdown', (e) => {
            if (e.button !== 0) return;

            const diagEl = e.target.closest('.diag-ornament');
            if (diagEl) {
                e.preventDefault();
                dragState = {
                    type: 'diag',
                    el: diagEl,
                    index: Number(diagEl.dataset.diagIndex),
                    startX: e.clientX,
                    startY: e.clientY,
                    moved: false
                };
                diagEl.classList.add('dragging');
                return;
            }

            const userEl = e.target.closest('.user-ornament');
            if (userEl) {
                e.preventDefault();
                dragState = {
                    type: 'user',
                    el: userEl,
                    index: Number(userEl.dataset.index),
                    startX: e.clientX,
                    startY: e.clientY,
                    moved: false
                };
                userEl.classList.add('dragging');
            }
        });

        window.addEventListener('pointermove', (e) => {
            if (!dragState) return;

            const dx = Math.abs(e.clientX - dragState.startX);
            const dy = Math.abs(e.clientY - dragState.startY);
            if (dx > 3 || dy > 3) {
                dragState.moved = true;
            }
            if (!dragState.moved) return;

            const pos = clientToSvg(e.clientX, e.clientY);
            dragState.el.setAttribute('transform', \`translate(\${pos.x}, \${pos.y})\`);

            if (dragState.type === 'diag') {
                diagPositions[dragState.index] = pos;
            } else {
                decorations[dragState.index].x = pos.x;
                decorations[dragState.index].y = pos.y;
            }
        });

        window.addEventListener('pointerup', () => {
            if (!dragState) return;

            dragState.el.classList.remove('dragging');
            const finished = dragState;
            dragState = null;

            if (finished.moved) {
                suppressNextClick = true;
                setTimeout(() => { suppressNextClick = false; }, 60);

                if (finished.type === 'diag') {
                    vscode.postMessage({ type: 'saveDiagPositions', diagPositions });
                } else {
                    vscode.postMessage({ type: 'save', decorations });
                }
            } else if (finished.type === 'diag') {
                const item = diagState.items[finished.index];
                if (item) {
                    vscode.postMessage({
                        type: 'openDiagnostic',
                        uri: item.uri,
                        line: item.line,
                        character: item.character
                    });
                }
            }
        });

        function removeUserOrnament(e) {
            const userEl = e.target.closest('.user-ornament');
            if (!userEl) return;
            e.preventDefault();
            const index = Number(userEl.dataset.index);
            decorations.splice(index, 1);
            saveAndRenderUser();
        }
        svg.addEventListener('dblclick', removeUserOrnament);
        svg.addEventListener('contextmenu', removeUserOrnament);

        svg.addEventListener('click', (e) => {
            if (suppressNextClick || e.target.closest('.draggable')) return;

            const pos = clientToSvg(e.clientX, e.clientY);
            decorations.push({ x: pos.x, y: pos.y, color: selectedColor });
            saveAndRenderUser();
        });

        // --- Messages from VS Code ---
        window.addEventListener('message', (event) => {
            const msg = event.data;
            if (msg.type === 'diagnostics') {
                if (prevErrors !== null && prevErrors > 0 && msg.errors === 0) {
                    triggerPartyMode();
                }
                prevErrors = msg.errors;
                diagState = { errors: msg.errors, warnings: msg.warnings, items: msg.items || [] };
                renderDiagnostics();
            } else if (msg.type === 'git') {
                gitState = { unpushedCommits: msg.unpushedCommits, hasRepo: msg.hasRepo };
                renderGifts();
            }else if (msg.type === 'setSnow') {
                snowEnabled = Boolean(msg.snow);
                updateSnow();
            } else if (msg.type === 'resetTree') {
                decorations = [];
                diagPositions = {};
                renderUserOrnaments();
                renderDiagnostics();
            }
        });

        function triggerPartyMode() {
            lightsGroup.classList.add('party-mode');
            statusBar.innerHTML = '<span class="status-party">🎉 Bug squashed! Party mode!</span>';
            if (partyTimer) clearTimeout(partyTimer);
            partyTimer = setTimeout(() => {
                lightsGroup.classList.remove('party-mode');
                renderStatusBar();
            }, 4000);
        }

        function saveAndRenderUser() {
            vscode.postMessage({ type: 'save', decorations });
            renderUserOrnaments();
        }

        function renderUserOrnaments() {
            userOrnamentsGroup.innerHTML = '';
            decorations.forEach((d, index) => {
                const g = createSvgEl('g', {
                    class: 'draggable user-ornament',
                    'data-index': index,
                    transform: \`translate(\${d.x}, \${d.y})\`
                });

                g.appendChild(createSvgEl('rect', {
                    x: -2.5, y: -10, width: 5, height: 3.5, rx: 1, fill: '#eab308'
                }));

                const fillId = ['red', 'gold', 'blue', 'purple', 'silver'].includes(d.color)
                    ? \`url(#ball-\${d.color})\`
                    : 'url(#ball-red)';

                g.appendChild(createSvgEl('circle', {
                    cx: 0, cy: 0, r: 8, fill: fillId
                }));

                g.appendChild(createSvgEl('ellipse', {
                    cx: -2.5, cy: -3, rx: 2.2, ry: 1.3,
                    fill: '#ffffff', opacity: '0.65',
                    transform: 'rotate(-25 -2.5 -3)'
                }));

                userOrnamentsGroup.appendChild(g);
            });
        }

        function renderGifts() {
            const giftCount = Math.min(giftSpecs.length, gitState.unpushedCommits);
            giftsGroup.innerHTML = '';

            for (let i = 0; i < giftCount; i++) {
                const gs = giftSpecs[i];
                const g = createSvgEl('g', {});

                g.appendChild(createSvgEl('rect', {
                    x: gs.x, y: gs.y, width: gs.w, height: gs.h, rx: 2,
                    fill: gs.box, stroke: '#00000044', 'stroke-width': 1
                }));
                g.appendChild(createSvgEl('rect', {
                    x: gs.x + gs.w / 2 - 2, y: gs.y, width: 4, height: gs.h, fill: gs.ribbon
                }));
                g.appendChild(createSvgEl('rect', {
                    x: gs.x, y: gs.y + gs.h / 2 - 2, width: gs.w, height: 4, fill: gs.ribbon
                }));
                g.appendChild(createSvgEl('circle', {
                    cx: gs.x + gs.w / 2 - 3, cy: gs.y - 1.5, r: 2.5, fill: gs.ribbon
                }));
                g.appendChild(createSvgEl('circle', {
                    cx: gs.x + gs.w / 2 + 3, cy: gs.y - 1.5, r: 2.5, fill: gs.ribbon
                }));

                giftsGroup.appendChild(g);
            }

            if (!gitState.hasRepo) {
                giftInfo.textContent = '🎁 Open a Git repo to wrap gifts on commit';
            } else if (gitState.unpushedCommits === 0) {
                giftInfo.textContent = '🎁 0 gifts • Commit to wrap a gift!';
            } else {
                const label = gitState.unpushedCommits === 1 ? 'commit' : 'commits';
                giftInfo.textContent = \`🎁 \${gitState.unpushedCommits} unpushed \${label} • Push to deliver!\`;
            }
        }

        function renderStatusBar() {
            const { errors, warnings } = diagState;
            if (errors === 0 && warnings === 0) {
                statusBar.innerHTML = '<span class="status-ok">✔ All clean</span>';
            } else {
                const errLabel = errors === 1 ? 'Error' : 'Errors';
                const warnLabel = warnings === 1 ? 'Warning' : 'Warnings';
                statusBar.innerHTML = \`
                    <span class="status-err">✕ \${errors} \${errLabel}</span>
                    <span class="status-warn">⚠ \${warnings} \${warnLabel}</span>
                \`;
            }
        }

        function renderDiagnostics() {
            const { errors, warnings, items } = diagState;

            let lightColor = '#4ade80';
            if (errors > 0) {
                lightColor = '#ef4444';
            } else if (warnings > 0) {
                lightColor = '#facc15';
            }

            lightsGroup.innerHTML = '';
            lightCoords.forEach((pos) => {
                const bulb = createSvgEl('circle', {
                    cx: pos.x,
                    cy: pos.y,
                    r: 3.6,
                    fill: lightColor,
                    class: 'light-bulb',
                    style: \`color: \${lightColor};\`
                });
                lightsGroup.appendChild(bulb);
            });

            diagOrnamentsGroup.innerHTML = '';
            items.forEach((item, i) => {
                const pos = diagPositions[i] || diagSlots[i];
                const isErr = item.kind === 'error';
                const g = createSvgEl('g', {
                    class: 'draggable diag-ornament',
                    'data-diag-index': i,
                    transform: \`translate(\${pos.x}, \${pos.y})\`
                });

                const titleEl = createSvgEl('title', {});
                titleEl.textContent = \`[\${isErr ? 'Error' : 'Warning'} - Line \${item.line + 1}] \${item.message}\`;
                g.appendChild(titleEl);

                g.appendChild(createSvgEl('circle', {
                    cx: 0, cy: 0, r: 9,
                    fill: isErr ? '#dc2626' : '#eab308',
                    stroke: '#ffffff', 'stroke-width': 1.5
                }));

                const sym = createSvgEl('text', {
                    x: 0, y: 4,
                    'text-anchor': 'middle',
                    'font-size': '11',
                    'font-weight': 'bold',
                    fill: isErr ? '#ffffff' : '#1f2937'
                });
                sym.textContent = isErr ? '✕' : '!';
                g.appendChild(sym);

                diagOrnamentsGroup.appendChild(g);
            });

            if (!lightsGroup.classList.contains('party-mode')) {
                renderStatusBar();
            }
        }

        applyTheme();
        updateSnow();
        renderUserOrnaments();
        renderGifts();
        renderDiagnostics();
        vscode.postMessage({ type: 'ready' });
    </script>
</body>
</html>`;
    }
}

function deactivate() {}

module.exports = {
    activate,
    deactivate
};