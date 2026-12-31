import type { ImageMetadata } from "astro";
import patrivizDashboard from "../assets/projects/patriviz.png";
import wordcycleDashboard from "../assets/projects/wordcycle-dashboard.png";
import wordcycleReview from "../assets/projects/wordcycle-review.png";

export interface Project {
  name: string;
  href: string;
  external?: { href: string; label: string };
  screenshot: { src: ImageMetadata; alt: string; preview?: ImageMetadata };
}

// Reading order for the link at the end of each study.
export const projects = {
  wordcycle: {
    name: "Wordcycle",
    href: "/projets/wordcycle/",
    external: {
      href: "https://wordcycle.vercel.app/demo",
      label: "Essayer la démo",
    },
    screenshot: {
      src: wordcycleDashboard,
      alt: "Capture de la démo Wordcycle : tableau de bord sombre avec progression, objectifs et cartes à réviser.",
      preview: wordcycleReview,
    },
  },
  patriviz: {
    name: "Patriviz",
    href: "/projets/patriviz/",
    external: { href: "https://patriviz.com/demo", label: "Essayer la démo" },
    screenshot: {
      src: patrivizDashboard,
      alt: "Capture de la démo Patriviz en thème sombre : vue d’ensemble du patrimoine avec indicateurs et graphique d’évolution.",
    },
  },
} satisfies Record<string, Project>;

export type ProjectId = keyof typeof projects;
export const studies = Object.values(projects);

export function nextStudy(id: ProjectId) {
  if (studies.length < 2) return undefined;
  return studies[(studies.indexOf(projects[id]) + 1) % studies.length];
}
