import { contextBridge, ipcRenderer } from "electron";
import type { IodineData } from "./store.js";

contextBridge.exposeInMainWorld("iodine", {
  load: () => ipcRenderer.invoke("data:load"),
  save: (data: IodineData) => ipcRenderer.invoke("data:save", data),
  copy: (text: string) => ipcRenderer.invoke("clipboard:copy", text),
  clipboard: () => ipcRenderer.invoke("clipboard:read"),
  hide: () => ipcRenderer.invoke("window:hide"),
  setAlwaysOnTop: (value: boolean) => ipcRenderer.invoke("window:always-on-top", value),
  onCapture: (callback: (text: string) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, text: string) => callback(text);
    ipcRenderer.on("capture", listener);
    return () => ipcRenderer.removeListener("capture", listener);
  },
});
