import { CorrectOption } from '@prisma/client';
import { ApiError } from '../utils/apiError';
import { QUESTION_TYPES, type QuestionType } from '../types/question';

const TRUE_FALSE_OPTIONS = {
  optionA: 'True',
  optionB: 'False',
};

const EMPTY_OPTIONS = {
  optionA: null,
  optionB: null,
  optionC: null,
  optionD: null,
};

export type NormalizedQuestionPayload = {
  questionType: QuestionType;
  questionText?: string;
  optionA?: string | null;
  optionB?: string | null;
  optionC?: string | null;
  optionD?: string | null;
  correctOption?: CorrectOption | null;
  correctOptions?: CorrectOption[];
  natAnswer?: string | null;
  correctBoolean?: boolean | null;
  explanation?: string;
  marks?: number;
  examId?: string;
};

export const normalizeQuestionPayload = (
  payload: Record<string, unknown>,
  fallbackType?: QuestionType
): NormalizedQuestionPayload => {
  const questionType = (payload.questionType as QuestionType | undefined) ?? fallbackType;

  if (!questionType) {
    throw new ApiError(400, 'questionType is required');
  }

  if (questionType === QUESTION_TYPES.MCQ) {
    return {
      ...payload,
      questionType,
      correctOptions: [],
      natAnswer: null,
      correctBoolean: null,
    };
  }

  if (questionType === QUESTION_TYPES.MSQ) {
    return {
      ...payload,
      questionType,
      correctOption: null,
      natAnswer: null,
      correctBoolean: null,
    };
  }

  if (questionType === QUESTION_TYPES.TRUE_FALSE) {
    return {
      ...payload,
      questionType,
      ...TRUE_FALSE_OPTIONS,
      optionC: null,
      optionD: null,
      correctOption: null,
      correctOptions: [],
      natAnswer: null,
    };
  }

  return {
    ...payload,
    questionType: QUESTION_TYPES.NAT,
    ...EMPTY_OPTIONS,
    correctOption: null,
    correctOptions: [],
    correctBoolean: null,
  };
};