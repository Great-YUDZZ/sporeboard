import * as vscode from "vscode";

export interface IdeBoardSummary {
  id: string;
  title: string;
  updatedAt: number;
}

export class BoardTreeItem extends vscode.TreeItem {
  constructor(public readonly board: IdeBoardSummary) {
    super(board.title, vscode.TreeItemCollapsibleState.None);
    this.tooltip = `Buka papan ${board.title}`;
    this.description = board.id.slice(0, 12);
    this.command = {
      command: "sporeboard.openBoard",
      title: "Buka Papan",
      arguments: [board],
    };
  }
}

export class ColonyTreeProvider implements vscode.TreeDataProvider<BoardTreeItem> {
  private readonly emitter = new vscode.EventEmitter<BoardTreeItem | undefined | void>();
  readonly onDidChangeTreeData = this.emitter.event;

  constructor(private readonly secrets: vscode.SecretStorage) {}

  refresh(): void {
    this.emitter.fire();
  }

  getTreeItem(element: BoardTreeItem): vscode.TreeItem {
    return element;
  }

  async getChildren(): Promise<BoardTreeItem[]> {
    const cfg = vscode.workspace.getConfiguration("sporeboard");
    const serverUrl = (cfg.get<string>("serverUrl") ?? "").replace(/\/+$/, "");
    const colonyId = (cfg.get<string>("colonyId") ?? "").trim();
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
      const data = (await resp.json()) as { active?: IdeBoardSummary[] };
      return (data.active ?? []).map((b) => new BoardTreeItem(b));
    } catch {
      return [];
    }
  }
}
