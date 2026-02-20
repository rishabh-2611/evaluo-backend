import { z } from 'zod';
import { CorrectOption } from '@prisma/client';

export const saveAnswerSchema = z.object({
  body: z.object({
    questionId: z.string().uuid('Invalid question ID'),
    selectedOption: z.nativeEnum(CorrectOption, {
      errorMap: () => ({ message: 'selectedOption must be A, B, C, or D' }),
    }),
  }),
  params: z.object({
    id: z.string().uuid('Invalid attempt ID'),
  }),
});

export type SaveAnswerInput = z.infer<typeof saveAnswerSchema>['body'];
