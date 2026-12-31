import { stagger, type AnimationSequence } from "motion";
import { cut, settle, open, fromLeft, fromRight, type Scenes } from "./scene";

export const editorialScenes = {
  "project-heading"({ elements }) {
    return [
      [
        elements(".spread-title > span"),
        {
          x: ["-.27em", "0em"],
          scaleX: [1.13, 1],
          clipPath: [fromLeft, open],
        },
        { duration: 0.86, ease: settle },
      ],
    ];
  },
  facts({ elements }) {
    return [
      [
        elements(":scope > div"),
        { clipPath: [fromLeft, open] },
        { delay: stagger(0.13), duration: 0.68, ease: cut },
      ],
    ];
  },
  chapter({ elements }) {
    return [
      [
        elements("h2"),
        { clipPath: ["inset(0 0 95% 0)", open] },
        { duration: 0.72, ease: settle },
      ],
      [
        elements("p"),
        { clipPath: [fromLeft, open] },
        { at: 0.22, duration: 0.62, ease: cut },
      ],
    ];
  },
  service({ scene, elements }) {
    switch (scene.getAttribute("data-print")) {
      case "page":
        // The visitor controls the format change. Keep the specimen available immediately.
        return [];
      case "compare":
        return [
          [
            elements(".quote-line"),
            { strokeDashoffset: [1, 0] },
            { delay: stagger(0.13), duration: 0.88, ease: cut },
          ],
          [
            elements(".quote-series text,.quote-series circle"),
            { opacity: [0, 1] },
            { at: 0.44, duration: 0.42, delay: stagger(0.035), ease: settle },
          ],
        ];
      default: {
        const sequence: AnimationSequence = [];
        // Pairwise swaps make the exercise resolve from a genuine mixed order.
        const tiles = Array.from(elements(".tiles span"));
        const order = [3, 0, 4, 1, 5, 2];
        if (tiles.length !== order.length) return [];
        const bounds = tiles.map((tile) => tile.getBoundingClientRect());
        tiles.forEach((tile, i) => {
          const start = bounds[order[i]];
          sequence.push([
            tile,
            {
              x: [start.left - bounds[i].left, 0],
              y: [start.top - bounds[i].top + (i % 2 ? -10 : 10), 0],
              rotate: [i % 2 ? -8 : 6, 0],
            },
            { at: 0.12 + i * 0.075, duration: 0.72, ease: settle },
          ]);
        });
        return sequence;
      }
    }
  },
  signature({ elements }) {
    return [
      [
        elements(".profile-monogram path"),
        { strokeDashoffset: [1, 0] },
        { delay: stagger(0.35), duration: 0.78, ease: settle },
      ],
      [
        elements(".signed-word path"),
        { strokeDashoffset: [1, 0] },
        { at: 0.65, duration: 0.64, ease: cut },
      ],
    ];
  },
  method({ elements }) {
    return [
      [
        elements(".method-track"),
        {
          clipPath: [
            matchMedia("(max-width:700px)").matches
              ? "inset(0 0 100% 0)"
              : fromLeft,
            "inset(-2px)",
          ],
        },
        { duration: 1.2, ease: "linear" },
      ],
      [
        elements(".method-index > span"),
        { y: ["112%", "0%"] },
        { at: 0.06, delay: stagger(0.28), duration: 0.64, ease: settle },
      ],
    ];
  },
  contact({ scene, elements }) {
    const correspondence: AnimationSequence = scene.querySelector(".postcard")
      ? [
          [
            elements(".postcard"),
            { x: ["-18%", "0%"], rotate: [-7, 0], scale: [0.85, 1] },
            { at: 0.26, duration: 0.72, ease: settle },
          ],
          [
            elements(".seal"),
            { scale: [1.65, 1], rotate: [16, 0], opacity: [0, 1] },
            { at: 0.78, duration: 0.3, ease: cut },
          ],
          [
            elements(".cancel-lines"),
            { clipPath: [fromRight, open] },
            { at: 0.98, duration: 0.36, ease: cut },
          ],
        ]
      : [];
    return [
      ...correspondence,
      [
        elements(".contact-ink"),
        { clipPath: [open, fromRight] },
        { at: 0, duration: 0.95, ease: cut },
      ],
      [
        elements(".contact-line > *"),
        { y: ["97%", "0%"] },
        { at: 0.07, delay: stagger(0.12), duration: 0.78, ease: settle },
      ],
      [
        elements(".contact-rule"),
        { scaleX: [0, 1] },
        { at: 0.25, duration: 0.74, ease: cut },
      ],
    ];
  },
} satisfies Scenes;
