import type { Photon, State } from "./quantum";
export type View = "Channel" | "Alice" | "Bob" | "Eve" | "Follow";
export type Mode = "hero" | "lab" | "explorer";
export type Frame = {
  playing: boolean;
  time: number;
  progress: number;
  photon: Photon | null;
  state: State;
  view: View;
  mode: Mode;
  highlight: boolean;
};
export type Controller = {
  render: (f: Frame) => void;
  reset: () => void;
  zoom: (factor: number) => void;
  dispose: () => void;
};
