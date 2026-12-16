export type FaqEntry = {
  question: string;
  answers: string[];
};

const FAQ_DEFINITIONS: { question: string; answers: string[] }[] = Array.from({ length: 10 }, (_, index) => ({
  question: `${index + 1}.question`,
  answers: [`${index + 1}.answer`],
}));

export function buildFaqEntries(t: (key: string) => string): FaqEntry[] {
  return FAQ_DEFINITIONS.map((definition) => ({
    question: t(definition.question),
    answers: definition.answers.map((key) => t(key)),
  }));
}
