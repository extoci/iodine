import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "bun:test";
import { JsonStore } from "./store.js";

let temporaryDirectory = "";

afterEach(async () => {
  if (temporaryDirectory) await rm(temporaryDirectory, { recursive: true, force: true });
});

describe("JsonStore", () => {
  it("returns a fresh default for a missing file", async () => {
    temporaryDirectory = await mkdtemp(join(tmpdir(), "iodine-store-"));
    const store = new JsonStore(join(temporaryDirectory, "data", "iodine.json"));
    const first = await store.read();
    first.sections.push("Changed");
    expect((await store.read()).sections).toEqual(["Inbox"]);
  });

  it("persists valid versioned data atomically", async () => {
    temporaryDirectory = await mkdtemp(join(tmpdir(), "iodine-store-"));
    const file = join(temporaryDirectory, "iodine.json");
    const store = new JsonStore(file);
    const data = {
      version: 1 as const,
      activeSection: "Prompts",
      sections: ["Inbox", "Prompts"],
      notes: [],
    };
    await store.write(data);
    expect(await store.read()).toEqual(data);
    expect(JSON.parse(await readFile(file, "utf8"))).toEqual(data);
  });
});
