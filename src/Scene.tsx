import { useEffect, useState, useRef } from "react";
import {
  Pause,
  Play,
  RotateCcw,
  Focus,
  Minus,
  Plus,
  X,
  Scan,
  Orbit,
} from "lucide-react";
import type { Frame, Controller, View, Mode } from "./sceneTypes";
import {
  allStates,
  prepare,
  measure,
  type State,
  type Photon,
} from "./quantum";
import { Icon, Toggle, Ket } from "./ui";
let optics:
  | Promise<{ mount: (host: HTMLDivElement, f: Frame) => Controller }>
  | undefined;
const load = () =>
  (optics ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const inline = document.getElementById("offline-optics");
    if (inline) {
      script.text = inline.textContent || "";
      document.head.append(script);
      resolve((window as any).Optics);
      return;
    }
    script.src = "./optics.js";
    script.onload = () => resolve((window as any).Optics);
    script.onerror = reject;
    document.head.append(script);
  }));
export const reduced = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;
function fallback(host: HTMLDivElement): Controller {
  const el = document.createElement("canvas");
  host.prepend(el);
  const ctx = el.getContext("2d")!;
  let zoom = 1;
  return {
    reset: () => (zoom = 1),
    zoom: (k) => (zoom = Math.min(3, Math.max(0.7, zoom * k))),
    dispose: () => el.remove(),
    render: (f) => {
      const w = (el.width = host.clientWidth),
        h = (el.height = host.clientHeight);
      const x = (f.progress - 0.5) * 8,
        y = h / 2,
        scale =
          Math.min(
            w / (f.mode === "explorer" ? 9 : f.view === "Channel" ? 17 : 7),
            h / 5,
          ) * zoom;
      const shift =
        f.view === "Alice"
          ? -5
          : f.view === "Bob"
            ? 5
            : f.view === "Follow"
              ? x
              : 0;
      ctx.translate(w / 2 - shift * scale, y);
      ctx.scale(scale, scale);
      function line(
        color: string,
        a: number,
        b: number,
        c: number,
        d: number,
        width = 0.018,
      ) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(a, b);
        ctx.lineTo(c, d);
        ctx.stroke();
      }
      for (let i = -10; i <= 10; i++)
        line("#162829", i * 0.83, -4, i * 1.46, 4);
      line("#65ddba", -4, 0, 4, 0);
      for (let k = 0; k < 16; k++) {
        ctx.beginPath();
        ctx.strokeStyle = "#65ffce78";
        ctx.lineWidth = 0.013;
        for (let i = -4; i <= 4; i += 0.035) {
          const theta =
            ((i > 0 && x >= 0 && f.photon?.eve ? f.photon.eve.resent : f.state)
              .angle *
              Math.PI) /
            180;
          const amp =
            0.88 *
            Math.sin(i * 3.6 - f.time * 3 + k * 0.044) *
            Math.cos(i * 0.32);
          ctx.lineTo(
            i + 0.25 * amp * Math.cos(theta),
            amp * (Math.sin(theta) + 0.23 * Math.cos(theta)),
          );
        }
        ctx.stroke();
      }
      if (f.mode !== "explorer")
        for (const s of [-1, 1]) {
          ctx.fillStyle = "#1e313f";
          ctx.fillRect(5.6 * s - 1.52, -1, 3.04, 2);
          for (let i = 0; i < 8; i++)
            line(
              i === 2 ? "#72ebff" : "#5d7785",
              s * (4.1 + i * 0.16),
              -0.98,
              s * (4.1 + i * 0.16),
              0.98,
              0.065,
            );
        }
      if (f.photon?.eve) line("#ff9966", 0, -1, 0, 1, 0.21);
      const angle =
        ((x >= 0 && f.photon?.eve ? f.photon.eve.resent : f.state).angle *
          Math.PI) /
        180;
      ctx.shadowColor = "#64ffcf";
      ctx.shadowBlur = 15;
      line("#efffff", x - 0.14, 0, x + 0.14, 0, 0.15);
      line(
        "#fff",
        x - Math.cos(angle),
        Math.sin(angle),
        x + Math.cos(angle),
        -Math.sin(angle),
        0.045,
      );
      for (const [name, val] of [
        ["alice", -5.6],
        ["bob", 5.6],
        ["ph", x],
      ] as const) {
        host.style.setProperty(
          "--" + name + "x",
          w / 2 + (val - shift) * scale + "px",
        );
        host.style.setProperty(
          "--" + name + "y",
          y + (name === "ph" ? 0 : 1.32 * scale) + "px",
        );
      }
    },
  };
}
export function demoPhoton(eve: boolean): Photon {
  const alice = prepare("+", 1),
    m = measure(alice, "×", Math.random()),
    bob = measure(eve ? m.output : alice, "+", Math.random());
  return {
    id: 1,
    alice,
    eve: eve ? { ...m, resent: m.output } : null,
    bob,
    matched: true,
    error: bob.output.bit !== alice.bit,
    sampled: false,
  };
}
type Props = {
  mode: Mode;
  photon?: Photon | null;
  state?: State;
  playing?: boolean;
  progress?: number;
  highlight?: boolean;
  resetId?: number;
  control?: () => void;
};
export function Scene({
  mode,
  photon = null,
  state,
  playing,
  progress,
  highlight = false,
  resetId = 0,
  control,
}: Props) {
  const hero = mode === "hero",
    lab = mode === "lab",
    explorer = mode === "explorer";
  const [active, setActive] = useState(!reduced()),
    [demo, setDemo] = useState(() => demoPhoton(false)),
    [view, setView] = useState<View>("Channel"),
    [detail, setDetail] = useState(false),
    [ready, setReady] = useState("loading"),
    [full, setFull] = useState(false);
  const [segment, setSegment] = useState(0);
  const host = useRef<HTMLDivElement>(null),
    controller = useRef<Controller | null>(null);
  const p = hero ? demo : photon;
  const run = playing ?? active;
  const current = state ?? p?.alice ?? allStates[1];
  const frame = useRef<Frame>({
    playing: run,
    time: 0,
    progress: 0.39,
    photon: p,
    state: current,
    mode,
    view,
    highlight,
  });
  const dirty = useRef(2);
  const wake = useRef<() => void>(() => {});
  useEffect(() => {
    wake.current();
  });
  Object.assign(frame.current, {
    playing: run,
    photon: p,
    state: current,
    view,
    highlight,
  });
  if (progress != null) frame.current.progress = progress;
  if (explorer) frame.current.progress = 0.5;
  dirty.current = explorer ? 30 : 2;
  function reset() {
    setView("Channel");
    controller.current?.reset();
    setDetail(false);
    dirty.current = 2;
    wake.current();
  }
  useEffect(() => {
    reset();
  }, [resetId]);
  useEffect(() => {
    const root = host.current!;
    let stopped = false,
      id = 0,
      last = 0,
      visible = true,
      part = -1;
    function render(time: number) {
      id = 0;
      if (stopped || !visible || (!frame.current.playing && dirty.current <= 0))
        return;
      wake.current();
      const dt = Math.min(0.085, (time - last) / 1000);
      if (dt < 0.022) return;
      last = time;
      const f = frame.current;
      if (f.playing) {
        f.time += dt;
        if (hero) {
          f.progress += dt / 6.3;
          if (f.progress > 1) {
            f.progress = 0;
            if (f.photon?.eve) setDemo(demoPhoton(true));
          }
        }
      }
      if (f.playing || dirty.current > 0) {
        const s = f.progress >= 0.94 ? 2 : f.progress >= 0.5 ? 1 : 0;
        if (s !== part) {
          part = s;
          setSegment(s);
        }
        controller.current?.render(f);
        dirty.current--;
      }
    }
    wake.current = () => {
      if (!id && visible && !stopped) id = requestAnimationFrame(render);
    };
    const refresh = () => {
      dirty.current = 3;
      wake.current();
    };
    const observer = new ResizeObserver(refresh);
    observer.observe(root);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(id);
      id = 0;
      if (visible) refresh();
    });
    io.observe(root);
    const inspect = (e: Event) => {
      setDetail(false);
      setView((e as CustomEvent<View>).detail);
    };
    root.addEventListener("inspect", inspect);
    root.addEventListener("camera", refresh);
    root.addEventListener("pointermove", refresh);
    root.addEventListener("wheel", refresh);
    load()
      .then((lib) => {
        if (!stopped) {
          controller.current = lib.mount(root, frame.current);
          dirty.current = 3;
          setReady("3D");
        }
      })
      .catch(() => {
        if (!stopped) {
          controller.current = fallback(root);
          dirty.current = 3;
          setReady("2D");
        }
      });
    return () => {
      stopped = true;
      observer.disconnect();
      io.disconnect();
      cancelAnimationFrame(id);
      controller.current?.dispose();
      root.removeEventListener("inspect", inspect);
      root.removeEventListener("camera", refresh);
      root.removeEventListener("pointermove", refresh);
      root.removeEventListener("wheel", refresh);
    };
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setFull(false);
        reset();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const seen =
    segment === 2 && p
      ? p.bob.output
      : segment && p?.eve
        ? p.eve.resent
        : current;
  const focus = (v: View) => {
    setView(v);
    setDetail(false);
  };
  const explain = {
    Alice:
      "A random bit generator and a separate basis selector set the source polarizer. Alice emits one photon.",
    Bob: "Bob chooses his own basis before detection. A different basis from the incoming state makes his outcome random.",
    Eve: p?.eve
      ? "Eve measures the original, then sends a new photon polarized according to her result."
      : "This is a possible interception point. This photon travels directly to Bob.",
    Follow:
      "The pulse tracks one photon. The line in the circle gives its polarization as seen along the beam.",
    Channel: "",
  };
  return (
    <div className={"scene " + mode + (full ? " expanded" : "")}>
      <div ref={host} className="viewport">
        {ready === "loading" && (
          <small className="loading">Aligning optics…</small>
        )}
        {!explorer && view === "Channel" && (
          <>
            {(["Alice", "Bob"] as const).map((name) => (
              <button
                key={name}
                onClick={() => focus(name)}
                className={"station " + name}
              >
                <b>{name}</b>
                <small>{name === "Alice" ? "Transmitter" : "Receiver"}</small>
              </button>
            ))}
            <button
              className={"mid " + (p?.eve ? "attack" : "")}
              onClick={() => focus("Eve")}
              title="Inspect interception point"
            >
              {p?.eve ? "Eve · intercept" : "Interception point"}
            </button>
          </>
        )}
        {(!lab || p) && (
          <button
            className={"polar " + (p?.eve && segment === 1 ? "attack" : "")}
            onClick={() => setDetail(!detail)}
            aria-label="Inspect polarization"
          >
            <i style={{ transform: "rotate(" + -seen.angle + "deg)" }} />
            <Ket s={seen} />
          </button>
        )}
        {!explorer && view !== "Channel" && (
          <button onClick={reset} className="back">
            <X size={15} /> Channel
          </button>
        )}
        {(detail || view !== "Channel") && (
          <article className="note">
            <button onClick={reset} aria-label="Close inspection">
              <X size={16} />
            </button>
            <strong>
              {detail ? seen.name + " · " + seen.angle + "°" : view}
            </strong>
            {detail ? (
              <p>
                <Ket s={seen} /> encodes bit {seen.bit} in the {seen.basis}{" "}
                basis. The line shows the electric field’s axis.
              </p>
            ) : (
              <p>{explain[view]}</p>
            )}
          </article>
        )}
      </div>
      <div className="deck">
        {full && lab && control && (
          <Icon
            label={playing ? "Pause playback" : "Resume playback"}
            onClick={control}
          >
            {playing ? <Pause /> : <Play />}
          </Icon>
        )}
        {!lab && (
          <Icon
            label={run ? "Pause animation" : "Resume animation"}
            onClick={() => setActive(!active)}
          >
            {run ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
          </Icon>
        )}
        {hero && (
          <>
            <span className="live">
              <i />
              {run ? "Live demo" : "Paused"}
            </span>
            <span className="separator" />
            <Toggle
              value={!!demo.eve}
              label="Eve mode"
              onChange={() => {
                setDemo(demoPhoton(!demo.eve));
                frame.current.progress = 0.06;
                reset();
                setActive(true);
              }}
            />
          </>
        )}
        {!hero && (
          <small>
            <Orbit size={14} />{" "}
            {ready === "2D" ? "2D fallback" : "Drag to rotate"}
          </small>
        )}
        {hero && ready === "2D" && <small>2D</small>}
        <div className="spacer" />
        {lab && (
          <label className="views">
            <Focus size={15} />
            <select
              aria-label="Focus camera"
              value={view}
              onChange={(e) => focus(e.target.value as View)}
            >
              {["Channel", "Alice", "Eve", "Bob", "Follow"].map((v) => (
                <option key={v} value={v}>
                  {v === "Follow" ? "Follow photon" : v}
                </option>
              ))}
            </select>
          </label>
        )}
        <Icon
          label="Zoom out"
          onClick={() => {
            controller.current?.zoom(0.84);
            dirty.current = 3;
            wake.current();
          }}
        >
          <Minus />
        </Icon>
        <Icon
          label="Zoom in"
          onClick={() => {
            controller.current?.zoom(1.19);
            dirty.current = 3;
            wake.current();
          }}
        >
          <Plus />
        </Icon>
        <Icon label="Reset camera" onClick={reset}>
          <RotateCcw />
        </Icon>
        <Icon
          label={full ? "Exit expanded view" : "Expand scene"}
          onClick={() => setFull(!full)}
        >
          {full ? <X /> : <Scan />}
        </Icon>
      </div>
    </div>
  );
}
