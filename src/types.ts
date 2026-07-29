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

export type IodineBridge = {
  load(): Promise<IodineData>;
  save(data: IodineData): Promise<void>;
  copy(text: string): Promise<void>;
  clipboard(): Promise<string>;
  hide(): Promise<void>;
  setAlwaysOnTop(value: boolean): Promise<void>;
  onCapture(callback: (text: string) => void): () => void;
};

declare global {
  interface Window {
    iodine?: IodineBridge;
  }
}
