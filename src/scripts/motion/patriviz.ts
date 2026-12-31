import { stagger, type AnimationSequence } from "motion";
import { cut, settle, open, fromLeft, type Scenes } from "./scene";

// Lay the actual screenshot out in register. Only the short-lived exposure uses extra layers.
function assembleDashboard(scene: Element): AnimationSequence {
  const frame = scene.querySelector(".product-screenshot");
  const source = frame?.querySelector("img");
  const sequence: AnimationSequence = [];
  if (frame && source?.complete && source.naturalWidth) {
    const exposure = document.createElement("div");
    exposure.className = "dashboard-exposure";
    exposure.setAttribute("aria-hidden", "true");
    const panes = [
      { mask: "inset(0 0 70% 0)", x: "0%", y: "-34%" },
      { mask: "inset(30% 37% 0 0)", x: "-67%", y: "0%" },
      { mask: "inset(30% 0 0 63%)", x: "40%", y: "15%" },
    ];
    for (const [index, pane] of panes.entries()) {
      const layer = new Image();
      layer.alt = "";
      layer.src = source.currentSrc;
      layer.style.clipPath = pane.mask;
      exposure.append(layer);
      sequence.push([
        layer,
        { x: [pane.x, "0%"], y: [pane.y, "0%"] },
        { at: 0.12 * index, duration: 0.85, ease: settle },
      ]);
    }
    frame.append(exposure);
  }
  return sequence;
}

export const patrivizScenes = {
  consolidation({ elements }) {
    return [
      [
        elements(".account-entry dd"),
        { x: ["-0.65em", "0em"] },
        { at: 0, duration: 0.42, delay: stagger(0.075), ease: settle },
      ],
      [
        elements(".junction"),
        { clipPath: [fromLeft, fromLeft, open] },
        { at: 0, times: [0, 0.13, 1], duration: 0.92, ease: cut },
      ],
      [
        elements(".balance strong"),
        { opacity: [0, 0, 1], x: ["-0.12em", "-0.12em", "0em"] },
        { at: 0, times: [0, 0.58, 1], duration: 1.18, ease: settle },
      ],
    ];
  },
  "register-entry"({ scene, elements }) {
    // When several entries arrive together, print them in reading order.
    const lead = Math.min(
      0.55,
      Math.max(0, scene.getBoundingClientRect().top / innerHeight) * 0.55,
    );
    return [
      [
        elements("h3"),
        { clipPath: [fromLeft, fromLeft, open] },
        { at: 0, times: [0, lead, 1], duration: 0.84, ease: settle },
      ],
    ];
  },
  dashboard({ scene }) {
    return assembleDashboard(scene);
  },
  ledger({ scene, elements }) {
    // Offset the checked allocation back to its source rows. Its normal CSS
    // transform still owns the interactive change between rows and total.
    if (!scene.querySelector("input:checked")) return [];
    const sequence: AnimationSequence = [];
    elements(".holding").forEach((bar, index) => {
      const transform = new DOMMatrixReadOnly(getComputedStyle(bar).transform);
      sequence.push([
        bar,
        { translate: [`${-transform.m41}px ${-transform.m42}px`, "0px 0px"] },
        { at: 0.14 + index * 0.09, duration: 0.85, ease: cut },
      ]);
    });
    return [
      ...sequence,
      [
        elements(".transfer-path"),
        { clipPath: ["inset(0 0 100%)", "inset(-1px)"] },
        { at: 0.13, duration: 0.79, ease: cut },
      ],
    ];
  },
  account({ elements }) {
    return [
      [
        elements(".lens-field i"),
        { scaleX: [0, 1] },
        { duration: 0.54, ease: cut },
      ],
      [
        elements(".lens-ribbon"),
        { scaleY: [0, 1] },
        { at: 0.27, duration: 0.65, ease: cut },
      ],
      [
        elements(".account-preview-allocation"),
        { clipPath: [fromLeft, open] },
        { at: 0.55, duration: 0.72, ease: settle },
      ],
    ];
  },
  import({ elements }) {
    return [
      [
        elements("dl > div"),
        { clipPath: [fromLeft, open] },
        { duration: 0.6, delay: stagger(0.17), ease: cut },
      ],
      [
        elements(".import-ready,.import-review"),
        { scale: [1.55, 1], opacity: [0, 1] },
        { at: 0.38, duration: 0.37, delay: stagger(0.15), ease: settle },
      ],
    ];
  },
  chart({ elements }) {
    return [
      [
        elements("[data-chart-ink]"),
        { clipPath: [fromLeft, open] },
        { duration: 0.88, ease: cut },
      ],
    ];
  },
  attribution({ elements }) {
    return [
      [
        elements(".bridge-bar"),
        { scaleY: [0, 1] },
        { delay: stagger(0.19), duration: 0.44, ease: settle },
      ],
      [
        elements(".bridge-join"),
        { scaleX: [0, 1] },
        { at: 0.22, delay: stagger(0.19), duration: 0.28, ease: cut },
      ],
    ];
  },
} satisfies Scenes;
