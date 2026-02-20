import { ApiError } from '../utils/apiError';
import * as examRepository from '../repositories/exam.repository';
import * as attemptRepository from '../repositories/attempt.repository';
import { ExamStatus } from '@prisma/client';
import { CreateExamInput } from '../schemas/exam.schema';

export const createExam = (
  input: CreateExamInput,
  creatorId: string,
  organizationId: string
) => {
  return examRepository.createExam({
    ...input,
    startTime: input.startTime ? new Date(input.startTime) : undefined,
    endTime: input.endTime ? new Date(input.endTime) : undefined,
    organizationId,
    creatorId,
  });
};

export const getExams = (organizationId: string) => {
  return examRepository.findExamsByOrganization(organizationId);
};

export const getAvailableExams = (organizationId: string) => {
  return examRepository.findPublishedExams(organizationId);
};

export const publishExam = async (examId: string, organizationId: string) => {
  const exam = await examRepository.findExamById(examId, organizationId);
  if (!exam) {
    throw new ApiError(404, 'Exam not found');
  }

  if (exam.status !== ExamStatus.DRAFT) {
    throw new ApiError(400, `Only DRAFT exams can be published. Current status: ${exam.status}`);
  }

  return examRepository.updateExamStatus(examId, ExamStatus.PUBLISHED);
};

export const getExamResults = async (examId: string, organizationId: string) => {
  const exam = await examRepository.findExamById(examId, organizationId);
  if (!exam) {
    throw new ApiError(404, 'Exam not found');
  }

  return attemptRepository.findAttemptsByExam(examId, organizationId);
};
