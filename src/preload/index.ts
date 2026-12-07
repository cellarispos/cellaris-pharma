import { contextBridge } from "electron";

/**
 * Frontend phase: nothing is exposed yet, so the renderer falls back to its in-memory mock API.
 * Next phase: expose `window.pharmacy` implementing PharmacyApi (src/shared/contracts/api.ts),
 * each method calling ipcRenderer.invoke("<channel>", input) with zod-validated handlers in main.
 */
contextBridge.exposeInMainWorld("cellarisInfo", { platform: process.platform });
