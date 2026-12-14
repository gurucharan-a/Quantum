import { bits, type Result } from "./quantum";
export const binary = (n: number) => n.toString(2).padStart(8, "0");
export const displayByte = (n: number) =>
  n >= 32 && n <= 126
    ? String.fromCharCode(n)
    : "⟨" + n.toString(16).padStart(2, "0").toUpperCase() + "⟩";
export function decode(r: Result, text: string) {
  const a = bits(r.remaining),
    b = bits(r.remaining, true);
  if (!/^[ -~]*$/.test(text) || 8 * text.length > a.length) return null;
  return Array.from(text, (char, i) => {
    const start = i * 8,
      alice = a.slice(start, start + 8),
      bob = b.slice(start, start + 8);
    const cipher = char.charCodeAt(0) ^ parseInt(alice, 2);
    const value = cipher ^ parseInt(bob, 2);
    return {
      char,
      alice,
      bob,
      cipher: binary(cipher),
      value,
      received: displayByte(value),
      changed: alice !== bob,
    };
  });
}
