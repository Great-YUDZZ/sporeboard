import { describe, expect, it } from "vitest";
import { buildAntigravityMcpConfig, buildDynamicWebviewCsp, buildVsCodeMcpConfig, } from "../McpConfigGenerator.js";
describe("Ekstensi VS Code & Antigravity IDE: CSP dinamis dan generator config MCP", () => {
    it("membatasi connect-src CSP secara ketat hanya pada origin HTTP/WS server terkonfigurasi", () => {
        const cspHttps = buildDynamicWebviewCsp("vscode-resource:", "abc123", "https://board.example.org/app");
        expect(cspHttps).toContain("default-src 'none'");
        expect(cspHttps).toContain("script-src 'nonce-abc123'");
        expect(cspHttps).toContain("connect-src https://board.example.org wss://board.example.org");
        expect(cspHttps).not.toContain("connect-src *");
        const cspLocal = buildDynamicWebviewCsp("vscode-resource:", "n1", "http://192.168.1.10:8080");
        expect(cspLocal).toContain("connect-src http://192.168.1.10:8080 ws://192.168.1.10:8080");
    });
    it("menghasilkan JSON konfigurasi MCP valid untuk VS Code dan Antigravity IDE", () => {
        const vscodeJson = JSON.parse(buildVsCodeMcpConfig("https://board.example.org/", "sb_agt_secret"));
        expect(vscodeJson.servers.sporeboard.url).toBe("https://board.example.org/mcp");
        expect(vscodeJson.servers.sporeboard.headers.Authorization).toBe("Bearer sb_agt_secret");
        const agyJson = JSON.parse(buildAntigravityMcpConfig("http://localhost:8080", "sb_agt_secret"));
        expect(agyJson.mcpServers.sporeboard.serverUrl).toBe("http://localhost:8080/mcp");
        expect(agyJson.mcpServers.sporeboard.headers.Authorization).toBe("Bearer sb_agt_secret");
    });
});
//# sourceMappingURL=vscode.test.js.map