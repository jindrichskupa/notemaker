/**
 * What Editor (auto)save may write for a possibly-encrypted note.
 * Editor always holds plaintext of a decrypted note → never write it raw.
 * Returns null = skip save (stale editor, e.g. debounce firing after plaintext was hidden).
 */
export async function contentToSave(
  content: string,
  state: { encrypted: boolean; unlocked: boolean; viewingPlaintext: boolean },
  encrypt: (plain: string) => Promise<string>
): Promise<string | null> {
  if (!state.encrypted) return content;
  if (!state.viewingPlaintext) return null;
  if (!state.unlocked) throw new Error("Encryption session locked — note not saved");
  return encrypt(content);
}
