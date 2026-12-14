export type Bit = 0 | 1;
export type Basis = "+" | "×";
export type State = {
  basis: Basis;
  bit: Bit;
  ket: "H" | "V" | "D" | "A";
  angle: number;
  name: string;
};
export type Measurement = { input: State; output: State; random: boolean };
export type Interception = Measurement & { resent: State };
export type Photon = {
  id: number;
  alice: State;
  eve: Interception | null;
  bob: Measurement;
  matched: boolean;
  error: boolean;
  sampled: boolean;
};
export type Sifted = Photon & { matched: true };
export type Sample = Sifted & { sampled: true };
export type Settings = {
  count: number;
  seed: string;
  eve: boolean;
  coverage: number;
  sample: number;
  threshold: number;
};
export type Result = {
  settings: Settings;
  rows: Photon[];
  sifted: Sifted[];
  sample: Sample[];
  remaining: Sifted[];
  errors: number;
  observed: number | null;
  expected: number;
  intercepts: number;
  decision: "abort" | "below" | "insufficient";
};
export function prepare(basis: Basis, bit: Bit): State {
  const i = bit + (basis === "+" ? 0 : 2);
  return {
    basis,
    bit,
    ket: (["H", "V", "D", "A"] as const)[i],
    angle: [0, 90, 45, -45][i],
    name: ["Horizontal", "Vertical", "Diagonal", "Anti-diagonal"][i],
  };
}
export const allStates = [
  prepare("+", 0),
  prepare("+", 1),
  prepare("×", 0),
  prepare("×", 1),
];
export function measure(input: State, basis: Basis, coin: number): Measurement {
  const random = input.basis !== basis;
  return {
    input,
    random,
    output: random ? prepare(basis, coin < 0.5 ? 0 : 1) : input,
  };
}
// FNV-1a followed by Mulberry32. Educational repeatability only.
export function generator(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++)
    h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function simulate(settings: Settings): Result {
  const { seed, count, eve, coverage, sample: percent, threshold } = settings;
  if (
    !Number.isInteger(count) ||
    count < 0 ||
    count > 1000000 ||
    [coverage, percent, threshold].some(
      (x) => !Number.isFinite(x) || x < 0 || x > 100,
    )
  )
    throw new RangeError("Out of range experiment");
  const random = generator(seed),
    basis = (): Basis => (random() < 0.5 ? "+" : "×");
  const rows: Photon[] = [];
  let intercepts = 0;
  for (let id = 1; id <= count; id++) {
    // Fixed draw order keeps Alice, Bob and the public sample paired across attacks.
    const alice = prepare(basis(), random() < 0.5 ? 0 : 1);
    const bobBasis = basis(),
      hit = random() < coverage / 100,
      eveBasis = basis(),
      eveDraw = random(),
      bobDraw = random();
    let attack: Interception | null = null;
    if (eve && hit) {
      const m = measure(alice, eveBasis, eveDraw);
      attack = { ...m, resent: m.output };
      intercepts++;
    }
    const bob = measure(attack?.resent ?? alice, bobBasis, bobDraw);
    const matched = bobBasis === alice.basis;
    rows.push({
      id,
      alice,
      eve: attack,
      bob,
      matched,
      error: matched && bob.output.bit !== alice.bit,
      sampled: false,
    });
  }
  const sifted = rows.filter((r): r is Sifted => r.matched);
  const pool = sifted.slice(),
    n = Math.round((percent * pool.length) / 100);
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(random() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
    pool[i].sampled = true;
  }
  const sample = sifted.filter((r): r is Sample => r.sampled);
  const remaining = sifted.filter((r) => !r.sampled);
  const errors = sample.filter((r) => r.error).length;
  const observed = n === 0 ? null : (100 * errors) / n;
  return {
    settings: { ...settings },
    rows,
    sifted,
    sample,
    remaining,
    errors,
    observed,
    expected: eve ? coverage / 4 : 0,
    intercepts,
    decision:
      observed === null
        ? "insufficient"
        : observed > threshold
          ? "abort"
          : "below",
  };
}
export const bits = (rows: Photon[], bob = false) =>
  rows.map((r) => (bob ? r.bob.output.bit : r.alice.bit)).join("");
export const rate = (x: number | null) =>
  x == null ? "—" : Number(x.toFixed(2)) + "%";
export const verdict = {
  abort: "INTERFERENCE DETECTED",
  insufficient: "INSUFFICIENT SAMPLE",
  below: "NO DISTURBANCE DETECTED IN THIS SAMPLE",
};
export function csv(result: Result) {
  return [
    "Photon,Alice bit,Alice basis,Prepared state,Eve intercepted,Eve basis,Eve outcome,Resent state,Bob basis,Bob outcome,Bases matched,Sifted error,Sifted,Public sample,Candidate position",
    ...result.rows.map((r) =>
      [
        r.id,
        r.alice.bit,
        r.alice.basis,
        r.alice.ket,
        !!r.eve,
        r.eve?.output.basis,
        r.eve?.output.bit,
        r.eve?.resent.ket,
        r.bob.output.basis,
        r.bob.output.bit,
        r.matched,
        r.matched ? r.error : "",
        r.matched,
        r.sampled,
        r.matched && !r.sampled,
      ].join(","),
    ),
  ].join("\r\n");
}
