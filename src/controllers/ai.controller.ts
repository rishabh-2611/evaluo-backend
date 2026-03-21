import { Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthenticatedRequest } from '../types';
import { ApiError } from '../utils/apiError';
import * as aiService from '../services/ai.service';
import * as examRepository from '../repositories/exam.repository';
import * as questionRepository from '../repositories/question.repository';
import { type GenerateQuestionsInput } from '../schemas/ai.schema';

export const generateQuestions = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { organizationId } = req.user!;

  if (!organizationId) {
    throw new ApiError(400, 'Organization context is required');
  }

  const { examId, ...generationInput } = req.body as GenerateQuestionsInput;

  if (examId) {
    const exam = await examRepository.findExamById(examId, organizationId);
    if (!exam) {
      throw new ApiError(404, 'Exam not found');
    }
  }

  const generated = await aiService.generateQuestions(generationInput);

  const createdQuestions = await Promise.all(
    generated.map((question) =>
      questionRepository.createQuestion({
        questionType: question.questionType,
        questionText: question.questionText ?? '',
        optionA: question.optionA ?? undefined,
        optionB: question.optionB ?? undefined,
        optionC: question.optionC ?? undefined,
        optionD: question.optionD ?? undefined,
        correctOption: question.correctOption ?? undefined,
        correctOptions: question.correctOptions ?? [],
        natAnswer: question.natAnswer ?? undefined,
        correctBoolean: question.correctBoolean ?? undefined,
        explanation: question.explanation ?? undefined,
        marks: question.marks ?? 1,
        examId: examId ?? undefined,
        organizationId,
      })
    )
  );

  res.status(201).json({ success: true, data: createdQuestions });
});