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
    marks: number;
    examId: string;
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
