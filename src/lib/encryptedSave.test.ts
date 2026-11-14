import { describe, it, expect, vi } from "vitest";
import { contentToSave } from "./encryptedSave";

const encrypt = vi.fn(async (s: string) => `ENC(${s})`);

describe("contentToSave", () => {
  it("passes plain notes through", async () => {
    expect(await contentToSave("x", { encrypted: false, unlocked: false, viewingPlaintext: false }, encrypt)).toBe("x");
  });

  it("re-encrypts decrypted edits instead of saving plaintext", async () => {
    expect(await contentToSave("secret", { encrypted: true, unlocked: true, viewingPlaintext: true }, encrypt)).toBe("ENC(secret)");
  });

  it("skips stale saves of an encrypted note whose plaintext is hidden", async () => {
    encrypt.mockClear();
    expect(await contentToSave("secret", { encrypted: true, unlocked: true, viewingPlaintext: false }, encrypt)).toBeNull();
    expect(encrypt).not.toHaveBeenCalled();
  });

  it("refuses to save when session is locked", async () => {
    await expect(contentToSave("secret", { encrypted: true, unlocked: false, viewingPlaintext: true }, encrypt)).rejects.toThrow();
  });
});
