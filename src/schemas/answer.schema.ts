import { z } from 'zod';
import { CorrectOption } from '@prisma/client';

export const saveAnswerSchema = z.object({
  body: z
    .object({
      questionId: z.string().uuid('Invalid question ID'),
      selectedOption: z
        .nativeEnum(CorrectOption, {
          errorMap: () => ({ message: 'selectedOption must be A, B, C, or D' }),
        })
        .optional(),
      selectedOptions: z
        .array(
          z.nativeEnum(CorrectOption, {
            errorMap: () => ({ message: 'selectedOptions must contain only A, B, C, or D' }),
          })
        )
        .min(1, 'selectedOptions must contain at least one option')
        .refine((vals) => new Set(vals).size === vals.length, {
          message: 'selectedOptions cannot contain duplicates',
        })
        .optional(),
      selectedText: z.string().min(1, 'selectedText cannot be empty').optional(),
      selectedBoolean: z.boolean().optional(),
    })
    .refine((body) => {
      const provided = [
        body.selectedOption !== undefined,
        body.selectedOptions !== undefined,
        body.selectedText !== undefined,
        body.selectedBoolean !== undefined,
      ].filter(Boolean).length;
      return provided === 1;
    }, {
      message: 'Provide exactly one of selectedOption, selectedOptions, selectedText, or selectedBoolean',
    }),
  params: z.object({
    id: z.string().uuid('Invalid attempt ID'),
  }),
});

export type SaveAnswerInput = z.infer<typeof saveAnswerSchema>['body'];
