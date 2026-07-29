import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Clipboard,
  Copy,
  Ellipsis,
  GripHorizontal,
  Layers2,
  Plus,
  Search,
  X,
} from "lucide-react";
import { bridge } from "./bridge";
import type { IodineData, Note } from "./types";

const emptyData: IodineData = {
  version: 1,
  activeSection: "Inbox",
  sections: ["Inbox"],
  notes: [],
};

function uid() {
  return crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
}

function noteText(body: string) {
  return body.replace(/\*\*(.*?)\*\*/g, "$1").replace(/`(.*?)`/g, "$1");
}

function RichText({ body }: { body: string }) {
  const parts = body.split(/(\*\*.*?\*\*|`.*?`)/g);
  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith("**") && part.endsWith("**"))
          return <strong key={index}>{part.slice(2, -2)}</strong>;
        if (part.startsWith("`") && part.endsWith("`"))
          return <code key={index}>{part.slice(1, -1)}</code>;
        return <span key={index}>{part}</span>;
      })}
    </>
  );
}

export function App() {
  const [data, setData] = useState<IodineData>(emptyData);
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [sectionMenu, setSectionMenu] = useState(false);
  const [moreMenu, setMoreMenu] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [pinned, setPinned] = useState(true);
  const input = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bridge.load().then((loaded) => {
      setData(loaded);
      setReady(true);
    });
    return bridge.onCapture((text) => {
      if (text.trim()) addNote(text.trim());
      else input.current?.focus();
    });
  }, []);

  useEffect(() => {
    if (!ready) return;
    const id = window.setTimeout(() => void bridge.save(data), 100);
    return () => window.clearTimeout(id);
  }, [data, ready]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (searching) {
          setSearching(false);
          setQuery("");
        } else void bridge.hide();
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "f") {
        event.preventDefault();
        setSearching(true);
      }
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
        event.preventDefault();
        submitDraft();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });

  const visible = useMemo(
    () =>
      data.notes
        .filter((note) => note.section === data.activeSection)
        .filter((note) => !query || note.body.toLowerCase().includes(query.toLowerCase()))
        .sort((a, b) => Number(a.done) - Number(b.done) || b.createdAt - a.createdAt),
    [data, query],
  );

  const pending = visible.filter((note) => !note.done).length;

  function update(mutator: (current: IodineData) => IodineData) {
    setData((current) => mutator(current));
  }

  function addNote(body: string) {
    if (!body.trim()) return;
    const now = Date.now();
    const note: Note = {
      id: uid(),
      body: body.trim(),
      section: data.activeSection || "Inbox",
      done: false,
      createdAt: now,
      updatedAt: now,
    };
    setData((current) => ({ ...current, notes: [note, ...current.notes] }));
    setDraft("");
    setToast("Captured");
    window.setTimeout(() => setToast(""), 1300);
  }

  function submitDraft() {
    addNote(draft);
  }

  function patchNote(id: string, patch: Partial<Note>) {
    update((current) => ({
      ...current,
      notes: current.notes.map((note) =>
        note.id === id ? { ...note, ...patch, updatedAt: Date.now() } : note,
      ),
    }));
  }

  function removeNote(id: string) {
    update((current) => ({ ...current, notes: current.notes.filter((note) => note.id !== id) }));
    setMoreMenu(null);
  }

  async function copyNote(note: Note) {
    await bridge.copy(noteText(note.body));
    setToast("Copied");
    window.setTimeout(() => setToast(""), 1300);
  }

  async function copyList() {
    const text = visible
      .filter((note) => !note.done)
      .map((note) => `- ${noteText(note.body)}`)
      .join("\n");
    await bridge.copy(text);
    setToast(`${pending} ${pending === 1 ? "note" : "notes"} copied`);
    window.setTimeout(() => setToast(""), 1600);
  }

  function addSection() {
    const name = window.prompt("Section name");
    if (!name?.trim()) return;
    update((current) => ({
      ...current,
      sections: current.sections.includes(name.trim())
        ? current.sections
        : [...current.sections, name.trim()],
      activeSection: name.trim(),
    }));
    setSectionMenu(false);
  }

  if (!ready) return <div className="shell loading">Loading Iodine…</div>;

  return (
    <main className="shell">
      <div className="dragbar">
        <GripHorizontal size={17} />
      </div>

      <header>
        <div className="brand" aria-label="Iodine">
          <span className="mark">
            <span />
          </span>
          <span>Iodine</span>
        </div>
        <div className="header-actions">
          <button
            className={searching ? "active" : ""}
            onClick={() => setSearching((value) => !value)}
            title="Search (⌘F)"
          >
            <Search size={16} />
          </button>
          <button
            className={pinned ? "active" : ""}
            onClick={() => {
              setPinned((value) => {
                void bridge.setAlwaysOnTop(!value);
                return !value;
              });
            }}
            title="Keep on top"
          >
            <Layers2 size={16} />
          </button>
          <button onClick={() => void bridge.hide()} title="Close">
            <X size={17} />
          </button>
        </div>
      </header>

      {searching && (
        <div className="searchbar">
          <Search size={15} />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search your notes…"
          />
          {query && (
            <button onClick={() => setQuery("")}>
              <X size={14} />
            </button>
          )}
        </div>
      )}

      <div className="section-row">
        <div className="section-wrap">
          <button className="section-button" onClick={() => setSectionMenu((value) => !value)}>
            <span className="section-dot" />
            <span>{data.activeSection}</span>
            <ChevronDown size={14} />
          </button>
          {sectionMenu && (
            <div className="popover sections">
              <div className="popover-label">Sections</div>
              {data.sections.map((section) => (
                <button
                  key={section}
                  onClick={() => {
                    setData({ ...data, activeSection: section });
                    setSectionMenu(false);
                  }}
                >
                  <span className="section-dot" />
                  <span>{section}</span>
                  {section === data.activeSection && <Check size={14} />}
                </button>
              ))}
              <div className="divider" />
              <button onClick={addSection}>
                <Plus size={14} /> New section
              </button>
            </div>
          )}
        </div>
        <span className="count">{pending} open</span>
        <button
          className="copy-list"
          onClick={() => void copyList()}
          disabled={!pending}
          title="Copy open notes as a Markdown list"
        >
          <Clipboard size={14} /> Copy list
        </button>
      </div>

      <section className="notes">
        {!visible.length && (
          <div className="empty">
            <span className="empty-mark">
              <span />
            </span>
            <h2>{query ? "Nothing found" : "A clear head starts here."}</h2>
            <p>
              {query
                ? "Try a different search."
                : "Capture a thought, useful answer, link, or your next prompt."}
            </p>
          </div>
        )}
        {visible.map((note) => (
          <article className={`note ${note.done ? "done" : ""}`} key={note.id}>
            <button
              className="check"
              onClick={() => patchNote(note.id, { done: !note.done })}
              title={note.done ? "Mark open" : "Mark done"}
            >
              {note.done && <Check size={13} strokeWidth={3} />}
            </button>
            <button className="note-body" onClick={() => void copyNote(note)} title="Copy note">
              <RichText body={note.body} />
            </button>
            <div className="note-actions">
              <button onClick={() => void copyNote(note)} title="Copy">
                <Copy size={14} />
              </button>
              <button
                onClick={() => setMoreMenu(moreMenu === note.id ? null : note.id)}
                title="More"
              >
                <Ellipsis size={15} />
              </button>
            </div>
            {moreMenu === note.id && (
              <div className="popover note-menu">
                <button
                  onClick={() => {
                    const body = window.prompt("Edit note", note.body);
                    if (body?.trim()) patchNote(note.id, { body: body.trim() });
                    setMoreMenu(null);
                  }}
                >
                  Edit
                </button>
                <button onClick={() => patchNote(note.id, { done: !note.done })}>
                  {note.done ? "Mark as open" : "Mark as done"}
                </button>
                <button className="danger" onClick={() => removeNote(note.id)}>
                  Delete
                </button>
              </div>
            )}
          </article>
        ))}
      </section>

      <footer className="composer">
        <span className="composer-check" />
        <textarea
          ref={input}
          autoFocus
          rows={1}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submitDraft();
            }
          }}
          placeholder={`Add a note or prompt (${data.activeSection.toLowerCase()})`}
        />
        <button className="add" disabled={!draft.trim()} onClick={submitDraft} title="Add note">
          <Plus size={17} />
        </button>
      </footer>

      <div className="statusbar">
        <span>
          <kbd>⇧L</kbd>
          <kbd>⇧R</kbd> capture selection
        </span>
      </div>
      {toast && (
        <div className="toast">
          <Check size={14} /> {toast}
        </div>
      )}
    </main>
  );
}
