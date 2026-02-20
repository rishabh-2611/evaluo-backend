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
      exam: { select: { id: true, title: true, negativeMarking: true, negativeMarks: true } },
      answers: {
        include: {
          question: {
            select: {
              id: true,
              questionText: true,
              optionA: true,
              optionB: true,
              optionC: true,
              optionD: true,
              correctOption: true,
              marks: true,
            },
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
    },
    orderBy: { startedAt: 'desc' },
  });
};
