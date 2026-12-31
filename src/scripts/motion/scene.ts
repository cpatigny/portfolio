import type { AnimationSequence } from "motion";

export type Scenes = Record<
  string,
  (target: {
    scene: Element;
    elements: (selector: string) => NodeListOf<Element>;
  }) => AnimationSequence
>;

export const cut: [number, number, number, number] = [0.76, 0, 0.24, 1];
export const settle: [number, number, number, number] = [0.2, 0.86, 0.24, 1];
export const open = "inset(0 0 0 0)";
export const fromLeft = "inset(0 100% 0 0)";
export const fromRight = "inset(0 0 0 100%)";
