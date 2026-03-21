import { Response } from 'express';
import { Role } from '@prisma/client';
import { asyncHandler } from '../utils/asyncHandler';
import * as examService from '../services/exam.service';
import * as csvService from '../services/csv.service';
import { AuthenticatedRequest } from '../types';
import { ApiError } from '../utils/apiError';

export const createExam = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { userId, organizationId } = req.user!;
  const exam = await examService.createExam(req.body, userId, organizationId!);
  res.status(201).json({ success: true, data: exam });
});

export const getExams = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { organizationId } = req.user!;
  const result = await examService.getExams(organizationId!, req.queryBuilder);
  res.status(200).json({ success: true, data: result.data, pagination: result.pagination });
});

/** GET /exams/:id — returns the exam with questions; strips correct answers for students. */
export const getExam = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { organizationId, role } = req.user!;
  const exam = await examService.getExam(req.params.id, organizationId!);

  // Do not expose correct answers to students
  if (role === Role.STUDENT) {
    const sanitized = {
      ...exam,
      questions: exam.questions.map((question: Record<string, unknown>) => {
        const sanitizedQuestion = { ...question } as Record<string, unknown>;
        delete sanitizedQuestion.correctOptionId;
        delete sanitizedQuestion.correctOptionIds;
        delete sanitizedQuestion.correctBoolean;
        delete sanitizedQuestion.correctText;
        return sanitizedQuestion;
      }),
    };
    return res.status(200).json({ success: true, data: sanitized });
  }

  res.status(200).json({ success: true, data: exam });
});

export const updateExam = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { organizationId } = req.user!;
  const exam = await examService.updateExam(req.params.id, organizationId!, req.body);
  res.status(200).json({ success: true, data: exam });
});

export const publishExam = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { organizationId } = req.user!;
  const exam = await examService.publishExam(req.params.id, organizationId!);
  res.status(200).json({ success: true, data: exam });
});

export const uploadCSV = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.file) {
    throw new ApiError(400, 'A CSV file is required (field name: "file")');
  }
  const { organizationId } = req.user!;
  const result = await csvService.processCSV(req.file.buffer, req.params.id, organizationId!);
  res.status(200).json({ success: true, data: result });
});

export const getAvailableExams = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { organizationId } = req.user!;
  const exams = await examService.getAvailableExams(organizationId!);
  res.status(200).json({ success: true, data: exams });
});

export const deleteExam = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { organizationId } = req.user!;
  await examService.deleteExam(req.params.id, organizationId!);
  res.status(204).send();
});

export const getExamResults = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { organizationId } = req.user!;
  const results = await examService.getExamResults(req.params.id, organizationId!);
  res.status(200).json({ success: true, data: results });
});
