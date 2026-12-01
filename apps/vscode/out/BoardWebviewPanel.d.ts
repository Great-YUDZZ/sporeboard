import * as vscode from "vscode";
export interface WebviewBoardConfig {
    serverUrl: string;
    token: string;
    boardId: string;
    boardTitle: string;
    userId: string;
    username: string;
    color: string;
}
export declare class BoardWebviewPanel {
    private readonly config;
    private static readonly panels;
    private readonly panel;
    private readonly disposables;
    static openOrReveal(extensionUri: vscode.Uri, config: WebviewBoardConfig): BoardWebviewPanel;
    private constructor();
    triggerResync(): void;
    private buildHtml;
}
//# sourceMappingURL=BoardWebviewPanel.d.ts.map