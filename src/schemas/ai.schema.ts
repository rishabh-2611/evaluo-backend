import { z } from 'zod';
import { QUESTION_TYPES } from '../types/question';

const questionTypeEnum = z.enum([
  QUESTION_TYPES.MCQ,
  QUESTION_TYPES.MSQ,
  QUESTION_TYPES.TRUE_FALSE,
  QUESTION_TYPES.NAT,
]);

const optionalExamIdSchema = z.preprocess(
  (value) => {
    if (value === null || value === '') return undefined;
    return value;
  },
  z.string().uuid('Invalid exam ID').optional()
);

export const generateQuestionsSchema = z.object({
  body: z.object({
    topic: z.string().min(2, 'topic is required'),
    difficulty: z.enum(['easy', 'medium', 'hard']),
    count: z.number().int().min(1).max(50),
    questionTypes: z
      .array(questionTypeEnum)
      .min(1, 'At least one question type is required')
      .refine((values) => new Set(values).size === values.length, {
        message: 'Duplicate question types are not allowed',
      }),
    examId: optionalExamIdSchema,
  }),
});

export type GenerateQuestionsInput = z.infer<typeof generateQuestionsSchema>['body'];