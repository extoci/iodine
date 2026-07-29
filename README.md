# Iodine

Iodine is a free, open-source, local-first scratchpad for AI-assisted work. It
keeps the useful parts of a to-do list, clipboard, and prompt queue in a tiny
always-on-top window.

## What works

- Capture selected text in any app by tapping left Shift, then right Shift
- Capture the current clipboard with `Cmd/Ctrl + Shift + I` as a fallback
- Toggle the window with `Cmd/Ctrl + Shift + Space`
- Add, complete, copy, edit, search, and delete Markdown-friendly notes
- Organize notes into local sections
- Copy every open note as a Markdown list
- Local JSON storage with atomic writes; no account, telemetry, or network sync
- Tray/menu-bar operation, always-on-top mode, and light/dark appearance
- macOS, Windows, and Linux package targets

## Development

```sh
bun install
bun run dev
```

Run just the renderer in a browser:

```sh
bun run dev:web
```

Build installers:

```sh
bun run build
```

The repository uses Bun for dependency management and tests, TypeScript 7's
native `tsgo` compiler for typechecking, Oxlint for linting, and Oxfmt for
formatting. CI enforces the frozen `bun.lock`, formatting, lint, types, and
tests before packaging.

The local data file lives in Electron's per-user app data directory as
`iodine.json`.

## Global capture

Iodine uses a native global input hook to distinguish left and right Shift on
macOS and Windows. Tap one side and then the other within 600 ms. Iodine sends
the platform copy command to the active app, captures the resulting text, and
opens beside the cursor. Other keys cancel the sequence, and a short cooldown
prevents repeated activation.

macOS asks for Accessibility permission on first run because global shortcuts
and copying selected text from another application require it.

## Research basis

The initial behavior was derived from Copper's public launch page and its
47-second product demonstration. Observed features include the floating panel,
sections, Markdown, merge notes, search, copy-as-list, custom shortcuts,
local-file storage, and keyboard-first copy-back.

## License

MIT
