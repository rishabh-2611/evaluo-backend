import prisma from '../prisma/client';
import { AttemptStatus } from '@prisma/client';

export const findAttemptById = (id: string) => {
  return prisma.examAttempt.findUnique({
    where: { id },
    include: {
      exam: true,
      answers: true,
    },
  });
};

export const findAttemptWithDetails = (id: string) => {
  return prisma.examAttempt.findUnique({
    where: { id },
    include: {
      exam: {
        select: {
          id: true,
          title: true,
          passingScore: true,
          negativeMarking: true,
          negativeMarks: true,
          // all questions to calculate totalPoints
          questions: { select: { id: true, marks: true } },
        },
      },
      student: { select: { id: true, name: true } },
      answers: {
        include: {
          question: {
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
          },
        },
      },
    },
  });
};

export const findAttemptByStudentAndExam = (studentId: string, examId: string) => {
  return prisma.examAttempt.findUnique({
    where: { studentId_examId: { studentId, examId } },
  });
};

export const createAttempt = (data: {
  studentId: string;
  examId: string;
  organizationId: string;
}) => {
  return prisma.examAttempt.create({ data });
};

export const updateAttemptStatus = (
  id: string,
  status: AttemptStatus,
  totalScore?: number
) => {
  return prisma.examAttempt.update({
    where: { id },
    data: {
      status,
      totalScore,
      submittedAt: status !== AttemptStatus.IN_PROGRESS ? new Date() : undefined,
    },
  });
};

export const findAttemptsByExam = (examId: string, organizationId: string) => {
  return prisma.examAttempt.findMany({
    where: { examId, organizationId },
    include: {
      student: { select: { id: true, name: true, email: true } },
      answers: {
        select: {
          isCorrect: true,
          marksAwarded: true,
          selectedOption: true,
          selectedOptions: true,
          selectedText: true,
          selectedBoolean: true,
          question: {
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
              marks: true,
            } as any,
          },
        } as any,
      },
    },
    orderBy: { startedAt: 'desc' },
  });
};
