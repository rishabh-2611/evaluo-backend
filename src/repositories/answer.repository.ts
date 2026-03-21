import prisma from '../prisma/client';
import { CorrectOption } from '@prisma/client';

export const upsertAnswer = (data: {
  attemptId: string;
  questionId: string;
  selectedOption?: CorrectOption | null;
  selectedOptions?: CorrectOption[];
  selectedText?: string | null;
  selectedBoolean?: boolean | null;
}) => {
  const normalized = {
    selectedOption: data.selectedOption ?? null,
    selectedOptions: data.selectedOptions ?? [],
    selectedText: data.selectedText ?? null,
    selectedBoolean: data.selectedBoolean ?? null,
  };

  return prisma.answer.upsert({
    where: {
      attemptId_questionId: {
        attemptId: data.attemptId,
        questionId: data.questionId,
      },
    },
    update: normalized,
    create: {
      attemptId: data.attemptId,
      questionId: data.questionId,
      ...normalized,
    },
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
