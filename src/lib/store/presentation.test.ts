import { describe, it, expect } from "vitest";
import { isAllowedWhilePresenting } from "./presentation";

describe("isAllowedWhilePresenting", () => {
  it.each([
    "presentation.toggle", "note.save", "edit.undo", "edit.redo",
    "search.find", "search.replace", "format.bold", "format.link",
    "editor.source", "editor.split", "editor.preview", "editor.cycle",
    "editor.toggleVim", "theme.toggle", "help.shortcuts",
  ])("allows %s", (id) => {
    expect(isAllowedWhilePresenting(id)).toBe(true);
  });

  it.each([
    "quick-open.open", "command-palette.open", "search.global", "sidebar.toggle",
    "vault.switch./some/path", "vault.open", "git.panel", "note.new", "note.close",
  ])("blocks %s", (id) => {
    expect(isAllowedWhilePresenting(id)).toBe(false);
  });
});
