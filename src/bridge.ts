import type { IodineBridge, IodineData } from "./types";

const STORAGE_KEY = "iodine.preview.data";
const initial: IodineData = {
  version: 1,
  activeSection: "Inbox",
  sections: ["Inbox", "Research", "Prompts"],
  notes: [
    {
      id: "welcome",
      body: "**Iodine is ready.** Capture anything you don't want to lose.",
      section: "Inbox",
      done: false,
      createdAt: Date.now() - 2000,
      updatedAt: Date.now() - 2000,
    },
    {
      id: "shortcut",
      body: "Try the global capture shortcut: `⌘ ⇧ I`",
      section: "Inbox",
      done: false,
      createdAt: Date.now() - 1000,
      updatedAt: Date.now() - 1000,
    },
  ],
};

const browserBridge: IodineBridge = {
  async load() {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? (JSON.parse(saved) as IodineData) : initial;
  },
  async save(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  },
  async copy(text) {
    await navigator.clipboard?.writeText(text);
  },
  async clipboard() {
    return navigator.clipboard?.readText?.() ?? "";
  },
  async hide() {},
  async setAlwaysOnTop() {},
  onCapture() {
    return () => {};
  },
};

export const bridge = window.iodine ?? browserBridge;
