import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  BookOpen,
  Menu,
  X,
  Maximize,
  Minimize,
  Volume2,
  VolumeX,
  ChevronDown,
  AudioLines,
} from "lucide-react";
import { Scene } from "./Scene";
import { Icon } from "./ui";
import { useRun } from "./useRun";
import { Laboratory, Analysis } from "./Lab";
import { Explorer, Learn } from "./Education";
import "./style.css";
const pages = {
  discover: "Discover",
  explorer: "Photon Explorer",
  lab: "BB84 Laboratory",
  analysis: "Security Analysis",
  learn: "Learn & Challenge",
};
function route() {
  const key = location.hash.slice(1).split("/")[0];
  return Object.hasOwn(pages, key) ? key : "discover";
}
function Brand() {
  return (
    <a href="#discover" className="brand" aria-label="Trace 84 home">
      <svg
        viewBox="0 0 45 34"
        width="43"
        height="34"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      >
        {[0, 1, 2, 3].map((i) => (
          <path
            key={i}
            transform={"translate(0 " + i * 3.9 + ")"}
            d="M1 12C9 12 9 1 16 1S23 21 30 21S36 10 44 10"
          />
        ))}
      </svg>
      TRACE<span>/84</span>
    </a>
  );
}
function Discover() {
  return (
    <main className="home">
      <div className="intro">
        <div className="eyebrow">
          <i />
          Quantum Key Distribution
          <i />
        </div>
        <h1>
          Every measurement leaves <em>a trace.</em>
        </h1>
        <p>
          Discover how quantum mechanics makes secret communication possible —
          and why a hidden observer cannot simply watch without leaving
          evidence.
        </p>
        <div className="actions">
          <a className="primary" href="#lab">
            Explore the quantum lab <ArrowUpRight />
          </a>
          <a className="secondary" href="#learn/bb84">
            <BookOpen />
            Understand BB84
          </a>
        </div>
      </div>
      <Scene mode="hero" />
      <div className="below">
        <div>
          <small>01 / The quantum channel</small>
          <h2>Can someone listen in?</h2>
          <p>
            Alice wants to share a secret key with Bob. She sends one particle
            of light at a time, with a bit encoded in its polarization. Switch
            on Eve mode above to see a hidden observer measure and replace a
            photon.
          </p>
          <p>
            The wave and field indicators are schematic. A single interception
            may leave no error. A sample of many transmissions gives Alice and
            Bob a way to test for disturbance.
          </p>
          <a className="primary" href="#explorer">
            Start with one photon <ArrowRight />
          </a>
        </div>
        <div className="journey">
          {Object.entries(pages)
            .slice(1)
            .map(([key, title], i) => (
              <a key={key} href={"#" + key}>
                <small>0{i + 2}</small>
                {title}
                <ArrowUpRight />
              </a>
            ))}
        </div>
      </div>
    </main>
  );
}
let sound: AudioContext | undefined;
function tone() {
  try {
    sound ??= new AudioContext();
    const o = sound.createOscillator(),
      gain = sound.createGain();
    o.frequency.value = 610;
    gain.gain.value = 0.038;
    gain.gain.exponentialRampToValueAtTime(0.0001, sound.currentTime + 0.09);
    o.connect(gain);
    gain.connect(sound.destination);
    o.start();
    o.stop(sound.currentTime + 0.1);
  } catch {}
}
function App() {
  const [hash, setHash] = useState(location.hash),
    [open, setOpen] = useState(false),
    [audio, setAudio] = useState(false),
    [full, setFull] = useState(false);
  const page = route(),
    run = useRun(page);
  useEffect(() => {
    function onRoute() {
      setHash(location.hash);
      setOpen(false);
      window.scrollTo(0, 0);
    }
    function fullscreen() {
      setFull(!!document.fullscreenElement);
    }
    window.addEventListener("hashchange", onRoute);
    document.addEventListener("fullscreenchange", fullscreen);
    return () => {
      window.removeEventListener("hashchange", onRoute);
      document.removeEventListener("fullscreenchange", fullscreen);
    };
  }, []);
  return (
    <div
      onClick={(e) => {
        if (audio && (e.target as HTMLElement).closest("button,a")) tone();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
    >
      <header>
        <Brand />
        <nav className={open ? "open" : ""}>
          {Object.entries(pages).map(([key, title]) => (
            <a
              key={key}
              href={"#" + key}
              onClick={() => {
                setOpen(false);
                window.scrollTo(0, 0);
              }}
              aria-current={page === key ? "page" : undefined}
            >
              {title}
            </a>
          ))}
        </nav>
        <div className="utilities">
          <Icon
            label={audio ? "Mute interface" : "Enable interface sounds"}
            onClick={() => {
              if (!audio) tone();
              setAudio(!audio);
            }}
          >
            {audio ? <Volume2 /> : <VolumeX />}
          </Icon>
          {document.fullscreenEnabled && (
            <Icon
              label={full ? "Exit fullscreen" : "Enter fullscreen"}
              onClick={() => {
                (full
                  ? document.exitFullscreen()
                  : document.documentElement.requestFullscreen()
                ).catch(() => {});
              }}
            >
              {full ? <Minimize /> : <Maximize />}
            </Icon>
          )}
          <div className="mobile">
            <Icon label="Toggle navigation" onClick={() => setOpen(!open)}>
              {open ? <X /> : <Menu />}
            </Icon>
          </div>
        </div>
      </header>
      <div key={hash} className="page">
        {page === "discover" ? (
          <Discover />
        ) : page === "lab" ? (
          <Laboratory run={run} />
        ) : page === "analysis" ? (
          <Analysis run={run} />
        ) : page === "explorer" ? (
          <Explorer />
        ) : (
          <Learn bb84={hash === "#learn/bb84"} />
        )}
      </div>
      <footer>
        <Brand />
        <span>Quantum-Learn-A-Thon 2026 · Track 03</span>
        <small>Educational simulation</small>
      </footer>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
