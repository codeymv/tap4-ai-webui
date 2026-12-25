export type FaqEntry = {
  question: string;
  answers: string[];
};

const FAQ_DEFINITIONS: { question: string; answers: string[] }[] = ['1', '2', '6', '7'].map((key) => ({
  question: `${key}.question`,
  answers: [`${key}.answer`],
}));

export function buildFaqEntries(t: (key: string) => string): FaqEntry[] {
  return FAQ_DEFINITIONS.map((definition) => ({
    question: t(definition.question),
    answers: definition.answers.map((key) => t(key)),
  }));
}
