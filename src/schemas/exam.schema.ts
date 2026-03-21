import { z } from 'zod';
import { CorrectOption } from '@prisma/client';
import { QUESTION_TYPES } from '../types/question';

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

const correctOptionEnum = z.nativeEnum(CorrectOption);
const questionTypeEnum = z.enum([
  QUESTION_TYPES.MCQ,
  QUESTION_TYPES.NAT,
  QUESTION_TYPES.TRUE_FALSE,
  QUESTION_TYPES.MSQ,
]);

const optionalExamIdSchema = z.preprocess(
  (value) => {
    if (value === null || value === '') return undefined;
    return value;
  },
  z.string().uuid().optional()
);

const baseQuestionSchema = {
  questionText: z.string().min(1, 'Question text is required'),
  explanation: z.string().optional(),
  marks: z.number().positive('Marks must be positive'),
  examId: optionalExamIdSchema,
};

const mcqQuestionSchema = z.object({
  ...baseQuestionSchema,
  questionType: z.literal(QUESTION_TYPES.MCQ),
  optionA: z.string().min(1, 'Option A is required'),
  optionB: z.string().min(1, 'Option B is required'),
  optionC: z.string().min(1, 'Option C is required'),
  optionD: z.string().min(1, 'Option D is required'),
  correctOption: correctOptionEnum,
});

const msqQuestionSchema = z.object({
  ...baseQuestionSchema,
  questionType: z.literal(QUESTION_TYPES.MSQ),
  optionA: z.string().min(1, 'Option A is required'),
  optionB: z.string().min(1, 'Option B is required'),
  optionC: z.string().min(1, 'Option C is required'),
  optionD: z.string().min(1, 'Option D is required'),
  correctOptions: z
    .array(correctOptionEnum)
    .min(1, 'At least one correct option is required for MSQ')
    .refine((vals) => new Set(vals).size === vals.length, {
      message: 'Duplicate values are not allowed in correctOptions',
    }),
});

const trueFalseQuestionSchema = z.object({
  ...baseQuestionSchema,
  questionType: z.literal(QUESTION_TYPES.TRUE_FALSE),
  correctBoolean: z.boolean(),
});

const natQuestionSchema = z.object({
  ...baseQuestionSchema,
  questionType: z.literal(QUESTION_TYPES.NAT),
  natAnswer: z.string().min(1, 'NAT answer is required'),
});

export const questionSchema = z.object({
  body: z.discriminatedUnion('questionType', [
    mcqQuestionSchema,
    msqQuestionSchema,
    trueFalseQuestionSchema,
    natQuestionSchema,
  ]),
});

export const updateQuestionSchema = z.object({
  body: z
    .object({
      questionType: questionTypeEnum.optional(),
      questionText: z.string().min(1).optional(),
      optionA: z.string().min(1).nullable().optional(),
      optionB: z.string().min(1).nullable().optional(),
      optionC: z.string().min(1).nullable().optional(),
      optionD: z.string().min(1).nullable().optional(),
      correctOption: correctOptionEnum.nullable().optional(),
      correctOptions: z
        .array(correctOptionEnum)
        .min(1)
        .refine((vals) => new Set(vals).size === vals.length, {
          message: 'Duplicate values are not allowed in correctOptions',
        })
        .optional(),
      natAnswer: z.string().min(1).nullable().optional(),
      correctBoolean: z.boolean().nullable().optional(),
      explanation: z.string().optional(),
      marks: z.number().positive().optional(),
      examId: optionalExamIdSchema,
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided',
    }),
});
