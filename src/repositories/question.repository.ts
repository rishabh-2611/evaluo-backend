import prisma from '../prisma/client';
import { CorrectOption, Prisma } from '@prisma/client';
import { type QuestionType } from '../types/question';
import { QueryBuilderResult } from '../middleware/queryBuilder';

export const bulkInsertQuestions = (
  questions: {
    questionType: QuestionType;
    questionText: string;
    optionA?: string | null;
    optionB?: string | null;
    optionC?: string | null;
    optionD?: string | null;
    correctOption?: CorrectOption | null;
    correctOptions?: CorrectOption[];
    natAnswer?: string;
    correctBoolean?: boolean;
    explanation?: string;
    marks: number;
    examId?: string;
    organizationId: string;
  }[]
) => {
  return prisma.$transaction(
    questions.map((q) => prisma.question.create({ data: q as any }))
  );
};

export const findQuestionsByExam = (examId: string) => {
  return prisma.question.findMany({ where: { examId } });
};

export const findAllQuestionsByOrganization = (
  organizationId: string,
  examId?: string | null,
  options?: QueryBuilderResult
) => {
  const where: Prisma.QuestionWhereInput = {
    organizationId,
    ...(examId === 'unassigned' ? { examId: null } : examId ? { examId } : {}),
    ...(options?.where as Prisma.QuestionWhereInput),
  };

  const findManyArgs: Prisma.QuestionFindManyArgs = {
    where,
    include: { exam: { select: { id: true, title: true } } },
    orderBy:
      options?.orderBy && options.orderBy.length > 0
        ? (options.orderBy as Prisma.QuestionOrderByWithRelationInput[])
        : [{ createdAt: 'desc' }],
    ...(options?.skip !== undefined ? { skip: options.skip } : {}),
    ...(options?.take !== undefined ? { take: options.take } : {}),
    ...(options?.select ? { select: options.select as Prisma.QuestionSelect } : {}),
    ...(options?.include ? { include: options.include as Prisma.QuestionInclude } : {}),
  };

  return Promise.all([
    prisma.question.findMany(findManyArgs),
    prisma.question.count({ where }),
  ]).then(([data, total]) => ({ data, total }));
};

export const findQuestionById = (id: string, organizationId: string) => {
  return prisma.question.findFirst({ where: { id, organizationId } });
};

export const createQuestion = (data: {
  questionType: QuestionType;
  questionText: string;
  optionA?: string | null;
  optionB?: string | null;
  optionC?: string | null;
  optionD?: string | null;
  correctOption?: CorrectOption | null;
  correctOptions?: CorrectOption[];
  natAnswer?: string;
  correctBoolean?: boolean;
  explanation?: string;
  marks: number;
  examId?: string;
  organizationId: string;
}) => {
  return prisma.question.create({ data: data as any });
};

export const updateQuestion = (
  id: string,
  organizationId: string,
  data: Partial<{
    questionType: QuestionType;
    questionText: string;
    optionA: string | null;
    optionB: string | null;
    optionC: string | null;
    optionD: string | null;
    correctOption: CorrectOption | null;
    correctOptions: CorrectOption[];
    natAnswer: string | null;
    correctBoolean: boolean | null;
    explanation: string | null;
    marks: number;
    examId: string | null;
  }>
) => {
  return prisma.question.updateMany({ where: { id, organizationId }, data: data as any });
};

export const deleteQuestion = (id: string, organizationId: string) => {
  return prisma.question.deleteMany({ where: { id, organizationId } });
};
