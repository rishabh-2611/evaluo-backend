import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import * as authService from '../services/auth.service';
import * as inviteService from '../services/invite.service';
import { AuthenticatedRequest } from '../types';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.register(req.body);
  res.status(201).json({ success: true, data: result });
});

export const registerSuperAdmin = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.registerSuperAdmin(req.body);
  res.status(201).json({ success: true, data: result });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.login(req.body);
  res.status(200).json({ success: true, data: result });
});

export const me = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const user = await authService.getMe(req.user!.userId);
  res.status(200).json({ success: true, data: user });
});

export const getInviteByToken = asyncHandler(async (req: Request, res: Response) => {
  const invite = await inviteService.getInviteByToken(req.params.token);
  res.status(200).json({ success: true, data: invite });
});
