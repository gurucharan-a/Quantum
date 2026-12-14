import { useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  BookOpen,
  GraduationCap,
  Check,
  X,
  RotateCcw,
  ScanLine,
  Lightbulb,
  ChevronRight,
} from "lucide-react";
import {
  allStates,
  prepare,
  measure,
  type Basis,
  type Bit,
  type Measurement,
} from "./quantum";
import { Scene } from "./Scene";
import { Group, Ket, num } from "./ui";
const bases = ["+", "×"] as const;
const label = (v: Basis) => (v === "+" ? "+ Rectilinear" : "× Diagonal");
export function Explorer() {
  const [basis, setBasis] = useState<Basis>("+"),
    [bit, setBit] = useState<Bit>(0),
    [read, setRead] = useState<Basis>("×");
  const [result, setResult] = useState<Measurement | null>(null),
    [history, setHistory] = useState<Bit[]>([]);
  function reset() {
    setResult(null);
    setHistory([]);
  }
  const state = prepare(basis, bit),
    display = result?.output ?? state;
  const same = basis === read;
  function detect() {
    const m = measure(state, read, Math.random());
    setResult(m);
    setHistory((h) => [...h, m.output.bit]);
  }
  return (
    <main className="shell">
      <div className="heading">
        <div>
          <small>02 / One photon</small>
          <h1>Photon Explorer</h1>
        </div>
        <a href="#lab" className="secondary">
          BB84 Laboratory <ArrowRight />
        </a>
      </div>
      <p className="lead">
        A qubit is a two-level quantum system. Here one photon carries it.
        Choose a way to encode a bit, then choose how to read it.
      </p>
      <div className="exploreGrid">
        <section className="panel block">
          <small>01 / Prepare</small>
          <h2>Set the polarization</h2>
          <label>Encoded bit</label>
          <Group
            name="Encoded bit"
            value={bit}
            items={[0, 1] as const}
            onChange={(v) => {
              reset();
              setBit(v);
            }}
          />
          <label>Preparation basis</label>
          <Group
            name="Preparation basis"
            items={bases}
            format={label}
            value={basis}
            onChange={(v) => {
              reset();
              setBasis(v);
            }}
          />
          <p>
            This photon is prepared with {state.name.toLowerCase()}{" "}
            polarization. Its field points along the {state.angle}° axis.
          </p>
        </section>
        <section className="panel rig">
          <div className="ribbon row">
            <small>{result ? "After projection" : "Prepared qubit"}</small>
            <div className="spacer" />
            <code>
              {display.basis} · {display.name} · {display.angle}°
            </code>
          </div>
          <Scene mode="explorer" state={display} />
        </section>
        <section className="panel block">
          <small>02 / Measure</small>
          <h2>Choose a detector</h2>
          <label>Measurement basis</label>
          <Group
            name="Measurement basis"
            items={bases}
            format={label}
            value={read}
            onChange={(v) => {
              reset();
              setRead(v);
            }}
          />
          {[0, 1].map((v) => {
            const percent = same ? (v === bit ? 100 : 0) : 50;
            return (
              <div className="meter" key={v}>
                <span>Outcome {v}</span>
                <div>
                  <i style={{ width: percent + "%" }} />
                </div>
                <code>{percent}%</code>
              </div>
            );
          })}
          <button
            className="primary"
            onClick={() => (result ? setResult(null) : detect())}
          >
            {result ? <RotateCcw /> : <ScanLine />}
            {result ? "Fresh photon" : "Measure photon"}
          </button>
          <div aria-live="polite">
            {result ? (
              <p className="outcome" key={history.length}>
                Bit {result.output.bit} · <Ket s={result.output} />{" "}
                {same
                  ? "The matching basis preserved the state."
                  : "One random draw. Measurement projects the state onto the chosen axis."}
              </p>
            ) : (
              <p>
                {same
                  ? "Same basis. The encoded bit is certain."
                  : "Different bases. Either answer is equally likely for each fresh photon."}
              </p>
            )}
          </div>
        </section>
      </div>
      <div className="fine">
        Schematic of the electric field · Angles are shown end-on in the
        circular indicator.{" "}
        {history.length > 0 && (
          <>
            Trials {history.length} · Zeros {history.filter((x) => !x).length} ·
            Ones {history.filter(Boolean).length}
          </>
        )}
      </div>
      <section className="panel block">
        <h2>Two ways to read light</h2>
        <p>
          Think of two different ways of asking a photon what information it
          carries. The answer depends on which measurement basis you use.
        </p>
        <div className="stateGallery">
          {allStates.map((s) => (
            <button
              key={s.ket}
              aria-pressed={s.ket === state.ket}
              onClick={() => {
                reset();
                setBasis(s.basis);
                setBit(s.bit);
              }}
            >
              <span
                className="axis"
                style={{ transform: "rotate(" + -s.angle + "deg)" }}
              />
              <span>
                <Ket s={s} /> {s.name}
                <small>
                  {s.basis} basis · {s.angle === 45 ? "+" : ""}
                  {s.angle}° · bit {s.bit}
                </small>
              </span>
            </button>
          ))}
        </div>
        <p>
          The axes in each pair are perpendicular. A state in one pair has equal
          overlap with both axes of the other pair. This is why the two
          measurement choices are incompatible. A measurement selects a state in
          the detector’s pair, so switching bases can change what a later
          detector sees.
        </p>
      </section>
    </main>
  );
}
const lessons = [
  [
    "Classical bits",
    "A switch can be off or on. A classical bit uses two distinguishable values in the same way. Try toggling the lamp.",
    "A string of bits can represent a number, a letter or a key. A classical bit can in principle be read and copied without changing it.",
    "Switch the lamp",
  ],
  [
    "What is a qubit?",
    "A qubit is a quantum system with two levels. It can also be in a combination of the two basis states, called a superposition.",
    "In the horizontal and vertical basis, a diagonal photon is a superposition with equal probabilities. One measurement still yields one outcome. The same diagonal photon gives a predictable answer in its own basis.",
    "Prepare a qubit",
  ],
  [
    "Photon polarization",
    "A photon is one quantum of light. Its polarization describes how its electric field is oriented. BB84 uses horizontal, vertical and two diagonal directions.",
    "The two directions in a basis are perfectly distinguishable. Rotating the pair by 45° gives the other BB84 basis. The wave is a field schematic, not the photon’s physical outline.",
    "Rotate a field",
  ],
  [
    "Quantum measurement",
    "The detector asks one of two questions. A matching basis reads the original bit reliably. The other basis gives either bit with equal probability.",
    "An ideal projective measurement leaves the measured system in the state associated with the outcome. A real photodetector may absorb the photon entirely. Eve must therefore prepare a replacement.",
    "Try measuring",
  ],
  [
    "No-cloning theorem",
    "Eve cannot make a perfect spare copy of any unknown qubit and send the original on undisturbed. She could copy a known state, but she does not know Alice’s choices.",
    "A universal copier would have to preserve overlaps between possible inputs. Two copies would square those overlaps. These agree only for identical or orthogonal states, which excludes the full set of BB84 states.",
    "Inspect the states",
  ],
  [
    "How BB84 works",
    "Alice and Bob want a shared secret key. Alice sends randomly encoded bits. Bob independently chooses how to read each one. They publicly compare their choices of basis and keep only matches.",
    "They reveal a random subset to estimate errors, discard those public bits, and abort if the disturbance is too high. Real systems authenticate the discussion, reconcile errors, verify agreement and compress the key for privacy. BB84 distributes keys. It does not send the message itself.",
    "Run BB84",
  ],
  [
    "Eavesdropping",
    "Eve guesses a basis, measures and sends a replacement. A wrong guess can change the state. Even when Bob uses Alice’s basis, he can then get a different bit.",
    "Eve sometimes guesses correctly. Even a wrong guess can leave Bob with a matching bit by chance. Detecting interference requires statistics and does not identify a culprit.",
    "Try Eve mode",
  ],
  [
    "Reading QBER",
    "Compare the publicly tested bits. The fraction that disagree is the quantum bit error rate. A high rate warns Alice and Bob to abandon this attempt.",
    "QBER = errors ÷ tested bits × 100%. With full interception, Eve chooses the wrong basis half the time, then Bob gets a wrong bit half the time. This predicts 25% on average. Noise can also cause errors in real channels.",
    "Compare runs",
  ],
];
const glossary = [
  ["Qubit", "A two-level quantum system used to carry information."],
  ["Photon", "One quantum of light."],
  [
    "Polarization",
    "The orientation of the electric field for the linear states shown here.",
  ],
  ["Rectilinear basis", "The horizontal and vertical pair (+)."],
  ["Diagonal basis", "The +45° and −45° pair (×)."],
  ["Quantum measurement", "Reading an outcome in a chosen basis."],
  [
    "State collapse",
    "Updating the state to the outcome of an ideal projective measurement.",
  ],
  [
    "Quantum no-cloning theorem",
    "No process can perfectly duplicate every arbitrary unknown quantum state.",
  ],
  [
    "Eavesdropper",
    "Someone trying to learn private information. Here she is called Eve.",
  ],
  [
    "Basis reconciliation",
    "Comparing basis choices over an authenticated public channel.",
  ],
  [
    "Sifted key",
    "Bits kept where the sender and receiver chose matching bases.",
  ],
  ["QBER", "Quantum bit error rate, estimated here from the disclosed sample."],
  ["Quantum channel", "The physical path carrying quantum states."],
  [
    "Classical channel",
    "Public communication that others can hear. Authentication prevents them from passing off changes as genuine messages.",
  ],
];
function Visual({ id }: { id: number }) {
  const [v, set] = useState(false);
  if (!id)
    return (
      <button className="lamp" onClick={() => set(!v)}>
        <Lightbulb className={v ? "good" : ""} size={48} />
        {v ? "1 · On" : "0 · Off"}
      </button>
    );
  if (id === 5)
    return (
      <div className="lessonFlow">
        {[
          "Prepare",
          "Send",
          "Measure",
          "Compare bases",
          "Sift",
          "Test sample",
          "Decide",
          "Remove sample",
        ].map((s, i) => (
          <span key={s}>
            <small>{num(i + 1)}</small>
            {s}
          </span>
        ))}
      </div>
    );
  if (id === 2) return <Scene mode="explorer" state={allStates[2]} />;
  if (id === 6)
    return (
      <div className="flow">
        <span>Alice |H⟩</span>→<span className="warn">Eve × → |D⟩</span>→
        <span>Bob + → 0 or 1</span>
      </div>
    );
  if (id === 7)
    return (
      <div className="flow">
        <code>0 1 0 1</code>
        <code>
          0 <b className="warn">0</b> 0 1
        </code>
        1 error in 4 → 25%
      </div>
    );
  if (id === 4)
    return (
      <div className="flow">
        <span>Unknown |ψ⟩</span>→<s>Perfect copier</s>→<span>Two copies?</span>
        <X className="warn" />
      </div>
    );
  return (
    <button className="flow" onClick={() => set(!v)}>
      <span>
        <i className="axis" style={{ transform: "rotate(-45deg)" }} /> |D⟩
      </span>{" "}
      → <span>{v ? "+" : "×"} detector</span> →{" "}
      {v ? "50% zero · 50% one" : "100% zero"} <RotateCcw size={16} />
    </button>
  );
}
const questions: [string, string[], number, string][] = [
  [
    "Alice sends a diagonal photon. Bob measures in the rectilinear basis. What can he get?",
    [
      "Always the encoded bit",
      "Either bit with equal probability",
      "No result",
    ],
    1,
    "A diagonal state has equal overlap with horizontal and vertical states.",
  ],
  [
    "Can Eve introduce errors by choosing the wrong basis?",
    [
      "Yes, her replacement can have a different polarization",
      "No, she only reads a bit",
      "She always flips the bit",
    ],
    0,
    "The replacement can make Bob’s result random, even in Alice’s original basis.",
  ],
  [
    "Why discard different Alice and Bob bases?",
    [
      "To hide the bases",
      "To remove every possible error",
      "Their results lack reliable correlation",
    ],
    2,
    "Different bases give random results, even on an ideal channel.",
  ],
  [
    "What does a QBER near 25% suggest in a large, ideal full-interception trial?",
    [
      "It proves who the attacker is",
      "It fits random-basis intercept and resend",
      "A quarter of the photons vanished",
    ],
    1,
    "Half wrong guesses multiplied by half wrong outcomes gives a quarter on average.",
  ],
  [
    "Why remove the public test bits?",
    [
      "Anyone listening now knows them",
      "They were all measured incorrectly",
      "They no longer have a basis",
    ],
    0,
    "Revealed bits cannot contribute fresh secret information.",
  ],
];
function Quiz() {
  const [i, next] = useState(0),
    [choice, select] = useState<number | null>(null),
    [score, set] = useState(0);
  const q = questions[i];
  function restart() {
    next(0);
    select(null);
    set(0);
  }
  return (
    <section className="panel block quiz">
      <div className="row">
        <small>
          {q ? "Question " + num(i + 1) + " / 05" : "Challenge complete"}
        </small>
        <div className="spacer" />
        <code>Score {score} / 5</code>
      </div>
      {q ? (
        <>
          <h2>{q[0]}</h2>
          {q[1].map((o, j) => (
            <button
              className={
                "answer " +
                (choice === null
                  ? ""
                  : j === q[2]
                    ? "correct"
                    : choice === j
                      ? "incorrect"
                      : "")
              }
              key={o}
              disabled={choice !== null}
              onClick={() => {
                select(j);
                if (j === q[2]) set(score + 1);
              }}
            >
              <code>{"ABC"[j]}</code>
              {o}
              {choice !== null &&
                (j === q[2] ? <Check /> : choice === j ? <X /> : null)}
            </button>
          ))}
          {choice !== null && (
            <p aria-live="polite">
              <b>{choice === q[2] ? "Correct." : "Not quite."}</b> {q[3]}
            </p>
          )}
        </>
      ) : (
        <>
          <h2>{score} out of 5</h2>
          <p>
            {score === 5
              ? "You traced every step correctly. Try a paired experiment in the laboratory."
              : "Revisit the lessons to reinforce the steps you missed."}
          </p>
        </>
      )}
      <div className="row">
        <button className="sub" onClick={restart}>
          <RotateCcw />
          Restart challenge
        </button>
        <div className="spacer" />
        {q && choice !== null && (
          <button
            className="primary"
            onClick={() => {
              next(i + 1);
              select(null);
            }}
          >
            {i === 4 ? "Finish" : "Next question"} <ArrowRight />
          </button>
        )}
      </div>
    </section>
  );
}
export function Learn({ bb84 }: { bb84: boolean }) {
  const [id, choose] = useState(bb84 ? 5 : 0),
    [tab, setTab] = useState("Lessons");
  const lesson = lessons[id];
  return (
    <main className="shell">
      <div className="heading">
        <div>
          <small>05 / Field guide</small>
          <h1>Learn &amp; Challenge</h1>
        </div>
        <Group
          name="Learning mode"
          value={tab}
          onChange={setTab}
          items={["Lessons", "Glossary", "Challenge"]}
        />
      </div>
      <div hidden={tab !== "Challenge"}>
        <Quiz />
      </div>
      {tab === "Glossary" ? (
        <div className="panel block glossary">
          {glossary.map(([term, def]) => (
            <div key={term}>
              <h3>{term}</h3>
              <p>{def}</p>
            </div>
          ))}
        </div>
      ) : (
        tab === "Lessons" && (
          <div className="lessons">
            <aside className="panel">
              {lessons.map(([name], i) => (
                <button
                  key={name}
                  aria-pressed={id === i}
                  onClick={() => choose(i)}
                >
                  <code>{num(i + 1)}</code>
                  {name}
                </button>
              ))}
              <button onClick={() => setTab("Challenge")}>
                <GraduationCap />
                Take the challenge
              </button>
            </aside>
            <section key={id} className="panel block lesson">
              <small>Lesson {num(id + 1)} / 08</small>
              <h2>{lesson[0]}</h2>
              <p>{lesson[1]}</p>
              <div className="visual">
                <Visual id={id} />
              </div>
              <details>
                <summary>Go deeper</summary>
                <p>{lesson[2]}</p>
              </details>
              <div className="row">
                <a
                  className="sub"
                  href={id === 7 ? "#analysis" : id >= 5 ? "#lab" : "#explorer"}
                >
                  {lesson[3]} <ArrowRight />
                </a>
                <div className="spacer" />
                <button
                  className="primary"
                  onClick={() =>
                    id < 7 ? choose(id + 1) : setTab("Challenge")
                  }
                >
                  {id === 7 ? "Start challenge" : "Next lesson"}
                  <ChevronRight />
                </button>
              </div>
            </section>
          </div>
        )
      )}
    </main>
  );
}
