import prisma from '../prisma/client';
import { CorrectOption } from '@prisma/client';

export const upsertAnswer = (data: {
  attemptId: string;
  questionId: string;
  selectedOption: CorrectOption;
}) => {
  return prisma.answer.upsert({
    where: {
      attemptId_questionId: {
        attemptId: data.attemptId,
        questionId: data.questionId,
      },
    },
    update: { selectedOption: data.selectedOption },
    create: data,
  });
};

export const updateAnswersWithResults = (
  updates: { id: string; isCorrect: boolean; marksAwarded: number }[]
) => {
  return prisma.$transaction(
    updates.map((u) =>
      prisma.answer.update({
        where: { id: u.id },
        data: { isCorrect: u.isCorrect, marksAwarded: u.marksAwarded },
      })
    )
  );
};
