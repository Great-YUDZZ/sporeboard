import * as vscode from "vscode";
import { APP_NAME } from "@sporeboard/shared";
import { BoardWebviewPanel } from "./BoardWebviewPanel.js";
import { ColonyTreeProvider } from "./ColonyTreeProvider.js";
import { buildAntigravityMcpConfig, buildVsCodeMcpConfig } from "./McpConfigGenerator.js";
const SECRET_MEMBER_TOKEN = "sporeboard.memberToken";
const SECRET_AGENT_TOKEN = "sporeboard.agentToken";
export function activate(context) {
    const treeProvider = new ColonyTreeProvider(context.secrets);
    context.subscriptions.push(vscode.window.registerTreeDataProvider("sporeboard.boardsView", treeProvider));
    context.subscriptions.push(vscode.commands.registerCommand("sporeboard.refreshBoards", () => {
        treeProvider.refresh();
    }));
    context.subscriptions.push(vscode.commands.registerCommand("sporeboard.configureServer", async () => {
        const cfg = vscode.workspace.getConfiguration("sporeboard");
        const currentUrl = cfg.get("serverUrl") ?? "http://localhost:8080";
        const serverUrl = await vscode.window.showInputBox({
            prompt: `Masukkan alamat server ${APP_NAME} (misal http://localhost:8080)`,
            value: currentUrl,
        });
        if (!serverUrl)
            return;
        const colonyId = await vscode.window.showInputBox({
            prompt: "Masukkan ID koloni aktif",
            value: cfg.get("colonyId") ?? "",
        });
        const memberToken = await vscode.window.showInputBox({
            prompt: "Masukkan token anggota (disimpan aman di SecretStorage IDE)",
            password: true,
        });
        if (memberToken) {
            await context.secrets.store(SECRET_MEMBER_TOKEN, memberToken.trim());
        }
        const agentToken = await vscode.window.showInputBox({
            prompt: "Opsional: masukkan token AI Agent untuk generator config MCP",
            password: true,
        });
        if (agentToken) {
            await context.secrets.store(SECRET_AGENT_TOKEN, agentToken.trim());
        }
        await cfg.update("serverUrl", serverUrl.trim(), vscode.ConfigurationTarget.Global);
        if (colonyId !== undefined) {
            await cfg.update("colonyId", colonyId.trim(), vscode.ConfigurationTarget.Global);
        }
        treeProvider.refresh();
        void vscode.window.showInformationMessage(`Konfigurasi ${APP_NAME} disimpan aman.`);
    }));
    context.subscriptions.push(vscode.commands.registerCommand("sporeboard.openBoard", async (boardArg) => {
        const cfg = vscode.workspace.getConfiguration("sporeboard");
        const serverUrl = (cfg.get("serverUrl") ?? "http://localhost:8080").trim();
        const token = await context.secrets.get(SECRET_MEMBER_TOKEN);
        if (!token) {
            void vscode.window.showWarningMessage(`Token anggota belum diatur. Jalankan "${APP_NAME}: Configure Server & Token" terlebih dahulu.`);
            return;
        }
        let boardId = boardArg?.id;
        let boardTitle = boardArg?.title ?? "Papan Koloni";
        if (!boardId) {
            boardId = await vscode.window.showInputBox({
                prompt: "Masukkan Board ID yang ingin dibuka di tab IDE",
            });
        }
        if (!boardId)
            return;
        BoardWebviewPanel.openOrReveal(context.extensionUri, {
            serverUrl,
            token,
            boardId: boardId.trim(),
            boardTitle,
            userId: "ide_" + (cfg.get("username") ?? "dev").toLowerCase(),
            username: cfg.get("username") ?? "Developer",
            color: cfg.get("color") ?? "#26684E",
        });
    }));
    context.subscriptions.push(vscode.commands.registerCommand("sporeboard.copyMcpConfig", async () => {
        const cfg = vscode.workspace.getConfiguration("sporeboard");
        const serverUrl = (cfg.get("serverUrl") ?? "http://localhost:8080").trim();
        const agentToken = (await context.secrets.get(SECRET_AGENT_TOKEN)) ?? "<AGENT_TOKEN>";
        const pick = await vscode.window.showQuickPick([
            { label: "VS Code (.vscode/mcp.json)", target: "vscode" },
            { label: "Antigravity IDE (.agents/mcp_config.json)", target: "antigravity" },
        ], { placeHolder: "Pilih format konfigurasi MCP untuk disalin" });
        if (!pick)
            return;
        const jsonText = pick.target === "vscode"
            ? buildVsCodeMcpConfig(serverUrl, agentToken)
            : buildAntigravityMcpConfig(serverUrl, agentToken);
        await vscode.env.clipboard.writeText(jsonText);
        void vscode.window.showInformationMessage(`Konfigurasi MCP ${pick.label} disalin ke clipboard.`);
    }));
}
export function deactivate() {
    // Tidak ada resource global tambahan yang perlu dibersihkan.
}
//# sourceMappingURL=extension.js.map