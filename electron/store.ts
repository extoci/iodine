import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

export type Note = {
  id: string;
  body: string;
  section: string;
  done: boolean;
  createdAt: number;
  updatedAt: number;
};

export type IodineData = {
  version: 1;
  activeSection: string;
  sections: string[];
  notes: Note[];
};

export const EMPTY_DATA: IodineData = {
  version: 1,
  activeSection: "Inbox",
  sections: ["Inbox"],
  notes: [],
};

export class JsonStore {
  constructor(private readonly filePath: string) {}

  async read(): Promise<IodineData> {
    try {
      const parsed = JSON.parse(await readFile(this.filePath, "utf8")) as IodineData;
      return parsed.version === 1 ? parsed : structuredClone(EMPTY_DATA);
    } catch {
      return structuredClone(EMPTY_DATA);
    }
  }

  async write(data: IodineData): Promise<void> {
    await mkdir(dirname(this.filePath), { recursive: true });
    const temporary = `${this.filePath}.tmp`;
    await writeFile(temporary, `${JSON.stringify(data, null, 2)}\n`, "utf8");
    await rename(temporary, this.filePath);
  }
}
