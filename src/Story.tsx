import { useState } from "react";
import { bits, rate, type Result, type Photon } from "./quantum";
import { decode, binary } from "./message";
import { CopyButton } from "./ui";
import type { Run } from "./useRun";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

function Strings({
  rows,
  title,
  raw = false,
  copy = false,
}: {
  rows: Photon[];
  title: string;
  raw?: boolean;
  copy?: boolean;
}) {
  const lines = [
    ["Alice", bits(rows)],
    ["Bob", bits(rows, true)],
  ];
  if (raw)
    lines.push(["Eve", rows.map((p) => p.eve?.output.bit ?? "·").join("")]);
  return (
    <div className="strings">
      <h3>
        {title} <small>{rows.length} positions</small>
      </h3>
      {lines.map(([name, s], n) => (
        <div className="bitline" key={name}>
          <b>{name}</b>
          <code>
            {s
              ? Array.from(s, (bit, i) => {
                  const row = rows[i],
                    bad = n === 1 && row.error;
                  return (
                    <span
                      key={i}
                      title={
                        "Photon " + row.id + (bad ? " · different bit" : "")
                      }
                      className={
                        bad
                          ? "badbit"
                          : raw && !row.matched
                            ? "oldbit"
                            : !copy && row.sampled
                              ? "testbit"
                              : ""
                      }
                    >
                      {bit}
                    </span>
                  );
                })
              : "None"}
          </code>
          {copy && <CopyButton text={s} />}
        </div>
      ))}
    </div>
  );
}
const outcome = (p: Photon) =>
  !p.matched ? "Drop" : p.sampled ? "Test" : "Keep";
function MapBits({ result: r }: { result: Result }) {
  const [index, select] = useState(0);
  const cursor = Math.min(index, r.rows.length - 1),
    p = r.rows[cursor],
    start = Math.floor(cursor / 12) * 12;
  const slice = r.rows.slice(start, start + 12);
  return (
    <div className="bitmap">
      <div className="row">
        <h3>Which photons made the key?</h3>
        <div className="spacer" />
        <button
          aria-label="Previous positions"
          disabled={start === 0}
          onClick={() => select(start - 12)}
        >
          <ChevronLeft />
        </button>
        <code>
          {start + 1}–{start + slice.length} / {r.rows.length}
        </code>
        <button
          aria-label="Next positions"
          disabled={start + 12 >= r.rows.length}
          onClick={() => select(start + 12)}
        >
          <ChevronRight />
        </button>
      </div>
      <p>
        Choose a column to see why it was kept, dropped or tested. A basis is a
        pair of directions used to send or read light. + and × are the two
        choices.
      </p>
      <div className="maproll">
        <div className="labels">
          {[
            "Photon",
            "Alice’s bit",
            "Alice’s basis",
            "Eve’s bit",
            "Bob’s basis",
            "Bob’s bit",
            "Action",
          ].map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
        {slice.map((q) => (
          <button
            key={q.id}
            aria-label={"Explain photon " + q.id}
            aria-pressed={p === q}
            onClick={() => select(q.id - 1)}
            className={outcome(q)}
          >
            <span>{q.id}</span>
            <span>{q.alice.bit}</span>
            <span>{q.alice.basis}</span>
            <span>{q.eve?.output.bit ?? "·"}</span>
            <span>{q.bob.output.basis}</span>
            <span className={q.error ? "badbit" : ""}>{q.bob.output.bit}</span>
            <span>{outcome(q)}</span>
          </button>
        ))}
      </div>
      <p className="reason">
        <strong>
          Photon {p.id} · {outcome(p)}.{" "}
        </strong>
        Alice sent {p.alice.bit} using {p.alice.basis}.{" "}
        {p.eve
          ? "Eve read " +
            p.eve.output.bit +
            " using " +
            p.eve.output.basis +
            " and sent a replacement. "
          : ""}
        Bob read {p.bob.output.bit} using {p.bob.output.basis}.{" "}
        {!p.matched
          ? "Different bases mean Bob’s answer is random relative to Alice’s. Even a lucky match is discarded."
          : "Their bases match, so this bit survives sifting. " +
            (p.sampled
              ? "They revealed it to test the channel, so it leaves the key."
              : "It stays in the remaining key.") +
            (p.error
              ? " Eve used the other basis and Bob got the wrong bit."
              : " Their values agree.")}
      </p>
    </div>
  );
}
export function Story({ run, result: r }: { run: Run; result: Result }) {
  const rows = r.remaining,
    bad = rows.filter((p) => p.error),
    capacity = Math.floor(rows.length / 8);
  const text = run.message,
    valid = /^[ -~]*$/.test(text) && text.length <= capacity;
  const data = decode(r, text);
  const opposite = () =>
    run.run({ ...r.settings, eve: !r.settings.eve }, true, true);
  return (
    <section className="panel block story" id="story">
      <div className="row">
        <small>
          Read the results · Eve{" "}
          {r.settings.eve
            ? "on · " + r.settings.coverage + "% coverage"
            : "off"}
        </small>
        <div className="spacer" />
        <button className="secondary" onClick={opposite}>
          Same photons · Turn Eve {r.settings.eve ? "off" : "on"} <ArrowRight />
        </button>
      </div>
      <h2>
        {!rows.length
          ? "No private bits remain"
          : bad.length
            ? "Bob’s key differs in " +
              bad.length +
              (bad.length === 1 ? " place" : " places")
            : "Bob recovered every remaining bit"}
      </h2>
      <p>
        {r.intercepts === 0
          ? "No photons were intercepted. With matching bases, Bob always reads Alice’s bit in this ideal lab."
          : "Eve intercepted " +
            r.intercepts +
            " photons. She guessed the wrong basis " +
            r.rows.filter((p) => p.eve?.random).length +
            " times. A wrong guess can change a bit, but sometimes Bob still gets the right answer."}
      </p>
      <div className="numbers">
        {[
          ["Sent", r.rows.length],
          ["Dropped", r.rows.length - r.sifted.length],
          ["Sifted", r.sifted.length],
          ["Public tests", r.sample.length],
          ["Bits left", rows.length],
          ["Test error rate", rate(r.observed)],
        ].map(([k, v]) => (
          <div key={k}>
            <small>{k}</small>
            <code>{v}</code>
          </div>
        ))}
      </div>
      <p className={r.decision === "below" ? "good" : "warn"}>
        {r.decision === "abort"
          ? "Stop and discard this key."
          : r.decision === "insufficient"
            ? "No test bits. Repeat with a larger sample."
            : "The sample passed the teaching threshold. It can still miss errors."}{" "}
        {r.sample.length > 0 && (
          <>
            {" "}
            {r.errors} of {r.sample.length} public bits differed (
            {rate(r.observed)} QBER). The threshold is {r.settings.threshold}%.
          </>
        )}
      </p>
      <div className="row jump">
        <button
          className="sub"
          onClick={() => document.querySelector(".bitmap")?.scrollIntoView()}
        >
          Inspect photons ↓
        </button>
        <button
          className="sub"
          onClick={() => document.getElementById("keys")?.scrollIntoView()}
        >
          Compare keys ↓
        </button>
        <button
          className="sub"
          onClick={() => document.getElementById("letters")?.scrollIntoView()}
        >
          Decode message ↓
        </button>
      </div>
      <h3>1 · What Alice sent</h3>
      <p>
        Alice starts with random bits. She and Bob build a key together from the
        ones they can reliably compare. Dim bits are dropped, underlined bits
        are public tests, and boxed bits show where Bob disagrees despite a
        matching basis. A dot means Eve did not intercept that photon.
      </p>
      <Strings rows={r.rows} raw title="Before sifting" />
      <MapBits result={r} />
      <h3 id="keys">2 · From matching bases to a key</h3>
      <p>
        They announce only their bases and keep the {r.sifted.length} positions
        where the bases match. This is called sifting. Then they reveal{" "}
        {r.sample.length} random bits to check for errors. Everyone can hear
        those bits, so they remove them.
      </p>
      <Strings rows={r.sifted} title="Sifted bits" />
      <Strings rows={rows} copy title="Remaining key" />
      <p>
        Inside the simulator we can see both keys.{" "}
        {rows.length > 0 && (
          <>
            {bad.length} of {rows.length} remaining bits differ (
            {rate((bad.length * 100) / rows.length)}).{" "}
            {bad.length > 0 && (
              <>
                Changed key positions ·{" "}
                {bad.map((p) => rows.indexOf(p) + 1).join(", ")}.{" "}
              </>
            )}
          </>
        )}
        This private comparison is separate from the public test error rate.
      </p>
      <h3 id="letters">3 · What message does Bob read?</h3>
      <p>
        BB84 creates a key. Sending a message comes next. Try up to {capacity}{" "}
        printable English characters, using eight key bits per character. This
        preview shows what would happen if Alice and Bob used the remaining bits
        immediately, even if they should abort.
      </p>
      {capacity > 0 ? (
        <>
          <label className="msgLabel">
            Alice’s message
            <input
              aria-label="Alice’s message"
              value={text}
              onChange={(e) => run.setMessage(e.target.value)}
              placeholder="Type a message"
            />
          </label>
          {!valid && (
            <p className="warn">
              Use up to {capacity} printable ASCII characters. For a longer
              message, send more photons.{" "}
              <button
                className="sub"
                onClick={() => run.setMessage("CAT".slice(0, capacity))}
              >
                Try “{"CAT".slice(0, capacity)}”
              </button>
            </p>
          )}
        </>
      ) : (
        <p className="warn">
          One character needs eight undisclosed bits. Send more photons or
          reveal fewer bits.
        </p>
      )}
      {valid && text && run.pair && (
        <div className="msgPair">
          {run.pair.map((res, j) => {
            const decoded = decode(res, text)!,
              changed = decoded.filter((d) => d.changed).length;
            return (
              <div key={j}>
                <small>
                  {j
                    ? "With Eve · " + res.settings.coverage + "%"
                    : "Without Eve"}{" "}
                  · Bob reads
                </small>
                <output>
                  {decoded.map((d, i) => (
                    <span className={d.changed ? "badbit" : ""} key={i}>
                      {d.received}
                    </span>
                  ))}
                </output>
                <p>
                  {changed} of {text.length} characters changed ·{" "}
                  {rate((changed * 100) / text.length)}
                  <br />
                  Public test · {res.errors}/{res.sample.length || "—"} errors ·{" "}
                  {rate(res.observed)} QBER
                </p>
                <p>
                  Remaining key · {res.remaining.filter((p) => p.error).length}/
                  {res.remaining.length} bits differ ·{" "}
                  {rate(
                    (100 * res.remaining.filter((p) => p.error).length) /
                      res.remaining.length,
                  )}
                </p>
                <strong className={res.decision === "below" ? "good" : "warn"}>
                  {res.decision === "abort"
                    ? "Abort · preview only"
                    : res.decision === "below"
                      ? "Sample passed"
                      : "Insufficient sample"}
                </strong>
              </div>
            );
          })}
        </div>
      )}
      {data && text && (
        <>
          <p>
            Both trials use the same starting bits, receiver bases and test
            positions. Only the interception setting changes. A changed bit
            outside the message leaves the text intact. Brackets show bytes that
            cannot be printed.
          </p>
          <details>
            <summary>
              How the key changes each letter · Eve{" "}
              {r.settings.eve ? "on" : "off"}
            </summary>
            <p>
              Each letter has an eight-bit code. A key bit of 1 flips the
              corresponding bit. A 0 leaves it alone. This is called XOR. Bob
              uses his key to undo the flips. A different key bit leaves a flip
              behind.
            </p>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {[
                      "Letter",
                      "Original",
                      "Alice key",
                      "Encrypted",
                      "Bob key",
                      "Decoded",
                      "Read",
                    ].map((k) => (
                      <th key={k}>{k}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.map((d, i) => (
                    <tr key={i} className={d.changed ? "warn" : ""}>
                      <td>{d.char}</td>
                      <td>{binary(d.char.charCodeAt(0))}</td>
                      <td>{d.alice}</td>
                      <td>{d.cipher}</td>
                      <td>{d.bob}</td>
                      <td>{binary(d.value)}</td>
                      <td>{d.received}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
      <p>
        Teaching preview only. Real systems must authenticate the discussion,
        correct errors, verify the keys and apply privacy amplification. Never
        use these bits for real messages.
      </p>
    </section>
  );
}
