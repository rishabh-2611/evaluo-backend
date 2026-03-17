import prisma from '../prisma/client';
import { CorrectOption } from '@prisma/client';

export const bulkInsertQuestions = (
  questions: {
    questionText: string;
    optionA: string;
    optionB: string;
    optionC: string;
    optionD: string;
    correctOption: CorrectOption;
    explanation?: string;
    marks: number;
    examId?: string;
    organizationId: string;
  }[]
) => {
  return prisma.$transaction(
    questions.map((q) => prisma.question.create({ data: q }))
  );
};

export const findQuestionsByExam = (examId: string) => {
  return prisma.question.findMany({ where: { examId } });
};

export const findAllQuestionsByOrganization = (
  organizationId: string,
  examId?: string | null
) => {
  return prisma.question.findMany({
    where: {
      organizationId,
      ...(examId === 'unassigned' ? { examId: null } : examId ? { examId } : {}),
    },
    include: { exam: { select: { id: true, title: true } } },
    orderBy: { createdAt: 'desc' },
  });
};

export const findQuestionById = (id: string, organizationId: string) => {
  return prisma.question.findFirst({ where: { id, organizationId } });
};

export const createQuestion = (data: {
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: CorrectOption;
  explanation?: string;
  marks: number;
  examId?: string;
  organizationId: string;
}) => {
  return prisma.question.create({ data });
};

export const updateQuestion = (
  id: string,
  organizationId: string,
  data: Partial<{
    questionText: string;
    optionA: string;
    optionB: string;
    optionC: string;
    optionD: string;
    correctOption: CorrectOption;
    explanation: string | null;
    marks: number;
    examId: string | null;
  }>
) => {
  return prisma.question.updateMany({ where: { id, organizationId }, data });
};

export const deleteQuestion = (id: string, organizationId: string) => {
  return prisma.question.deleteMany({ where: { id, organizationId } });
};
