import { Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import * as questionRepository from '../repositories/question.repository';
import { AuthenticatedRequest } from '../types';
import { ApiError } from '../utils/apiError';
import { CorrectOption } from '@prisma/client';

export const listQuestions = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { organizationId } = req.user!;
  // ?examId=<uuid>  or  ?examId=unassigned  or omit for all
  const { examId } = req.query;
  const questions = await questionRepository.findAllQuestionsByOrganization(
    organizationId!,
    typeof examId === 'string' ? examId : undefined
  );
  res.status(200).json({ success: true, data: questions });
});

export const createQuestion = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { organizationId } = req.user!;
  const { questionText, optionA, optionB, optionC, optionD, correctOption, explanation, marks, examId } = req.body;

  const question = await questionRepository.createQuestion({
    questionText,
    optionA,
    optionB,
    optionC,
    optionD,
    correctOption: correctOption as CorrectOption,
    explanation: explanation || undefined,
    marks,
    examId: examId || undefined,
    organizationId: organizationId!,
  });
  res.status(201).json({ success: true, data: question });
});

export const updateQuestion = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { organizationId } = req.user!;
  const { id } = req.params;

  const existing = await questionRepository.findQuestionById(id, organizationId!);
  if (!existing) throw new ApiError(404, 'Question not found');

  const { correctOption, ...rest } = req.body;
  await questionRepository.updateQuestion(id, organizationId!, {
    ...rest,
    ...(correctOption ? { correctOption: correctOption as CorrectOption } : {}),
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
