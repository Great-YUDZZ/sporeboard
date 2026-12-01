import { APP_NAME } from "@sporeboard/shared";
// Menghasilkan Content Security Policy (CSP) webview yang ketat dan dinamis:
// connect-src HANYA mengizinkan origin HTTP/HTTPS dan WS/WSS dari alamat server user.
export function buildDynamicWebviewCsp(webviewCspSource, nonce, serverUrl) {
    const parsed = new URL(serverUrl);
    const httpOrigin = `${parsed.protocol}//${parsed.host}`;
    const wsProto = parsed.protocol === "https:" ? "wss:" : "ws:";
    const wsOrigin = `${wsProto}//${parsed.host}`;
    return [
        "default-src 'none'",
        `img-src ${webviewCspSource} ${httpOrigin} data: blob:`,
        `media-src ${webviewCspSource} ${httpOrigin} blob:`,
        `style-src ${webviewCspSource} 'unsafe-inline'`,
        `font-src ${webviewCspSource} data:`,
        `script-src 'nonce-${nonce}'`,
        `connect-src ${httpOrigin} ${wsOrigin}`,
    ].join("; ");
}
// Konfigurasi MCP siap tempel untuk VS Code (.vscode/mcp.json).
export function buildVsCodeMcpConfig(serverUrl, agentToken) {
    const endpoint = `${serverUrl.replace(/\/+$/, "")}/mcp`;
    const key = APP_NAME.toLowerCase();
    return JSON.stringify({
        servers: {
            [key]: {
                type: "http",
                url: endpoint,
                headers: {
                    Authorization: `Bearer ${agentToken || "<AGENT_TOKEN>"}`,
                },
            },
        },
    }, null, 2);
}
// Konfigurasi MCP siap tempel untuk Antigravity IDE (.agents/mcp_config.json / ~/.gemini/config/mcp_config.json).
export function buildAntigravityMcpConfig(serverUrl, agentToken) {
    const endpoint = `${serverUrl.replace(/\/+$/, "")}/mcp`;
    const key = APP_NAME.toLowerCase();
    return JSON.stringify({
        mcpServers: {
            [key]: {
                serverUrl: endpoint,
                headers: {
                    Authorization: `Bearer ${agentToken || "<AGENT_TOKEN>"}`,
                },
            },
        },
    }, null, 2);
}
//# sourceMappingURL=McpConfigGenerator.js.map