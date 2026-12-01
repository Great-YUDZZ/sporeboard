import * as vscode from "vscode";
export interface IdeBoardSummary {
    id: string;
    title: string;
    updatedAt: number;
}
export declare class BoardTreeItem extends vscode.TreeItem {
    readonly board: IdeBoardSummary;
    constructor(board: IdeBoardSummary);
}
export declare class ColonyTreeProvider implements vscode.TreeDataProvider<BoardTreeItem> {
    private readonly secrets;
    private readonly emitter;
    readonly onDidChangeTreeData: vscode.Event<void | BoardTreeItem | undefined>;
    constructor(secrets: vscode.SecretStorage);
    refresh(): void;
    getTreeItem(element: BoardTreeItem): vscode.TreeItem;
    getChildren(): Promise<BoardTreeItem[]>;
}
//# sourceMappingURL=ColonyTreeProvider.d.ts.map