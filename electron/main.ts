import {
  app,
  BrowserWindow,
  clipboard,
  globalShortcut,
  ipcMain,
  screen,
  Tray,
  Menu,
  nativeImage,
  systemPreferences,
} from "electron";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { uIOhook, UiohookKey, type UiohookKeyboardEvent } from "uiohook-napi";
import { JsonStore, type IodineData } from "./store.js";
import { ShiftGesture } from "./shift-gesture.js";

const currentDir = fileURLToPath(new URL(".", import.meta.url));
let window: BrowserWindow | null = null;
let tray: Tray | null = null;
let store: JsonStore;
const shiftGesture = new ShiftGesture();

function isShift(event: UiohookKeyboardEvent) {
  return event.keycode === UiohookKey.Shift || event.keycode === UiohookKey.ShiftRight;
}

function placeNearCursor() {
  if (!window) return;
  const point = screen.getCursorScreenPoint();
  const area = screen.getDisplayNearestPoint(point).workArea;
  const [width, height] = window.getSize();
  window.setPosition(
    Math.min(Math.max(point.x - Math.round(width / 2), area.x), area.x + area.width - width),
    Math.min(Math.max(point.y - 48, area.y), area.y + area.height - height),
  );
}

function showWindow(captureClipboard = false) {
  if (!window) return;
  placeNearCursor();
  window.show();
  window.focus();
  if (captureClipboard) window.webContents.send("capture", clipboard.readText());
}

function captureSelection() {
  // Wait until the second Shift has fully propagated to the active application.
  setTimeout(() => {
    const copyModifier = process.platform === "darwin" ? UiohookKey.Meta : UiohookKey.Ctrl;
    uIOhook.keyTap(UiohookKey.C, [copyModifier]);
    setTimeout(() => showWindow(true), 120);
  }, 35);
}

function startShiftGesture() {
  uIOhook.on("keydown", (event) => {
    if (!isShift(event)) shiftGesture.cancel();
  });
  uIOhook.on("keyup", (event) => {
    if (!isShift(event) || event.altKey || event.ctrlKey || event.metaKey) return;
    const side = event.keycode === UiohookKey.Shift ? "left" : "right";
    if (shiftGesture.release(side)) captureSelection();
  });
  uIOhook.start();
}

function createWindow() {
  window = new BrowserWindow({
    width: 390,
    height: 650,
    minWidth: 340,
    minHeight: 440,
    show: false,
    frame: false,
    transparent: true,
    resizable: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: true,
    webPreferences: {
      preload: join(currentDir, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) void window.loadURL(devUrl);
  else void window.loadFile(join(currentDir, "../../dist/index.html"));

  window.on("blur", () => {
    if (process.platform !== "darwin") window?.hide();
  });
  window.on("closed", () => {
    window = null;
  });
}

function createTray() {
  const icon = nativeImage.createFromDataURL(
    "data:image/svg+xml;base64," +
      Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22"><circle cx="11" cy="11" r="9" fill="#20201e"/><circle cx="11" cy="11" r="3" fill="#f1f0ec"/></svg>',
      ).toString("base64"),
  );
  tray = new Tray(icon.resize({ width: 18, height: 18 }));
  tray.setToolTip("Iodine");
  tray.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: "Open Iodine",
        accelerator: "CommandOrControl+Shift+Space",
        click: () => showWindow(),
      },
      { label: "Capture selection (Left Shift, Right Shift)", click: captureSelection },
      {
        label: "Capture clipboard",
        accelerator: "CommandOrControl+Shift+I",
        click: () => showWindow(true),
      },
      { type: "separator" },
      { role: "quit" },
    ]),
  );
  tray.on("click", () => showWindow());
}

app.whenReady().then(() => {
  if (process.platform === "darwin") systemPreferences.isTrustedAccessibilityClient(true);
  store = new JsonStore(join(app.getPath("userData"), "iodine.json"));
  createWindow();
  createTray();
  globalShortcut.register("CommandOrControl+Shift+Space", () => {
    if (window?.isVisible()) window.hide();
    else showWindow();
  });
  globalShortcut.register("CommandOrControl+Shift+I", () => showWindow(true));
  startShiftGesture();
  showWindow();
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
  uIOhook.stop();
});
// Iodine is a tray utility; keep the process alive when its panel is closed.
app.on("window-all-closed", () => {});

ipcMain.handle("data:load", () => store.read());
ipcMain.handle("data:save", (_event, data: IodineData) => store.write(data));
ipcMain.handle("clipboard:copy", (_event, text: string) => clipboard.writeText(text));
ipcMain.handle("clipboard:read", () => clipboard.readText());
ipcMain.handle("window:hide", () => window?.hide());
ipcMain.handle("window:always-on-top", (_event, value: boolean) => window?.setAlwaysOnTop(value));
