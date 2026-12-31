import { stagger, type AnimationSequence } from "motion";
import { cut, settle, open, fromLeft, type Scenes } from "./scene";

export const wordcycleScenes = {
  session({ elements }) {
    // Read three faces across the sheet, then file them at the left of the dashboard.
    const sequence: AnimationSequence = [];
    const faces = [
      [".prompt", "translate(0%, -3%) rotate(0deg)", "rotate(-4deg)"],
      [
        ".answer",
        "translate(124%, -3%) rotate(0deg)",
        "translate(3%, -8%) rotate(2deg)",
      ],
      [
        ".example",
        "translate(248%, -3%) rotate(0deg)",
        "translate(6%, -15%) rotate(7deg)",
      ],
    ];
    faces.forEach(([selector, start, end], index) => {
      sequence.push([
        elements(selector),
        { transform: [start, start, end] },
        {
          at: 0,
          times: [0, 0.18 + index * 0.08, 1],
          duration: 1.26 + index * 0.08,
          ease: cut,
        },
      ]);
    });
    return [
      ...sequence,
      [
        elements(".session-board"),
        {
          x: ["15%", "15%", "0%"],
          scale: [0.8, 0.8, 1],
          opacity: [0, 0, 1],
          clipPath: ["inset(5% 2% 91% 2%)", "inset(5% 2% 91% 2%)", open],
        },
        { at: 0, times: [0, 0.31, 1], duration: 1.32, ease: settle },
      ],
      [
        elements(".session-review"),
        {
          x: ["-72%", "-72%", "0%"],
          y: ["-36%", "-36%", "0%"],
          rotate: [-7, -7, 0],
          scale: [0.52, 0.52, 1],
          opacity: [0, 0, 1],
        },
        { at: 0, times: [0, 0.42, 1], duration: 1.48, ease: settle },
      ],
    ];
  },
  phrase({ elements }) {
    return [
      [
        elements("[data-phrase-source]"),
        { x: ["-8%", "0%"] },
        { duration: 0.78, ease: settle },
      ],
      [
        elements("[data-phrase-brace]"),
        { clipPath: ["inset(0 100% 0 0)", "inset(0 0% 0 0)"] },
        { at: 0.14, duration: 0.68, ease: cut },
      ],
      [
        elements("[data-phrase-target]"),
        { x: ["8%", "0%"] },
        { at: 0.14, duration: 0.82, ease: settle },
      ],
    ];
  },
  recall({ elements }) {
    const cards = elements(".case-example-directions > div");
    const [first, second] = Array.from(cards, (card) =>
      card.getBoundingClientRect(),
    );
    if (!first || !second) return [];
    const along = second.top > first.top + 1 ? "y" : "x";
    return [
      [
        elements(".case-example-directions > div:first-child"),
        { [along]: ["27%", "0%"] },
        { duration: 0.86, ease: settle },
      ],
      [
        elements(".case-example-directions > div:last-child"),
        { [along]: ["-27%", "0%"] },
        { at: 0, duration: 0.86, ease: settle },
      ],
      [
        elements(".recall-interval"),
        { scaleX: [0, 1] },
        { at: 0.24, delay: stagger(0.15), duration: 0.93, ease: cut },
      ],
    ];
  },
  cloze({ elements }) {
    return [
      [
        elements(".cloze-slot"),
        { backgroundColor: ["#e5bd80", "#f8eedf"] },
        { duration: 1.12, ease: cut },
      ],
      [
        elements(".cloze-translation"),
        { clipPath: [fromLeft, open] },
        { at: 0.18, duration: 0.68, ease: settle },
      ],
    ];
  },
  village({ elements }) {
    const deal: AnimationSequence = [];
    elements(".revision-slip").forEach((slip, index) => {
      deal.push([
        slip,
        { x: [-index * 12, 0], y: [index * 2.7, 0] },
        { at: index * 0.055, duration: 0.46, ease: settle },
      ]);
    });
    return [
      ...deal,
      [
        elements(".village-trail"),
        {
          clipPath: [
            matchMedia("(max-width:680px)").matches
              ? "inset(0 0 100% 0)"
              : fromLeft,
            "inset(-2px)",
          ],
        },
        { at: 0.26, delay: stagger(0.5), duration: 0.5, ease: cut },
      ],
      [
        elements(".village-steps li:nth-child(2) img"),
        { clipPath: ["inset(0 50% 0 50%)", open], y: [-16, 0] },
        { at: 0.54, duration: 0.55, ease: settle },
      ],
      [
        elements(".village-steps li:nth-child(3) img"),
        { clipPath: ["inset(100% 0 0 0)", open] },
        { at: 0.92, duration: 0.64, ease: cut },
      ],
    ];
  },
} satisfies Scenes;
