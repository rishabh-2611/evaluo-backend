import { z } from 'zod';

export const createExamSchema = z.object({
  body: z.object({
    title: z.string().min(1, 'Title is required'),
    description: z.string().optional(),
    startTime: z.string().datetime({ message: 'startTime must be a valid ISO datetime' }).optional(),
    endTime: z.string().datetime({ message: 'endTime must be a valid ISO datetime' }).optional(),
    durationMinutes: z.number().int().positive('durationMinutes must be a positive integer').optional(),
    passingScore: z.number().min(0, 'passingScore must be non-negative').optional(),
    negativeMarking: z.boolean().default(false),
    negativeMarks: z.number().min(0, 'negativeMarks must be non-negative').default(0),
  }),
});

export type CreateExamInput = z.infer<typeof createExamSchema>['body'];

export const updateExamSchema = z.object({
  body: z
    .object({
      title: z.string().min(1, 'Title is required').optional(),
      description: z.string().optional(),
      startTime: z.string().datetime({ message: 'startTime must be a valid ISO datetime' }).optional(),
      endTime: z.string().datetime({ message: 'endTime must be a valid ISO datetime' }).optional(),
      durationMinutes: z.number().int().positive('durationMinutes must be a positive integer').optional(),
      passingScore: z.number().min(0, 'passingScore must be non-negative').optional(),
      negativeMarking: z.boolean().optional(),
      negativeMarks: z.number().min(0, 'negativeMarks must be non-negative').optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided',
    }),
});

export type UpdateExamInput = z.infer<typeof updateExamSchema>['body'];

const correctOptionEnum = z.enum(['A', 'B', 'C', 'D']);

export const questionSchema = z.object({
  body: z.object({
    questionText: z.string().min(1, 'Question text is required'),
    optionA: z.string().min(1, 'Option A is required'),
    optionB: z.string().min(1, 'Option B is required'),
    optionC: z.string().min(1, 'Option C is required'),
    optionD: z.string().min(1, 'Option D is required'),
    correctOption: correctOptionEnum,
    explanation: z.string().optional(),
    marks: z.number().positive('Marks must be positive'),
    examId: z.string().uuid().optional(),
  }),
});

export const updateQuestionSchema = z.object({
  body: z.object({
    questionText: z.string().min(1).optional(),
    optionA: z.string().min(1).optional(),
    optionB: z.string().min(1).optional(),
    optionC: z.string().min(1).optional(),
    optionD: z.string().min(1).optional(),
    correctOption: correctOptionEnum.optional(),
    explanation: z.string().optional(),
    marks: z.number().positive().optional(),
    examId: z.string().uuid().nullable().optional(),
  }),
});
