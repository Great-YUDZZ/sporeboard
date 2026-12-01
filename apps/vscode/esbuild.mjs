import * as esbuild from "esbuild";

// 1. Bundle extension host (Node.js CommonJS, vscode disediakan runtime IDE).
await esbuild.build({
  entryPoints: ["src/extension.ts"],
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node20",
  external: ["vscode"],
  outfile: "dist/extension.js",
  sourcemap: false,
});

// 2. Bundle aplikasi kanvas Webview yang memakai ulang @sporeboard/board.
await esbuild.build({
  entryPoints: ["src/webviewApp.tsx"],
  bundle: true,
  platform: "browser",
  format: "iife",
  target: "es2022",
  outfile: "dist/webview.js",
  loader: { ".css": "css" },
  define: {
    "process.env.NODE_ENV": '"production"',
  },
  sourcemap: false,
});

console.log("apps/vscode build complete: dist/extension.js & dist/webview.js");
