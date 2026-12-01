import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@sporeboard/board/styles.css";
import "./styles/app.css";
import { App } from "./App.js";

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
