// Shared by the review card, the sentence exercise and the editorial examples.
export const expression = "look forward to";
export const card = {
  question: "To " + expression,
  answer: "Avoir hâte de",
  example: `I ${expression} seeing you.`,
  translation: "J’ai hâte de te voir.",
} as const;
export const words = card.example.split(" ");
export const shuffled = [4, 1, 5, 0, 3, 2] as const;
