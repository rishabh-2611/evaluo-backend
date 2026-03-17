import { Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import * as attemptService from '../services/attempt.service';
import { AuthenticatedRequest } from '../types';

export const startExam = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { userId, organizationId } = req.user!;
  const attempt = await attemptService.startExam(req.params.id, userId, organizationId!);
  res.status(201).json({ success: true, data: attempt });
});

export const saveAnswer = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { userId, organizationId } = req.user!;
  const answer = await attemptService.saveAnswer(req.params.id, req.body, userId, organizationId!);
  res.status(200).json({ success: true, data: answer });
});

export const submitExam = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { userId, organizationId } = req.user!;
  const result = await attemptService.submitExam(req.params.id, userId, organizationId!);
  res.status(200).json({ success: true, data: result });
});

export const getResult = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { userId, organizationId } = req.user!;
  const result = await attemptService.getAttemptResult(req.params.id, userId, organizationId!);
  res.status(200).json({ success: true, data: result });
});
