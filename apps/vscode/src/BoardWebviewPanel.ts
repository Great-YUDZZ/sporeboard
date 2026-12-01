import * as crypto from "node:crypto";
import * as vscode from "vscode";
import { APP_NAME } from "@sporeboard/shared";
import { buildDynamicWebviewCsp } from "./McpConfigGenerator.js";

export interface WebviewBoardConfig {
  serverUrl: string;
  token: string;
  boardId: string;
  boardTitle: string;
  userId: string;
  username: string;
  color: string;
}

export class BoardWebviewPanel {
  private static readonly panels = new Map<string, BoardWebviewPanel>();
  private readonly panel: vscode.WebviewPanel;
  private readonly disposables: vscode.Disposable[] = [];

  static openOrReveal(extensionUri: vscode.Uri, config: WebviewBoardConfig): BoardWebviewPanel {
    const existing = BoardWebviewPanel.panels.get(config.boardId);
    if (existing) {
      existing.panel.reveal(vscode.ViewColumn.Active);
      existing.triggerResync();
      return existing;
    }
    const created = new BoardWebviewPanel(extensionUri, config);
    BoardWebviewPanel.panels.set(config.boardId, created);
    return created;
  }

  private constructor(extensionUri: vscode.Uri, private readonly config: WebviewBoardConfig) {
    this.panel = vscode.window.createWebviewPanel(
      "sporeboard.board",
      `${APP_NAME}: ${config.boardTitle}`,
      vscode.ViewColumn.Active,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [vscode.Uri.joinPath(extensionUri, "dist")],
      },
    );

    this.panel.webview.html = this.buildHtml(extensionUri);

    // Re-sync otomatis setiap kali tab webview kembali aktif agar editan tidak tertinggal.
    this.panel.onDidChangeViewState(
      (e) => {
        if (e.webviewPanel.visible) {
          this.triggerResync();
        }
      },
      null,
      this.disposables,
    );

    this.panel.onDidDispose(
      () => {
        BoardWebviewPanel.panels.delete(this.config.boardId);
        while (this.disposables.length > 0) {
          this.disposables.pop()?.dispose();
        }
      },
      null,
      this.disposables,
    );
  }

  triggerResync(): void {
    void this.panel.webview.postMessage({ type: "resync" });
  }

  private buildHtml(extensionUri: vscode.Uri): string {
    const webview = this.panel.webview;
    const nonce = crypto.randomBytes(16).toString("hex");
    const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, "dist", "webview.js"));
    const styleUri = webview.asWebviewUri(vscode.Uri.joinPath(extensionUri, "dist", "webview.css"));
    const csp = buildDynamicWebviewCsp(webview.cspSource, nonce, this.config.serverUrl);
    const theme =
      vscode.window.activeColorTheme.kind === vscode.ColorThemeKind.Light ? "light" : "dark";
    const bootPayload = JSON.stringify({ ...this.config, theme }).replace(/</g, "\\u003c");

    return `<!doctype html>
<html lang="id" data-theme="${theme}">
  <head>
    <meta charset="UTF-8" />
    <meta http-equiv="Content-Security-Policy" content="${csp}" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="stylesheet" href="${styleUri}" />
    <title>${APP_NAME}</title>
  </head>
  <body>
    <div id="root"></div>
    <script nonce="${nonce}">window.__SPOREBOARD_IDE_BOOT__ = ${bootPayload};</script>
    <script nonce="${nonce}" src="${scriptUri}"></script>
  </body>
</html>`;
  }
}
