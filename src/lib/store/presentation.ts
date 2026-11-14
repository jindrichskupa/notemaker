/**
 * Presentation mode: hides vault context while screen sharing.
 */
import { createSignal } from "solid-js";

const [presenting, setPresenting] = createSignal(false);
export { presenting, setPresenting };

export function togglePresenting(): void {
  setPresenting(!presenting());
}

// Allowlist, not denylist: commands added later stay blocked while presenting
const ALLOWED = new Set([
  "presentation.toggle",
  "note.save",
  "edit.undo",
  "edit.redo",
  "search.find",
  "search.replace",
  "editor.source",
  "editor.split",
  "editor.preview",
  "editor.cycle",
  "editor.toggleVim",
  "theme.toggle",
  "help.shortcuts",
]);

export function isAllowedWhilePresenting(commandId: string): boolean {
  return ALLOWED.has(commandId) || commandId.startsWith("format.");
}
