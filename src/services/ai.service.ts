import Groq from 'groq-sdk';
import { CorrectOption } from '@prisma/client';
import { z } from 'zod';
import { env } from '../config/env';
import { ApiError } from '../utils/apiError';
import { QUESTION_TYPES, type QuestionType } from '../types/question';
import {
  normalizeQuestionPayload,
  type NormalizedQuestionPayload,
} from './question-normalization.service';

// set AI_MODEL in .env file, e.g. AI_MODEL="llama-3.3-70b-versatile"

// const AI_MODEL = 'llama-3.3-70b-versatile';
const AI_MODEL = env.AI_MODEL || 'llama-3.3-70b-versatile';


const questionTypeEnum = z.enum([
  QUESTION_TYPES.MCQ,
  QUESTION_TYPES.MSQ,
  QUESTION_TYPES.TRUE_FALSE,
  QUESTION_TYPES.NAT,
]);

const aiQuestionSchema = z.object({
  questionType: questionTypeEnum,
  questionText: z.string(),
  optionA: z.string().nullable(),
  optionB: z.string().nullable(),
  optionC: z.string().nullable(),
  optionD: z.string().nullable(),
  correctOption: z.nativeEnum(CorrectOption).nullable(),
  correctOptions: z.array(z.nativeEnum(CorrectOption)).nullable().optional(),
  correctBoolean: z.boolean().nullable().optional(),
  natAnswer: z.string().nullable().optional(),
  explanation: z.string(),
  marks: z.number().optional(),
});

type AiGeneratedQuestion = z.infer<typeof aiQuestionSchema>;

const aiResponseWrapperSchema = z.object({
  questions: z.array(aiQuestionSchema),
});

const aiResponseSchema = z.union([
  z.array(aiQuestionSchema),
  aiResponseWrapperSchema,
  z.object({ items: z.array(aiQuestionSchema) }),
  z.object({ data: z.array(aiQuestionSchema) }),
]);

export type GenerateQuestionsRequest = {
  topic: string;
  difficulty: 'easy' | 'medium' | 'hard';
  count: number;
  questionTypes: QuestionType[];
};

const groqClient = env.GROQ_API_KEY
  ? new Groq({ apiKey: env.GROQ_API_KEY })
  : null;

const buildPrompt = (input: GenerateQuestionsRequest): string => {
  return [
    'Generate assessment questions for exam creation.',
    `Topic (use exactly as intent): ${JSON.stringify(input.topic)}`,
    `Difficulty: ${input.difficulty}`,
    `Count: ${input.count}`,
    `Allowed question types: ${input.questionTypes.join(', ')}`,
    '',
    'Output requirements:',
    '1) Return ONLY valid JSON (no markdown, no prose).',
    '2) The response must be a JSON object with a top-level "questions" array.',
    '3) The "questions" array must contain exactly the requested count.',
    '4) Schema for each item (include all keys exactly as listed):',
    '{',
    '  "questionType": "MCQ | MSQ | TRUE_FALSE | NAT",',
    '  "questionText": "string",',
    '  "optionA": "string | null",',
    '  "optionB": "string | null",',
    '  "optionC": "string | null",',
    '  "optionD": "string | null",',
    '  "correctOption": "A | B | C | D | null",',
    '  "correctOptions": ["A", "C"],',
    '  "correctBoolean": true,',
    '  "natAnswer": "string",',
    '  "explanation": "string",',
    '  "marks": 1',
    '}',
    '5) For MCQ: provide 4 options, exactly one correctOption, correctOptions as empty array, correctBoolean omitted, natAnswer omitted.',
    '6) For MSQ: provide 4 options, correctOptions with 1+ unique values from A-D, correctOption null, correctBoolean omitted, natAnswer omitted.',
    '7) For TRUE_FALSE: optionA must be "True", optionB must be "False", optionC null, optionD null, correctBoolean required, correctOption null, correctOptions as empty array, natAnswer omitted.',
    '8) For NAT: optionA/optionB/optionC/optionD must be null, natAnswer required, correctOption null, correctOptions as empty array, correctBoolean omitted.',
    '9) No duplicate questions.',
    '10) Questions must be factually correct and aligned with the requested difficulty.',
    '11) Every question must include a concise explanation.',
    '12) marks must be 1 for every question.',
  ].join('\n');
};

const buildRepairPrompt = (input: GenerateQuestionsRequest, rawOutput: string): string => {
  return [
    'Transform the following model output into strict JSON.',
    'Return ONLY a JSON object with key "questions" and nothing else.',
    `Topic context: ${JSON.stringify(input.topic)}`,
    `Expected count: ${input.count}`,
    `Allowed question types: ${input.questionTypes.join(', ')}`,
    '',
    'Input to transform:',
    rawOutput,
  ].join('\n');
};

const buildTopUpPrompt = (
  input: GenerateQuestionsRequest,
  missingCount: number,
  existingQuestionTexts: string[]
): string => {
  return [
    'Generate additional assessment questions for exam creation.',
    `Topic (use exactly as intent): ${JSON.stringify(input.topic)}`,
    `Difficulty: ${input.difficulty}`,
    `Count: ${missingCount}`,
    `Allowed question types: ${input.questionTypes.join(', ')}`,
    '',
    'Avoid overlap with existing questions (do not repeat or paraphrase these):',
    JSON.stringify(existingQuestionTexts),
    '',
    'Output requirements:',
    '1) Return ONLY valid JSON (no markdown, no prose).',
    '2) The response must be a JSON object with a top-level "questions" array.',
    '3) The "questions" array must contain exactly the requested count.',
    '4) Schema for each item (include all keys exactly as listed):',
    '{',
    '  "questionType": "MCQ | MSQ | TRUE_FALSE | NAT",',
    '  "questionText": "string",',
    '  "optionA": "string | null",',
    '  "optionB": "string | null",',
    '  "optionC": "string | null",',
    '  "optionD": "string | null",',
    '  "correctOption": "A | B | C | D | null",',
    '  "correctOptions": ["A", "C"],',
    '  "correctBoolean": true,',
    '  "natAnswer": "string",',
    '  "explanation": "string",',
    '  "marks": 1',
    '}',
  ].join('\n');
};

const dedupeQuestionsByText = (questions: AiGeneratedQuestion[]): AiGeneratedQuestion[] => {
  const seenQuestionTexts = new Set<string>();

  return questions.filter((question) => {
    const normalizedText = question.questionText.trim().toLowerCase();
    if (!normalizedText) {
      return true;
    }

    if (seenQuestionTexts.has(normalizedText)) {
      return false;
    }

    seenQuestionTexts.add(normalizedText);
    return true;
  });
};

const completeQuestionsWithTopUp = async (
  initialQuestions: AiGeneratedQuestion[],
  input: GenerateQuestionsRequest
): Promise<AiGeneratedQuestion[]> => {
  const uniqueQuestions = dedupeQuestionsByText(initialQuestions);
  if (uniqueQuestions.length >= input.count) {
    return initialQuestions;
  }

  const missingCount = input.count - uniqueQuestions.length;
  const existingQuestionTexts = uniqueQuestions
    .map((question) => question.questionText.trim())
    .filter((questionText) => Boolean(questionText));

  const topUpResponse = await requestGroqCompletion(
    buildTopUpPrompt(input, missingCount, existingQuestionTexts)
  );
  const topUpQuestions = parseAIQuestions(topUpResponse);

  return [...initialQuestions, ...topUpQuestions];
};

const extractJSONArray = (content: string): string => {
  const trimmed = content.trim();

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fenced?.[1]?.trim() ?? trimmed;

  if (candidate.startsWith('[') && candidate.endsWith(']')) {
    return candidate;
  }

  const firstBracket = candidate.indexOf('[');
  const lastBracket = candidate.lastIndexOf(']');
  if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
    return candidate.slice(firstBracket, lastBracket + 1);
  }

  throw new Error('No JSON array found in AI response');
};

const parseAIQuestions = (content: string): AiGeneratedQuestion[] => {
  let trimmed = content.trim();

  // Some providers return a JSON blob wrapped in quotes. Unwrap once if needed.
  if (
    (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
    (trimmed.startsWith('"') && trimmed.endsWith('"'))
  ) {
    const inner = trimmed.slice(1, -1).trim();
    trimmed = inner.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t');
  }

  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (typeof parsed === 'string') {
      const reparsed = JSON.parse(parsed) as unknown;
      const structured = aiResponseSchema.parse(reparsed);
      if (Array.isArray(structured)) {
        return structured;
      }
      if ('questions' in structured) {
        return structured.questions;
      }
      if ('items' in structured) {
        return structured.items;
      }
      return structured.data;
    }

    const structured = aiResponseSchema.parse(parsed);
    if (Array.isArray(structured)) {
      return structured;
    }
    if ('questions' in structured) {
      return structured.questions;
    }
    if ('items' in structured) {
      return structured.items;
    }
    return structured.data;
  } catch {
    const jsonArray = extractJSONArray(content);
    const parsed = JSON.parse(jsonArray) as unknown;
    return z.array(aiQuestionSchema).parse(parsed);
  }
};

const requestGroqCompletion = async (prompt: string): Promise<string> => {
  if (!groqClient) {
    throw new ApiError(500, 'GROQ_API_KEY is not configured');
  }

  const completion = await groqClient.chat.completions.create({
    model: AI_MODEL,
    temperature: 0,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content:
          'You generate high-quality exam questions and must respond only with strict JSON.',
      },
      { role: 'user', content: prompt },
    ],
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) {
    throw new ApiError(502, 'AI returned an empty response');
  }

  return content;
};

export const validateGeneratedQuestions = (
  questions: AiGeneratedQuestion[],
  input: GenerateQuestionsRequest
): NormalizedQuestionPayload[] => {
  if (questions.length < input.count) {
    throw new ApiError(
      502,
      `AI returned ${questions.length} questions, expected at least ${input.count}`
    );
  }

  // Some models occasionally over-generate or repeat similar prompts.
  // Keep first occurrence of each normalized question text.
  const dedupedQuestions = dedupeQuestionsByText(questions);

  if (dedupedQuestions.length < input.count) {
    throw new ApiError(
      502,
      `AI returned ${dedupedQuestions.length} unique questions, expected at least ${input.count}`
    );
  }

  const questionsToValidate = dedupedQuestions.slice(0, input.count);

  return questionsToValidate.map((question, index) => {
    if (!input.questionTypes.includes(question.questionType)) {
      throw new ApiError(502, `Question ${index + 1} has unsupported questionType`);
    }

    const questionText = question.questionText.trim();
    if (!questionText) {
      throw new ApiError(502, `Question ${index + 1} is missing questionText`);
    }

    const explanation = question.explanation.trim();
    if (!explanation) {
      throw new ApiError(502, `Question ${index + 1} is missing explanation`);
    }

    const marks = question.marks ?? 1;
    if (!Number.isFinite(marks) || marks <= 0) {
      throw new ApiError(502, `Question ${index + 1} has invalid marks`);
    }

    if (question.questionType === QUESTION_TYPES.MCQ) {
      if (!question.optionA || !question.optionB || !question.optionC || !question.optionD) {
        throw new ApiError(502, `MCQ at item ${index + 1} must include options A-D`);
      }
      if (!question.correctOption) {
        throw new ApiError(502, `MCQ at item ${index + 1} must include correctOption`);
      }
    }

    if (question.questionType === QUESTION_TYPES.MSQ) {
      if (!question.optionA || !question.optionB || !question.optionC || !question.optionD) {
        throw new ApiError(502, `MSQ at item ${index + 1} must include options A-D`);
      }

      const correctOptions = question.correctOptions ?? [];
      if (correctOptions.length === 0) {
        throw new ApiError(502, `MSQ at item ${index + 1} must include correctOptions`);
      }

      if (new Set(correctOptions).size !== correctOptions.length) {
        throw new ApiError(502, `MSQ at item ${index + 1} has duplicate correctOptions`);
      }
    }

    if (question.questionType === QUESTION_TYPES.TRUE_FALSE) {
      if (question.correctBoolean === undefined) {
        throw new ApiError(502, `TRUE_FALSE at item ${index + 1} must include correctBoolean`);
      }
    }

    if (question.questionType === QUESTION_TYPES.NAT) {
      if (!question.natAnswer?.trim()) {
        throw new ApiError(502, `NAT at item ${index + 1} must include natAnswer`);
      }
    }

    const normalized = normalizeQuestionPayload({
      questionType: question.questionType,
      questionText,
      optionA: question.questionType === QUESTION_TYPES.TRUE_FALSE ? 'True' : question.optionA,
      optionB: question.questionType === QUESTION_TYPES.TRUE_FALSE ? 'False' : question.optionB,
      optionC: question.optionC,
      optionD: question.optionD,
      correctOption: question.correctOption,
      correctOptions: question.correctOptions ?? [],
      natAnswer: question.natAnswer,
      correctBoolean: question.correctBoolean,
      explanation,
      marks: 1,
    });

    return {
      ...normalized,
      questionText,
      explanation,
      marks: 1,
    };
  });
};

export const generateQuestions = async (
  input: GenerateQuestionsRequest
): Promise<NormalizedQuestionPayload[]> => {
  let rawFirstResponse = '';

  try {
    rawFirstResponse = await requestGroqCompletion(buildPrompt(input));
    const parsedQuestions = parseAIQuestions(rawFirstResponse);
    const completedQuestions = await completeQuestionsWithTopUp(parsedQuestions, input);
    return validateGeneratedQuestions(completedQuestions, input);
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    try {
      const repairedResponse = await requestGroqCompletion(
        buildRepairPrompt(input, rawFirstResponse)
      );
      const repairedQuestions = parseAIQuestions(repairedResponse);
      const completedQuestions = await completeQuestionsWithTopUp(repairedQuestions, input);
      return validateGeneratedQuestions(completedQuestions, input);
    } catch (retryError) {
      if (retryError instanceof ApiError) {
        throw retryError;
      }
      if (retryError instanceof z.ZodError || retryError instanceof SyntaxError) {
        throw new ApiError(502, 'AI returned invalid question JSON structure');
      }
      throw new ApiError(502, 'Failed to generate questions from AI provider');
    }
  }
};