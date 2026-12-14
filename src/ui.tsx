import { useState, type ReactNode, type ButtonHTMLAttributes } from "react";
import { Copy, Check, Eye, EyeOff } from "lucide-react";
import type { State } from "./quantum";
export function Icon({
  label,
  children,
  ...rest
}: { label: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className="icon" aria-label={label} title={label} {...rest}>
      {children}
    </button>
  );
}
export function Toggle({
  value,
  label,
  onChange,
}: {
  value: boolean;
  label: string;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      className={"toggle " + (value ? "on" : "")}
      role="switch"
      aria-checked={value}
      onClick={() => onChange(!value)}
    >
      {value ? <Eye size={17} /> : <EyeOff size={17} />}
      {label}
      <i />
      <small>{value ? "ON" : "OFF"}</small>
    </button>
  );
}
export function Ket({ s }: { s: State }) {
  return <span className="ket">|{s.ket}⟩</span>;
}
export function CopyButton({
  text,
  label = "Copy",
}: {
  text: string;
  label?: string;
}) {
  const [done, set] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      set("Copied");
    } catch {
      const input = document.createElement("textarea");
      input.value = text;
      document.body.appendChild(input);
      input.select();
      const ok = document.execCommand("copy");
      input.remove();
      set(ok ? "Copied" : "Select to copy");
    }
    setTimeout(() => set(""), 1800);
  }
  return (
    <button disabled={!text} className="sub" onClick={copy}>
      {done === "Copied" ? <Check /> : <Copy />}
      {done || label}
    </button>
  );
}
export function Range({
  label,
  value,
  onChange,
  disabled,
  max = 100,
  step = 1,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
  max?: number;
  step?: number;
}) {
  return (
    <label className={"range " + (disabled ? "disabled" : "")}>
      {label}
      <output>{value}%</output>
      <input
        type="range"
        aria-label={label}
        min={0}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        style={{ backgroundSize: (100 * value) / max + "% 100%" }}
        onChange={(e) => onChange(+e.target.value)}
      />
    </label>
  );
}
export function Group<T extends number | string>({
  items,
  value,
  onChange,
  name,
  format,
}: {
  items: readonly T[];
  value: T;
  onChange: (v: T) => void;
  name: string;
  format?: (v: T) => ReactNode;
}) {
  return (
    <div role="group" aria-label={name} className="group">
      {items.map((v) => (
        <button key={v} aria-pressed={v === value} onClick={() => onChange(v)}>
          {format ? format(v) : v}
        </button>
      ))}
    </div>
  );
}
export const num = (n: number) => String(n).padStart(2, "0");
