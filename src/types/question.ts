export const QUESTION_TYPES = {
  MCQ: 'MCQ',
  NAT: 'NAT',
  TRUE_FALSE: 'TRUE_FALSE',
  MSQ: 'MSQ',
} as const;

export type QuestionType = (typeof QUESTION_TYPES)[keyof typeof QUESTION_TYPES];
