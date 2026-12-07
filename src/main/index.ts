import { app, BrowserWindow, shell } from "electron";
import { join } from "path";

const MIN_WIDTH = 1024;
const MIN_HEIGHT = 720;

process.env.TZ = "Asia/Karachi";

function createWindow(): void {
  const win = new BrowserWindow({
    width: 1440, height: 900, minWidth: MIN_WIDTH, minHeight: MIN_HEIGHT, show: false, backgroundColor: "#EEF5F3",
    title: "Cellaris Pharmacy",
    webPreferences: { preload: join(__dirname, "../preload/index.js"), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  win.once("ready-to-show", () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => { void shell.openExternal(url); return { action: "deny" }; });
  const devUrl = process.env.ELECTRON_RENDERER_URL;
  if (devUrl) void win.loadURL(devUrl);
  else void win.loadFile(join(__dirname, "../renderer/index.html"));
}

void app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
