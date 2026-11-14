# Presentation Mode Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Locked presentation mode: screen-sharing shows only the current note — no vault name, no other note names, no decrypted content.

**Architecture:** One module-level SolidJS signal `presenting` in a new store. `commandRegistry.execute` refuses non-allowlisted commands while presenting (covers shortcuts and palette in one place). App chrome and encrypted-content components read the signal to hide UI.

**Tech Stack:** SolidJS, TypeScript, Vitest, Tauri v2.

**Spec:** `requirements/REQ-029-presentation-mode.md`

## Global Constraints

- Toggle shortcut `Cmd+Shift+P`, command id `presentation.toggle`, label `Toggle Presentation Mode`, category `View`.
- `Esc` must NOT exit presentation.
- Placeholder copy exactly: `🔒 Šifrovaný obsah skryt`.
- Exit button copy exactly: `Ukončit prezentaci`.
- Code execution (incl. encrypted env secrets) stays allowed.
- Tailwind v4: `px-*`/`py-*`/`gap-*`/`m-*` don't work → inline styles. SolidJS style props kebab-case.
- Commits are made by the user: stage files, print `git commit` command, stop.

## Review Focus

1. Decrypted note/block with unsaved edits when presentation starts → edits must be re-encrypted and saved, not lost.
2. Decrypted content that was NOT edited → just hidden, no re-encryption (no pointless git diff from new ciphertext).
3. Re-encryption fails (session locked meanwhile) → plaintext still hidden by render guard, error logged.
4. `Cmd+Shift+P` pressed while focus is inside CodeMirror or an input → must still toggle (needs global-shortcut list).
5. Command palette / quick open already open when presentation starts → must close.

---

### Task 1: Presentation store + command gating

**Files:**
- Create: `src/lib/store/presentation.ts`
- Modify: `src/lib/commands/registry.ts` (`execute`)
- Modify: `src/lib/commands/index.ts` (register `presentation.toggle`)
- Modify: `src/lib/keyboard/handler.ts` (`globalShortcuts` list)
- Test: `src/lib/store/presentation.test.ts`, `src/lib/commands/registry.test.ts`

**Interfaces:**
- Produces: `presenting: Accessor<boolean>`, `setPresenting(v: boolean): void`, `togglePresenting(): void`, `isAllowedWhilePresenting(commandId: string): boolean` — all exported from `src/lib/store/presentation.ts`.

- [ ] **Step 1: Write failing tests** in `presentation.test.ts`:
  - `isAllowedWhilePresenting` true for: `presentation.toggle`, `note.save`, `edit.undo`, `edit.redo`, `search.find`, `search.replace`, `format.bold`, `format.link`, `editor.source`, `editor.split`, `editor.preview`, `editor.cycle`, `editor.toggleVim`, `theme.toggle`, `help.shortcuts`.
  - false for: `quick-open.open`, `command-palette.open`, `search.global`, `sidebar.toggle`, `vault.switch./some/path`, `vault.open`, `git.panel`, `note.new`, `note.close`.

  And in `registry.test.ts`: register a command with spy action id `quick-open.open`, `setPresenting(true)`, `execute` → spy not called; `setPresenting(false)`, `execute` → called once. Reset `setPresenting(false)` in `afterEach`.
- [ ] **Step 2:** `pnpm vitest run src/lib/store/presentation.test.ts src/lib/commands/registry.test.ts` → FAIL (module missing).
- [ ] **Step 3: Implement** `presentation.ts`: `createSignal(false)`; allowlist = exact ids above + prefix `format.`. Allowlist, not denylist — new commands are blocked by default.
- [ ] **Step 4:** In `registry.execute`, before `addToRecent`: `if (presenting() && !isAllowedWhilePresenting(commandId)) return;`
- [ ] **Step 5:** Register command `presentation.toggle` (constraints above, action `togglePresenting`) in `src/lib/commands/index.ts`; add `"presentation.toggle"` to `globalShortcuts` in `handler.ts`.
- [ ] **Step 6:** Re-run tests from Step 2 → PASS. Full `pnpm vitest run` → PASS.
- [ ] **Step 7:** Stage the 6 files, print commit command `feat(presentation): add presentation mode toggle`.

### Task 2: Hide app chrome

**Files:**
- Modify: `src/App.tsx` (header ~395-430, sidebar `<Show>` ~438)

**Interfaces:**
- Consumes: `presenting`, `setPresenting` from Task 1.

- [ ] **Step 1:** In header, wrap in `<Show when={!presenting()}>`: vault-name `<span>`, `GitStatusIndicator`, ⌘P button, ⌘K button. Sidebar `<Show when={showSidebar() && !presenting()}>`.
- [ ] **Step 2:** `createEffect`: when `presenting()` becomes true → `setShowCommandPalette(false)`, `setShowQuickOpen(false)`, `setShowSearchPanel(false)`, `setShowGitPanel(false)`, `setShowSettingsPanel(false)`, `setShowVaultSettingsDialog(false)`.
- [ ] **Step 3:** Exit button, rendered only while presenting: fixed bottom-right, `opacity: 0` → `1` on hover (CSS `:hover`, no JS), text `Ukončit prezentaci`, `onClick={() => setPresenting(false)}`.
- [ ] **Step 4: Verify** `pnpm tauri dev`: ⌘⇧P → header shows only logo + sidebar toggle; ⌘P, ⌘K, ⌘⇧F, ⌘\ do nothing (also with cursor in editor); hover bottom-right → button exits; ⌘⇧P again exits; `Esc` does not exit. Open ⌘K first, then ⌘⇧P → palette closes.
- [ ] **Step 5:** Stage `src/App.tsx`, print commit `feat(presentation): hide vault chrome while presenting`.

### Task 3: Hide encrypted content

**Files:**
- Modify: `src/components/EditorWithPreview.tsx`
- Modify: `src/components/NotebookBlock.tsx`
- Modify: `PLAN.md`, `ARCHITECTURE.md` (presentation store), `NOTES.md` (allowlist-in-registry decision)

**Interfaces:**
- Consumes: `presenting` from Task 1.

Same change in both components:

- [ ] **Step 1:** Add signal `plainDirty` (false). Set true in `handleContentChange`'s decrypted branch; reset false wherever `setDecryptedContent(null)` or `setDecryptedContent(decrypted)` runs.
- [ ] **Step 2:** `createEffect(on(presenting, ...))`: when true and `decryptedContent() !== null` → `plainDirty() ? handleReEncrypt() : setDecryptedContent(null)`.
- [ ] **Step 3:** Render guard: `presenting() && isEncrypted()` → render only placeholder `🔒 Šifrovaný obsah skryt` instead of content (editor/preview in EditorWithPreview; block body in NotebookBlock), regardless of `decryptedContent()`. Hide encrypt / decrypt / show-plaintext buttons while `presenting()`. Run button and output untouched.
- [ ] **Step 4: Verify** `pnpm tauri dev`:
  - Encrypted note decrypted, unedited → ⌘⇧P → placeholder; exit → still locked; `git status` shows no change for the note.
  - Decrypted block edited (not re-encrypted) → ⌘⇧P → placeholder; exit, decrypt → edit present.
  - Notebook with encrypted `env` block → in presentation, run a block using the var → runs.
- [ ] **Step 5:** Update docs: `PLAN.md` mark REQ-029 ✅ with date 2026-11-13; `ARCHITECTURE.md` add `store/presentation.ts`; `NOTES.md` one line: command gating lives in `registry.execute` allowlist, new commands blocked by default while presenting.
- [ ] **Step 6:** Stage files, print commit `feat(presentation): hide encrypted content while presenting`.
