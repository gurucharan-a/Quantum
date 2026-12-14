import { useState, memo, Fragment } from "react";
import {
  ChevronDown,
  Download,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Repeat,
  Shuffle,
  ArrowRight,
  Activity,
  ShieldAlert,
  ShieldCheck,
  GitCompareArrows,
  Settings2,
  FastForward,
} from "lucide-react";
import { Scene, reduced } from "./Scene";
import { Range, Group, Toggle, Icon, CopyButton, Ket, num } from "./ui";
import { bits, rate, csv, verdict, type Photon, type Result } from "./quantum";
import { type Run, stages, fresh } from "./useRun";
function Settings({ run: r }: { run: Run }) {
  const c = r.config;
  return (
    <aside className="panel settings">
      <h3>
        <Settings2 /> Experiment setup
      </h3>
      <div className="fields">
        <div>
          Photons to send
          <Group
            name="Photons to send"
            items={[16, 32, 64, 128, 256]}
            value={c.count}
            onChange={(count) => r.change({ count })}
          />
        </div>
        <Toggle
          label="Eve mode"
          value={c.eve}
          onChange={(eve) => r.change({ eve })}
        />
        <Range
          label="Interception coverage"
          disabled={!c.eve}
          value={c.coverage}
          onChange={(coverage) => r.change({ coverage })}
        />
        <Range
          label="Security sample"
          value={c.sample}
          onChange={(sample) => r.change({ sample })}
        />
        <Range
          label="Abort threshold"
          value={c.threshold}
          max={50}
          onChange={(threshold) => r.change({ threshold })}
        />
        <div>
          Random seed
          <div className="row seed">
            <input
              aria-label="Random seed"
              value={c.seed}
              placeholder={r.result?.settings.seed || "Auto on each run"}
              maxLength={40}
              onChange={(e) => r.change({ seed: e.target.value })}
            />
            <Icon
              label="Generate seed"
              onClick={() => r.change({ seed: fresh() })}
            >
              <Shuffle />
            </Icon>
          </div>
        </div>
        <button
          className="primary"
          disabled={r.running}
          onClick={() => r.run()}
        >
          <Play size={16} fill="currentColor" />
          {r.running ? "Running…" : r.result ? "Run again" : "Run BB84"}
        </button>
      </div>
    </aside>
  );
}
function history(p: Photon, stage: number) {
  const s = p.alice,
    b = p.bob.output,
    e = p.eve;
  return [
    "Alice’s random generator chose " +
      s.bit +
      " and basis " +
      s.basis +
      ". The polarizer prepares |" +
      s.ket +
      "⟩, " +
      s.name.toLowerCase() +
      ".",
    e
      ? "Eve uses " +
        e.output.basis +
        ". " +
        (e.random
          ? "Wrong basis. A 50/50 draw"
          : "Same basis. A predictable measurement") +
        " gives " +
        e.output.bit +
        ". She sends a new |" +
        e.resent.ket +
        "⟩ photon."
      : "Eve passes this position. The original travels on.",
    "Bob uses " +
      b.basis +
      " on |" +
      p.bob.input.ket +
      "⟩. " +
      (p.bob.random ? "A 50/50 measurement" : "A predictable measurement") +
      " gives " +
      b.bit +
      ". " +
      (p.matched
        ? p.error
          ? "Different from Alice."
          : "Same bit as Alice."
        : "Unlike bases, so this bit will be dropped."),
    "They announce only bases over an authenticated public channel. " +
      (p.matched
        ? "Their bases match here."
        : "Different bases give unreliable correlations."),
    p.matched
      ? "Keep this position. The bit values are still private."
      : "Discard this position. Only matching bases enter the sifted key.",
    p.sampled
      ? "They publicly compare this bit. " +
        (p.error ? "It differs." : "It agrees.") +
        " It can no longer be secret."
      : "Only the random test positions are disclosed. This position is outside that sample.",
    "Compare the sample error rate with the teaching threshold. Even a clean sample can miss an attack.",
    p.sampled
      ? "This disclosed bit has been removed."
      : p.matched
        ? "This position remains in both candidate strings."
        : "This position was discarded before sampling.",
  ][stage];
}
const Trace = memo(function Trace({
  r,
  stage,
  selected,
  inspect,
}: {
  r: Result;
  stage: number;
  selected: number;
  inspect: (n: number) => void;
}) {
  const [filter, setFilter] = useState("All photons"),
    [expanded, setExpanded] = useState(-1);
  const rows = r.rows.filter(
    (p) =>
      filter === "All photons" ||
      (filter === "Sifted"
        ? stage >= 4 && p.matched
        : filter === "Errors"
          ? stage >= 5 && p.error
          : stage >= 5 && p.sampled),
  );
  function download() {
    const a = document.createElement("a"),
      url = URL.createObjectURL(
        new Blob(["\uFEFF", csv(r)], { type: "text/csv;charset=utf-8" }),
      );
    a.href = url;
    a.download = "TRACE84-protocol.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  const titles = [
    ["ID", "Photon number and expansion control"],
    ["A bit", "Alice’s original bit"],
    ["A basis", "Alice’s preparation basis"],
    ["State", "Click for the prepared polarization"],
    ["E basis", "Eve’s measurement basis"],
    ["E bit", "Eve’s outcome and replacement state"],
    ["B basis", "Bob’s measurement basis"],
    ["B bit", "Bob’s outcome"],
    ["Match", "Did Alice and Bob use the same basis?"],
    ["Error", "Internal simulation truth for sifted positions"],
    ["Sifted", "Position retained after basis comparison"],
    ["Test", "Publicly disclosed security sample"],
  ];
  return (
    <section className="panel block trace">
      <div className="row">
        <h2>Protocol trace</h2>
        <small>{rows.length} rows</small>
        <div className="spacer" />
        <button className="sub" disabled={stage < 7} onClick={download}>
          <Download />
          Export CSV
        </button>
      </div>
      <p>
        Private simulator view · Select a row to replay it above. Error shows
        all sifted errors. Only outlined test positions count toward measured
        QBER.
      </p>
      <Group
        name="Trace filter"
        value={filter}
        onChange={setFilter}
        items={["All photons", "Sifted", "Errors", "Test sample"]}
      />
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {titles.map(([title, tip]) => (
                <th title={tip} key={title}>
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => {
              const id = p.id - 1,
                open = expanded === id;
              function expand() {
                setExpanded(open ? -1 : id);
                if (!open) inspect(id);
              }
              return (
                <Fragment key={id}>
                  <tr
                    onClick={expand}
                    className={
                      (selected === id ? "chosen " : "") +
                      (stage >= 3 && !p.matched ? "discard" : "")
                    }
                  >
                    <td>
                      <button
                        aria-expanded={open}
                        aria-label={"Photon " + p.id}
                      >
                        <ChevronDown
                          size={14}
                          style={{ transform: open ? "rotate(180deg)" : "" }}
                        />
                        {num(p.id)}
                      </button>
                    </td>
                    <td>{p.alice.bit}</td>
                    <td>{p.alice.basis}</td>
                    <td>
                      <button
                        title={p.alice.name + " · " + p.alice.angle + "°"}
                        onClick={(event) => {
                          event.stopPropagation();
                          setExpanded(id);
                          inspect(id);
                        }}
                      >
                        <Ket s={p.alice} />
                      </button>
                    </td>
                    <td>
                      {stage >= 1 && p.eve ? "◆ " + p.eve.output.basis : "—"}
                    </td>
                    <td>
                      {stage >= 1 && p.eve ? (
                        <>
                          {p.eve.output.bit} <Ket s={p.eve.resent} />
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>{stage >= 2 ? p.bob.output.basis : "—"}</td>
                    <td>{stage >= 2 ? p.bob.output.bit : "—"}</td>
                    <td className={stage >= 3 && p.matched ? "good" : ""}>
                      {stage >= 3 ? (p.matched ? "✓ Yes" : "No") : "—"}
                    </td>
                    <td className={stage >= 5 && p.error ? "warn" : ""}>
                      {stage >= 5 && p.matched
                        ? p.error
                          ? "! Error"
                          : "No"
                        : "—"}
                    </td>
                    <td>{stage >= 4 ? (p.matched ? "Keep" : "Drop") : "—"}</td>
                    <td>
                      {stage >= 5 && p.sampled ? (
                        <span className="sample">Public</span>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                  {open && (
                    <tr className="expandedRow">
                      <td colSpan={12}>
                        <div>
                          <p>
                            <b>
                              {p.alice.name} · {p.alice.angle}°
                            </b>{" "}
                            {Array.from(
                              { length: Math.min(stage + 1, 6) },
                              (_, i) =>
                                i === 1 && !p.eve ? "" : history(p, i),
                            ).join(" ")}
                          </p>
                          <button
                            className="sub"
                            onClick={() => {
                              inspect(id);
                              document.querySelector(".lab")?.scrollIntoView({
                                block: "center",
                                behavior: reduced() ? "instant" : "smooth",
                              });
                            }}
                          >
                            View path <ArrowRight />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
        {!rows.length && (
          <p className="empty">
            {stage < 5
              ? "Advance to the security check to see this filter."
              : "No photons match this filter."}
          </p>
        )}
      </div>
    </section>
  );
});
function Keys({
  result: r,
  final = false,
}: {
  result: Result;
  final?: boolean;
}) {
  const rows = final ? r.remaining : r.sifted;
  return (
    <section className="panel block">
      <div className="row">
        <h2>{final ? "Candidate strings" : "Sifted key"}</h2>
        <small>{rows.length} bits</small>
      </div>
      {[false, true].map((bob) => (
        <div className="key" key={String(bob)}>
          <b>{bob ? "Bob" : "Alice"}</b>
          <code>{bits(rows, bob) || "Empty"}</code>
          {final && <CopyButton text={bits(rows, bob)} />}
        </div>
      ))}
      {final ? (
        <>
          <p className={rows.some((p) => p.error) ? "warn" : ""}>
            {!rows.length
              ? "No candidate bits remain."
              : rows.some((p) => p.error)
                ? "The strings differ."
                : "The strings agree in this simulation."}{" "}
            {r.decision === "abort"
              ? "Abort this run. Discard both strings."
              : r.decision === "insufficient"
                ? "Insufficient evidence. Repeat with more test bits."
                : ""}{" "}
            {r.sample.length} public bits removed.
          </p>
          <p>
            For teaching only. Real QKD needs authenticated classical
            communication, error correction, verification and privacy
            amplification. Never use these strings for security.
          </p>
        </>
      ) : (
        <p>
          {r.rows.length} sent · {r.sifted.length} matching bases ·{" "}
          {r.rows.length - r.sifted.length} discarded ·{" "}
          {rate((100 * r.sifted.length) / r.rows.length)} retained
        </p>
      )}
    </section>
  );
}
function Gauge({
  result: r,
  decision = true,
}: {
  result: Result;
  decision?: boolean;
}) {
  const n = r.sample.length,
    warning = r.decision !== "below";
  return (
    <section className="panel block gauge">
      <div className="row">
        <h2>Quantum bit error rate</h2>
        <Activity className="good" />
      </div>
      <div className={"value " + (warning ? "warn" : "good")}>
        {rate(r.observed)}
        <small>Observed QBER</small>
      </div>
      {[
        ["Measured", r.observed],
        ["Expected", r.expected],
        ["Threshold", r.settings.threshold],
      ].map(([label, value], i) => (
        <div className={"meter bar" + i} key={label}>
          <span>{label}</span>
          <div>
            <i
              style={{
                width: rate(value as number | null) === "—" ? "0" : value + "%",
              }}
            />
          </div>
          <code>{rate(value as number | null)}</code>
        </div>
      ))}
      <p>
        {n} checked · {n - r.errors} matching · {r.errors} erroneous
      </p>
      {n > 0 && n < 10 && (
        <p className="warn">
          Small sample. One changed bit moves this estimate by{" "}
          {Number((100 / n).toFixed(2))} percentage points.
        </p>
      )}
      <p>
        {!n
          ? "No test bits to compare. Increase the sample or photon count."
          : "QBER = " +
            r.errors +
            " errors ÷ " +
            n +
            " checked bits × 100 = " +
            rate(r.observed)}
      </p>
      {decision && (
        <div className={"decision " + (warning ? "warn" : "good")}>
          <strong>
            {warning ? <ShieldAlert /> : <ShieldCheck />}
            {verdict[r.decision]}
          </strong>
          <p>
            {r.decision === "abort"
              ? "A disturbance has been observed in the quantum channel. Alice and Bob should abort this key-generation attempt."
              : r.decision === "below"
                ? "The sample did not exceed the selected threshold. This does not prove that an attacker is absent."
                : "No security decision is possible without compared bits."}
          </p>
        </div>
      )}
    </section>
  );
}
function Timeline({ run: r }: { run: Run }) {
  const { p, result, step } = r;
  return (
    <section className="panel block timeline">
      <div className="row">
        <h2>Protocol timeline</h2>
        <div className="spacer" />
        <small>{step < 0 ? "Standby" : num(step + 1) + " / 08"}</small>
      </div>
      <div className="steps">
        {stages.map((s, i) => (
          <button
            key={s}
            disabled={!result || !r.sequence.includes(i)}
            className={i === step ? "now" : i < step ? "done" : ""}
            onClick={() => r.jump(i)}
          >
            <code>{num(i + 1)}</code>
            {s}
          </button>
        ))}
      </div>
      <p>
        {p
          ? [
              "Each bit and each basis is chosen independently.",
              "Interception is sampled independently for each photon. Eve resends the state she measures.",
              "Bob chooses a fresh basis for each incoming photon.",
              "They announce their choices of basis, keeping the bits private.",
              "The sifted key retains only the positions prepared and measured in the same basis.",
              "Randomly selected test bits are publicly compared, then removed.",
              "Abort if the observed QBER exceeds the selected threshold.",
              "Only undisclosed sifted positions remain. Compare both remaining keys in the results.",
            ][step]
          : "Run BB84 to follow one photon through the batch. Use the timeline to pause at any available stage."}
      </p>
      {result && (
        <div className="strip" aria-label="Photon positions">
          {result.rows.map((row, i) => (
            <button
              key={i}
              aria-label={"Select position " + (i + 1)}
              title={"Photon " + (i + 1)}
              onClick={() => r.inspect(i)}
              className={
                (r.selected === i ? "picked " : "") +
                (step >= 3 && !row.matched
                  ? "drop"
                  : step >= 5 && row.sampled
                    ? "revealed"
                    : "")
              }
            >
              {step === 3
                ? row.alice.basis
                : step >= 5 && row.sampled
                  ? "×"
                  : row.alice.bit}
            </button>
          ))}
        </div>
      )}
      {step >= 3 && (
        <p>
          Authenticated public channel ·{" "}
          {step < 5
            ? "Only basis choices are announced. Faded positions have different bases."
            : "Outlined positions are disclosed and removed from the candidate."}
        </p>
      )}
    </section>
  );
}
import { Story } from "./Story";
import { defaults } from "./useRun";
export function Laboratory({ run: r }: { run: Run }) {
  const { p, result, step, running } = r;
  const finished = step === 7 && !r.revisit;
  const visited = r.revisit && !running && r.progress === 1;
  const showEve = p?.eve && r.progress >= 0.5,
    showBob = r.progress >= 0.94;
  return (
    <main className="shell">
      <div className="heading">
        <div>
          <small>03 / Quantum channel</small>
          <h1>BB84 Laboratory</h1>
        </div>
        <a className="secondary" href="#analysis">
          Security analysis <ArrowRight />
        </a>
      </div>
      <div className="guide row">
        <div>
          <b>First time? Try sending “CAT”.</b>
          <p>
            Follow Alice’s bits, see which ones Bob keeps, then compare the same
            message with and without Eve.
          </p>
        </div>
        <button
          className="primary"
          onClick={() => {
            r.setMessage("CAT");
            r.run({ ...defaults, seed: "LIGHT-102" }, true, true);
            requestAnimationFrame(() =>
              document
                .getElementById("story")
                ?.scrollIntoView({ block: "start" }),
            );
          }}
        >
          Try guided example <ArrowRight />
        </button>
        {result && (
          <button
            className="sub"
            onClick={() => {
              r.jump(7);
              requestAnimationFrame(() =>
                document.getElementById("story")?.scrollIntoView(),
              );
            }}
          >
            See my results ↓
          </button>
        )}
      </div>
      <div className="labGrid">
        <Settings run={r} />
        <section className="panel rig">
          <div className="row ribbon">
            <small className={running ? "good" : ""}>
              <Activity size={16} />
              {!p
                ? "Ready"
                : r.revisit
                  ? "Photon replay"
                  : finished
                    ? "Complete"
                    : (running ? "" : "Paused · ") + stages[step]}
            </small>
            <div className="spacer" />
            <small>
              {p
                ? "Photon " + num(p.id) + " / " + result?.rows.length
                : "Optical schematic"}
            </small>
          </div>
          <div className="playProgress">
            <i
              style={{
                width:
                  (!p
                    ? 0
                    : finished
                      ? 100
                      : r.revisit
                        ? r.fraction * 100
                        : (100 * (r.sequence.indexOf(step) + r.fraction)) /
                          (r.sequence.length - 1)) + "%",
              }}
            />
          </div>
          <Scene
            mode="lab"
            photon={p ?? null}
            playing={running}
            progress={r.progress}
            highlight={r.revisit}
            resetId={r.selected}
            control={
              result && !finished && !visited
                ? () => r.play(!running)
                : undefined
            }
          />
          <div className="readings">
            <div>
              Alice{" "}
              <code>
                {p
                  ? p.alice.bit +
                    " · " +
                    p.alice.basis +
                    " · |" +
                    p.alice.ket +
                    "⟩"
                  : "Source"}
              </code>
            </div>
            <div>
              Eve{" "}
              <code>
                {p?.eve
                  ? p.eve.output.basis +
                    (showEve
                      ? " → " +
                        p.eve.output.bit +
                        " · |" +
                        p.eve.resent.ket +
                        "⟩"
                      : " · measuring")
                  : r.config.eve
                    ? "Bypass"
                    : "Off"}
              </code>
            </div>
            <div>
              Bob{" "}
              <code>
                {p
                  ? p.bob.output.basis +
                    (showBob
                      ? " → " +
                        p.bob.output.bit +
                        " · " +
                        (p.matched ? (p.error ? "error" : "agrees") : "drop")
                      : " · waiting")
                  : "Detector"}
              </code>
            </div>
          </div>
          <div className="transport row">
            <Icon label="Restart" disabled={!result} onClick={r.restart}>
              <RotateCcw />
            </Icon>
            <Icon label="Step back" disabled={step <= 0} onClick={r.back}>
              <SkipBack />
            </Icon>
            <button
              className="primary"
              onClick={() =>
                !result
                  ? r.run()
                  : visited
                    ? r.inspect(r.selected)
                    : finished
                      ? r.replay()
                      : r.play(!running)
              }
            >
              {running ? <Pause /> : <Play />}
              {!result
                ? "Run BB84"
                : running
                  ? "Pause"
                  : finished || visited
                    ? "Replay"
                    : "Resume"}
            </button>
            <Icon label="Step forward" disabled={step >= 7} onClick={r.forward}>
              <SkipForward />
            </Icon>
            <Icon label="Replay" disabled={!result} onClick={r.replay}>
              <Repeat />
            </Icon>
            <Icon
              label="Skip to results"
              disabled={!result || finished}
              onClick={() => r.jump(7)}
            >
              <FastForward />
            </Icon>
            <div className="spacer" />
            <select
              aria-label="Simulation speed"
              value={r.speed}
              onChange={(e) => r.setSpeed(+e.target.value)}
            >
              {[0.25, 0.5, 1, 2, 4].map((x) => (
                <option key={x} value={x}>
                  {x}×
                </option>
              ))}
            </select>
          </div>
        </section>
      </div>
      {p && (
        <div className="narration" aria-live="polite">
          <b>{r.revisit ? "Photon " + num(p.id) : stages[step]}</b>
          <span>
            {history(p, r.revisit ? (showBob ? 2 : showEve ? 1 : 0) : step)}
          </span>
          {r.revisit && (
            <button className="sub" onClick={() => r.jump(step, step !== 7)}>
              Return to protocol <ArrowRight />
            </button>
          )}
        </div>
      )}
      <div className="fine">
        Schematic · Drag the optics to rotate. The threshold is a teaching
        parameter. A blank seed creates a fresh batch each run.{" "}
        {result && (
          <>
            Seed <code>{result.settings.seed}</code> · Showing one example
            {p?.error ? " with a sifted error" : ""} from the batch.
          </>
        )}
      </div>
      {result && step === 7 && <Story result={result} run={r} />}
      <Timeline run={r} />
      {result && (
        <>
          {step >= 4 && step < 7 && (
            <div className={"cols " + (step === 4 ? "single" : "")}>
              <Keys result={result} />
              {step >= 5 && <Gauge result={result} decision={step >= 6} />}
            </div>
          )}
          {step >= 7 && <Gauge result={result} />}
          <Trace
            key={result.settings.seed}
            r={result}
            stage={step}
            selected={r.selected}
            inspect={r.inspect}
          />
        </>
      )}
    </main>
  );
}
function Comparison({ pair }: { pair: Result[] }) {
  return (
    <section className="panel block">
      <h2>Paired experiments</h2>
      <p>
        Seed {pair[0].settings.seed} · Same Alice bits, Alice and Bob bases, and
        test positions. Only the attack changes.
      </p>
      <div className="scroll">
        <table className="comparison">
          <thead>
            <tr>
              <th>Metric</th>
              <th>A · Eve off</th>
              <th>B · Eve on ({pair[1].settings.coverage}%)</th>
            </tr>
          </thead>
          <tbody>
            {[
              "Sifted length",
              "Observed QBER",
              "Expected QBER",
              "Test errors",
              "Decision",
            ].map((label, i) => (
              <tr key={label}>
                <td>{label}</td>
                {pair.map((r, j) => (
                  <td key={j}>
                    {
                      [
                        r.sifted.length,
                        rate(r.observed),
                        rate(r.expected),
                        r.errors,
                        verdict[r.decision],
                      ][i]
                    }
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
export function Analysis({ run: r }: { run: Run }) {
  const result = r.step >= 5 ? r.result : null,
    c = r.config;
  const paired = (changes: Partial<typeof c>) =>
    r.run(
      { ...c, ...changes, seed: r.result?.settings.seed ?? c.seed },
      true,
      true,
    );
  const metrics = result && {
    "Photons sent": result.rows.length,
    Intercepted: result.intercepts,
    "Basis matches": result.sifted.length,
    "Sifted bits": result.sifted.length,
    "Sample size": result.sample.length,
    "Test errors": result.errors,
    "Candidate bits": result.remaining.length,
    Seed: result.settings.seed,
  };
  const summary =
    result &&
    [
      "TRACE/84 · Educational BB84",
      ...Object.entries(metrics!).map(([k, v]) => k + " " + v),
      "Eve " + (c.eve ? c.coverage + "%" : "off"),
      "Sample " + c.sample + "%",
      "Threshold " + c.threshold + "%",
      "Observed QBER " + rate(result.observed),
      "Expected " + rate(result.expected),
      verdict[result.decision],
    ].join("\n");
  return (
    <main className="shell analysis">
      <div className="heading">
        <div>
          <small>04 / Security check</small>
          <h1>Security Analysis</h1>
        </div>
        <a className="secondary" href="#lab">
          Back to lab <ArrowRight />
        </a>
      </div>
      <div className="panel block row experiment">
        <Toggle
          label="Eve mode"
          value={c.eve}
          onChange={(eve) => paired({ eve })}
        />
        <Range
          label="Interception coverage"
          value={c.coverage}
          disabled={!c.eve}
          onChange={(coverage) => paired({ coverage })}
        />
        <button
          className="primary"
          onClick={() => r.run({ ...c, seed: "" }, true, !!r.pair)}
        >
          <Shuffle />
          Fresh run
        </button>
        <button
          className="secondary"
          onClick={() => {
            if (result) r.compare();
            else r.run(c, true, true);
            requestAnimationFrame(() =>
              document
                .querySelector(".comparison")
                ?.scrollIntoView({ block: "center" }),
            );
          }}
        >
          <GitCompareArrows />
          Compare runs
        </button>
        {summary && <CopyButton label="Copy summary" text={summary} />}
      </div>
      {!result ? (
        <div className="panel block empty">
          <Activity size={36} />
          <h2>Ready for a security check</h2>
          <p>
            Generate a batch or finish the current timeline to compare a public
            sample.
          </p>
          <button
            className="primary"
            onClick={() => (r.result ? r.jump(7) : r.run(c, true))}
          >
            Run security check <ArrowRight />
          </button>
        </div>
      ) : (
        <>
          {r.pair && <Comparison pair={r.pair} />}
          <div className="cols">
            <Gauge result={result} />
            <section className="panel block">
              <h2>Transmission record</h2>
              <div className="metrics">
                {Object.entries(metrics!).map(([k, v]) => (
                  <div key={k}>
                    <small>{k}</small>
                    <code>{v}</code>
                  </div>
                ))}
              </div>
            </section>
          </div>
          <section className="panel block">
            <h2>Why the rates differ</h2>
            <p>
              Eve guesses the wrong basis about half the time. When she does,
              Bob has a 50% chance of a wrong bit at a matching position. Full
              interception therefore predicts ½ × ½ = 25% on average.
            </p>
            <p>
              Expected QBER = 25% × {c.eve ? c.coverage : 0}% coverage ={" "}
              {rate(result.expected)}. The observed rate uses just{" "}
              {result.sample.length} randomly disclosed bits. Small samples
              fluctuate and can miss an attack. The {c.threshold}% threshold is
              adjustable for teaching and has no universal security guarantee.
            </p>
          </section>
          <Story result={result} run={r} />
        </>
      )}
    </main>
  );
}
