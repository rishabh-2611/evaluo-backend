import { Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import * as questionRepository from '../repositories/question.repository';
import { AuthenticatedRequest } from '../types';
import { ApiError } from '../utils/apiError';
import { type QuestionType } from '../types/question';
import { normalizeQuestionPayload } from '../services/question-normalization.service';

export const listQuestions = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { organizationId } = req.user!;
  // ?examId=<uuid>  or  ?examId=unassigned  or omit for all
  const { examId } = req.query;
  const result = await questionRepository.findAllQuestionsByOrganization(
    organizationId!,
    typeof examId === 'string' ? examId : undefined,
    req.queryBuilder
  );
  const page = req.queryBuilder?.page ?? 1;
  const pageSize = req.queryBuilder?.usedPagination ? req.queryBuilder.pageSize : result.total;
  res.status(200).json({
    success: true,
    data: result.data,
    pagination: {
      total: result.total,
      page,
      page_size: pageSize,
    },
  });
});

export const createQuestion = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { organizationId } = req.user!;
  const normalized = normalizeQuestionPayload(req.body as Record<string, unknown>);

  if (!normalized.questionText || normalized.marks === undefined) {
    throw new ApiError(400, 'questionText and marks are required');
  }

  const question = await questionRepository.createQuestion({
    questionType: normalized.questionType,
    questionText: normalized.questionText,
    optionA: normalized.optionA ?? undefined,
    optionB: normalized.optionB ?? undefined,
    optionC: normalized.optionC ?? undefined,
    optionD: normalized.optionD ?? undefined,
    correctOption: normalized.correctOption ?? undefined,
    correctOptions: normalized.correctOptions ?? [],
    natAnswer: normalized.natAnswer ?? undefined,
    correctBoolean: normalized.correctBoolean ?? undefined,
    explanation: normalized.explanation || undefined,
    marks: normalized.marks,
    examId: normalized.examId || undefined,
    organizationId: organizationId!,
  });
  res.status(201).json({ success: true, data: question });
});

export const updateQuestion = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { organizationId } = req.user!;
  const { id } = req.params;

  const existing = await questionRepository.findQuestionById(id, organizationId!);
  if (!existing) throw new ApiError(404, 'Question not found');

  const normalized = normalizeQuestionPayload(
    req.body as Record<string, unknown>,
    (existing as { questionType?: QuestionType }).questionType
  );

  await questionRepository.updateQuestion(id, organizationId!, {
    ...normalized,
    correctOption:
      normalized.correctOption === undefined
        ? undefined
        : normalized.correctOption,
    correctOptions:
      normalized.correctOptions === undefined
        ? undefined
        : normalized.correctOptions,
    natAnswer:
      normalized.natAnswer === undefined
        ? undefined
        : normalized.natAnswer,
    correctBoolean:
      normalized.correctBoolean === undefined
        ? undefined
        : normalized.correctBoolean,
  });

  const updated = await questionRepository.findQuestionById(id, organizationId!);
  res.status(200).json({ success: true, data: updated });
});

export const deleteQuestion = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { organizationId } = req.user!;
  const { id } = req.params;

  const existing = await questionRepository.findQuestionById(id, organizationId!);
  if (!existing) throw new ApiError(404, 'Question not found');

  await questionRepository.deleteQuestion(id, organizationId!);
  res.status(204).send();
});
