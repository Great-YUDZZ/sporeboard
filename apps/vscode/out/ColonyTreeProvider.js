import * as vscode from "vscode";
export class BoardTreeItem extends vscode.TreeItem {
    board;
    constructor(board) {
        super(board.title, vscode.TreeItemCollapsibleState.None);
        this.board = board;
        this.tooltip = `Buka papan ${board.title}`;
        this.description = board.id.slice(0, 12);
        this.command = {
            command: "sporeboard.openBoard",
            title: "Buka Papan",
            arguments: [board],
        };
    }
}
export class ColonyTreeProvider {
    secrets;
    emitter = new vscode.EventEmitter();
    onDidChangeTreeData = this.emitter.event;
    constructor(secrets) {
        this.secrets = secrets;
    }
    refresh() {
        this.emitter.fire();
    }
    getTreeItem(element) {
        return element;
    }
    async getChildren() {
        const cfg = vscode.workspace.getConfiguration("sporeboard");
        const serverUrl = (cfg.get("serverUrl") ?? "").replace(/\/+$/, "");
        const colonyId = (cfg.get("colonyId") ?? "").trim();
        const token = await this.secrets.get("sporeboard.memberToken");
        if (!serverUrl || !colonyId || !token) {
            return [];
        }
        try {
            const resp = await fetch(`${serverUrl}/api/colonies/${encodeURIComponent(colonyId)}/boards`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!resp.ok) {
                return [];
            }
            const data = (await resp.json());
            return (data.active ?? []).map((b) => new BoardTreeItem(b));
        }
        catch {
            return [];
        }
    }
}
//# sourceMappingURL=ColonyTreeProvider.js.map