import { z } from 'zod';

export const createExamSchema = z.object({
  body: z.object({
    title: z.string().min(1, 'Title is required'),
    description: z.string().optional(),
    startTime: z.string().datetime({ message: 'startTime must be a valid ISO datetime' }).optional(),
    endTime: z.string().datetime({ message: 'endTime must be a valid ISO datetime' }).optional(),
    negativeMarking: z.boolean().default(false),
    negativeMarks: z.number().min(0, 'negativeMarks must be non-negative').default(0),
  }),
});

export type CreateExamInput = z.infer<typeof createExamSchema>['body'];
