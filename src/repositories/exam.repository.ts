import prisma from '../prisma/client';
import { ExamStatus, Prisma } from '@prisma/client';
import { QueryBuilderResult } from '../middleware/queryBuilder';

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

export const findExamsByOrganization = async (
  organizationId: string,
  options?: QueryBuilderResult
) => {
  const where: Prisma.ExamWhereInput = {
    organizationId,
    ...(options?.where as Prisma.ExamWhereInput),
  };

  const findManyArgs: Prisma.ExamFindManyArgs = {
    where,
    include: {
      creator: { select: { id: true, name: true, email: true } },
      questions: { select: { marks: true } },
      _count: { select: { questions: true, attempts: true } },
    },
    orderBy:
      options?.orderBy && options.orderBy.length > 0
        ? (options.orderBy as Prisma.ExamOrderByWithRelationInput[])
        : [{ createdAt: 'desc' }],
    ...(options?.skip !== undefined ? { skip: options.skip } : {}),
    ...(options?.take !== undefined ? { take: options.take } : {}),
    ...(options?.select ? { select: options.select as Prisma.ExamSelect } : {}),
    ...(options?.include ? { include: options.include as Prisma.ExamInclude } : {}),
  };

  const [data, total] = await Promise.all([
    prisma.exam.findMany(findManyArgs),
    prisma.exam.count({ where }),
  ]);

  return { data, total };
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
          questionType: true,
          questionText: true,
          optionA: true,
          optionB: true,
          optionC: true,
          optionD: true,
          correctOption: true,
          correctOptions: true,
          natAnswer: true,
          correctBoolean: true,
          explanation: true,
          marks: true,
        } as any,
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
