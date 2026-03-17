import prisma from '../prisma/client';
import { ExamStatus } from '@prisma/client';

export const createExam = (data: {
  title: string;
  description?: string;
  startTime?: Date;
  endTime?: Date;
  durationMinutes?: number;
  passingScore?: number;
  negativeMarking: boolean;
  negativeMarks: number;
  organizationId: string;
  creatorId: string;
}) => {
  return prisma.exam.create({ data });
};

export const findExamById = (id: string, organizationId: string) => {
  return prisma.exam.findFirst({ where: { id, organizationId } });
};

export const findExamsByOrganization = (organizationId: string) => {
  return prisma.exam.findMany({
    where: { organizationId },
    include: {
      creator: { select: { id: true, name: true, email: true } },
      questions: { select: { marks: true } },
      _count: { select: { questions: true, attempts: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
};

export const findPublishedExams = (organizationId: string) => {
  const now = new Date();

  return prisma.exam.findMany({
    where: {
      organizationId,
      status: ExamStatus.PUBLISHED,
      OR: [{ startTime: null }, { startTime: { lte: now } }],
      AND: [{ OR: [{ endTime: null }, { endTime: { gte: now } }] }],
    },
    include: {
      questions: { select: { marks: true } },
    },
    orderBy: { startTime: 'asc' },
  });
};

export const findExamWithQuestions = (id: string, organizationId: string) => {
  return prisma.exam.findFirst({
    where: { id, organizationId },
    include: {
      questions: {
        select: {
          id: true,
          questionText: true,
          optionA: true,
          optionB: true,
          optionC: true,
          optionD: true,
          correctOption: true,
          explanation: true,
          marks: true,
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  });
};

export const updateExam = (
  id: string,
  organizationId: string,
  data: Partial<{
    title: string;
    description: string;
    startTime: Date;
    endTime: Date;
    durationMinutes: number;
    passingScore: number;
    negativeMarking: boolean;
    negativeMarks: number;
  }>
) => {
  return prisma.exam.update({ where: { id }, data });
};

export const deleteExam = (id: string, organizationId: string) => {
  return prisma.exam.delete({ where: { id } });
};

export const updateExamStatus = (id: string, status: ExamStatus) => {
  return prisma.exam.update({ where: { id }, data: { status } });
};
