export type FaqEntry = {
  question: string;
  answers: string[];
};

const FAQ_DEFINITIONS: { question: string; answers: string[] }[] = [
  { question: '1.question', answers: ['1.answer'] },
  { question: '2.question', answers: ['2.answer-1', '2.answer-2', '2.answer-3'] },
  { question: '3.question', answers: ['3.answer-1', '3.answer-2'] },
  { question: '4.question', answers: ['4.answer'] },
  { question: '5.question', answers: ['5.answer'] },
  { question: '6.question', answers: ['6.answer'] },
  { question: '7.question', answers: ['7.answer'] },
  { question: '8.question', answers: ['8.answer'] },
  { question: '9.question', answers: ['9.answer'] },
  { question: '10.question', answers: ['10.answer'] },
];

export function buildFaqEntries(t: (key: string) => string): FaqEntry[] {
  return FAQ_DEFINITIONS.map((definition) => ({
    question: t(definition.question),
    answers: definition.answers.map((key) => t(key)),
  }));
}
