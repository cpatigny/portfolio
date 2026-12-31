import { animate, inView } from "motion";
import { editorialScenes } from "./motion/editorial";
import { patrivizScenes } from "./motion/patriviz";
import { wordcycleScenes } from "./motion/wordcycle";

const scenesByName = {
  ...editorialScenes,
  ...patrivizScenes,
  ...wordcycleScenes,
};

function isSceneName(name: string): name is keyof typeof scenesByName {
  return Object.hasOwn(scenesByName, name);
}

function sequenceFor(scene: Element) {
  const name = scene.getAttribute("data-motion-scene");
  if (!name || !isSceneName(name)) return [];
  return scenesByName[name]({
    scene,
    elements: (selector) => scene.querySelectorAll(selector),
  });
}

export function initProjectMotion(
  scenes: NodeListOf<Element>,
  preference: MediaQueryList,
) {
  const active = new Set<ReturnType<typeof animate>>();
  const completeAll = () => active.forEach((playback) => playback.complete());

  for (const scene of scenes) {
    const target = scene.querySelector(".contact-line") ?? scene;
    const interactive = scene.closest("[data-patriviz-demo]") ?? scene;
    let prepared: ReturnType<typeof animate> | undefined;
    const kind = scene.getAttribute("data-motion-scene");
    const prepareDiagram =
      kind === "consolidation" &&
      scene.getBoundingClientRect().top >= innerHeight;
    if (kind === "village" || kind === "session" || prepareDiagram) {
      // Artwork already in view must never jump back to its starting pose.
      if (preference.matches || scene.getBoundingClientRect().top < innerHeight)
        continue;
      prepared = animate(sequenceFor(scene), { autoplay: false });
      prepared.time = 0;
      active.add(prepared);
      const stack = prepared;
      void stack.then(() => active.delete(stack));
    }
    inView(
      target,
      () => {
        if (preference.matches || interactive.matches(":focus-within")) {
          prepared?.complete();
          return;
        }
        if (prepared && !active.has(prepared)) return;
        let playback = prepared;
        if (playback) {
          playback.play();
        } else {
          const sequence = sequenceFor(scene);
          if (!sequence.length) return;
          playback = animate(sequence);
        }
        scene.setAttribute("data-scene-played", "");
        active.add(playback);

        const listeners = new AbortController();
        const finish = () => playback.complete();
        interactive.addEventListener("focusin", finish, {
          signal: listeners.signal,
        });
        interactive.addEventListener("pointerdown", finish, {
          signal: listeners.signal,
        });
        if (interactive !== scene) {
          interactive.addEventListener("pointermove", finish, {
            signal: listeners.signal,
          });
        }
        void playback.then(() => {
          if (kind === "ledger") {
            scene
              .querySelectorAll<SVGElement>(".transfer-path")
              .forEach((path) => path.style.removeProperty("clip-path"));
            scene
              .querySelectorAll<HTMLElement>(".holding")
              .forEach((bar) => bar.style.removeProperty("translate"));
          }
          scene.querySelector(".dashboard-exposure")?.remove();
          listeners.abort();
          active.delete(playback);
        });
      },
      { amount: 0.23 },
    );
  }

  preference.addEventListener("change", () => {
    if (preference.matches) completeAll();
  });
  window.addEventListener("pagehide", completeAll);
}
