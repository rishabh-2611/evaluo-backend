import prisma from '../prisma/client';
import { ExamStatus } from '@prisma/client';

export const createExam = (data: {
  title: string;
  description?: string;
  startTime?: Date;
  endTime?: Date;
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
    orderBy: { startTime: 'asc' },
  });
};

export const updateExamStatus = (id: string, status: ExamStatus) => {
  return prisma.exam.update({ where: { id }, data: { status } });
};
