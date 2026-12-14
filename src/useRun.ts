import { useState, useEffect, useRef, useCallback } from "react";
import { simulate, type Settings, type Result } from "./quantum";
export const fresh = () =>
  crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase();
export const defaults: Settings = {
  count: 64,
  eve: false,
  coverage: 100,
  sample: 20,
  threshold: 11,
  seed: "",
};
export const stages = [
  "Prepare",
  "Intercept",
  "Measure",
  "Reconcile",
  "Sift",
  "Check",
  "Decide",
  "Candidate",
];
export function useRun(page: string) {
  const [message, setMessage] = useState("CAT");
  const [config, setConfig] = useState({ ...defaults }),
    [result, setResult] = useState<Result | null>(null);
  const [step, setStep] = useState(-1),
    [running, play] = useState(false),
    [speed, setSpeed] = useState(1),
    [selected, select] = useState(0),
    [revisit, setRevisit] = useState(false);
  const [pair, setPair] = useState<Result[] | null>(null);
  const [fraction, setFraction] = useState(0);
  const elapsed = useRef(0);
  const sequence = [0, ...(result?.intercepts ? [1] : []), 2, 3, 4, 5, 6, 7];
  function jump(next: number, go = false) {
    elapsed.current = 0;
    setFraction(0);
    setStep(next);
    play(go && next < 7);
    setRevisit(false);
  }
  function restart() {
    jump(-1);
    select(0);
    setResult(null);
    setPair(null);
  }
  function change(changes: Partial<Settings>) {
    restart();
    setConfig({ ...config, ...changes });
  }
  function run(settings = config, instant = false, compare = true) {
    const r = simulate({ ...settings, seed: settings.seed.trim() || fresh() });
    setConfig(settings);
    setResult(r);
    setPair(
      compare
        ? [
            simulate({ ...r.settings, eve: false }),
            simulate({ ...r.settings, eve: true }),
          ]
        : null,
    );
    select(
      (
        r.rows.find((row) => row.eve?.random && row.error) ??
        r.rows.find((row) => row.eve?.random) ??
        r.rows.find((row) => row.eve) ??
        r.rows[0]
      ).id - 1,
    );
    jump(instant ? 7 : 0, true);
  }
  const inspect = useCallback((i: number) => {
    select(i);
    setRevisit(true);
    elapsed.current = 0;
    setFraction(0);
    play(true);
  }, []);
  function replay() {
    jump(0, true);
  }
  function forward() {
    if (!result) {
      run();
      play(false);
    } else jump(sequence[sequence.indexOf(step) + 1] ?? 7);
  }
  function back() {
    jump(sequence[sequence.indexOf(step) - 1] ?? 0);
  }
  useEffect(() => {
    if (page !== "lab") play(false);
  }, [page]);
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const duration = revisit
      ? 5600
      : [2400, 2200, 2600, 2200, 2100, 2600, 2300, 0][step];
    const id = setInterval(() => {
      const now = performance.now();
      elapsed.current += Math.min(200, now - last) * speed;
      last = now;
      const f = Math.min(1, elapsed.current / duration);
      setFraction(f);
      if (f === 1) {
        if (revisit) {
          play(false);
        } else jump(sequence[sequence.indexOf(step) + 1] ?? 7, true);
      }
    }, 35);
    return () => clearInterval(id);
  }, [running, speed, step, revisit, result]);
  const p = result?.rows[selected];
  const stageFraction = !running && fraction === 0 ? 1 : fraction;
  const progress = revisit
    ? fraction
    : step === -1
      ? 0.38
      : step === 0
        ? 0.44 * stageFraction
        : step === 1
          ? 0.44 + 0.14 * stageFraction
          : step === 2
            ? (p?.eve ? 0.58 : 0.44) + (p?.eve ? 0.42 : 0.56) * stageFraction
            : 1;
  return {
    config,
    message,
    setMessage,
    result,
    step,
    fraction,
    running,
    play,
    speed,
    setSpeed,
    selected,
    pair,
    revisit,
    sequence,
    jump,
    restart,
    change,
    run,
    inspect,
    replay,
    forward,
    back,
    p,
    progress,
    compare: () => {
      const settings = result?.settings ?? {
        ...config,
        seed: config.seed.trim() || fresh(),
      };
      setPair([
        simulate({ ...settings, eve: false }),
        simulate({ ...settings, eve: true }),
      ]);
    },
  };
}
export type Run = ReturnType<typeof useRun>;
