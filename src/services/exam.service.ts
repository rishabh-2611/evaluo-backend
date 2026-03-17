import { ApiError } from '../utils/apiError';
import * as examRepository from '../repositories/exam.repository';
import * as attemptRepository from '../repositories/attempt.repository';
import { AttemptStatus, ExamStatus } from '@prisma/client';
import { CreateExamInput } from '../schemas/exam.schema';

/** Helper: map raw DB exam + questions to the shape the frontend expects. */
function mapExam(exam: {
  id: string;
  title: string;
  description: string | null;
  status: import('@prisma/client').ExamStatus;
  startTime: Date | null;
  endTime: Date | null;
  durationMinutes: number | null;
  passingScore: number | null;
  negativeMarking: boolean;
  negativeMarks: number;
  organizationId: string;
  creatorId: string;
  createdAt: Date;
  updatedAt: Date;
  questions: { marks: number }[];
}) {
  const totalPoints = exam.questions.reduce((s, q) => s + q.marks, 0);
  return {
    id: exam.id,
    title: exam.title,
    description: exam.description ?? '',
    status: exam.status,
    startTime: exam.startTime,
    endTime: exam.endTime,
    durationMinutes: exam.durationMinutes ?? 0,
    passingScore: exam.passingScore ?? 0,
    negativeMarking: exam.negativeMarking,
    negativeMarks: exam.negativeMarks,
    organizationId: exam.organizationId,
    createdBy: exam.creatorId,
    totalQuestions: exam.questions.length,
    totalPoints,
    createdAt: exam.createdAt,
    updatedAt: exam.updatedAt,
  };
}

export const createExam = (
  input: CreateExamInput,
  creatorId: string,
  organizationId: string
) => {
  return examRepository.createExam({
    ...input,
    startTime: input.startTime ? new Date(input.startTime) : undefined,
    endTime: input.endTime ? new Date(input.endTime) : undefined,
    organizationId,
    creatorId,
  });
};

export const getExams = async (organizationId: string) => {
  const exams = await examRepository.findExamsByOrganization(organizationId);
  return exams.map(mapExam);
};

export const getAvailableExams = async (organizationId: string) => {
  const exams = await examRepository.findPublishedExams(organizationId);
  return exams.map(mapExam);
};

/** Returns a single exam with questions formatted for the frontend. */
export const getExam = async (examId: string, organizationId: string) => {
  const exam = await examRepository.findExamWithQuestions(examId, organizationId);
  if (!exam) {
    throw new ApiError(404, 'Exam not found');
  }

  const questions = exam.questions.map((q, i) => ({
    id: q.id,
    text: q.questionText,
    options: [
      { id: 'A', text: q.optionA },
      { id: 'B', text: q.optionB },
      { id: 'C', text: q.optionC },
      { id: 'D', text: q.optionD },
    ],
    correctOptionId: q.correctOption as string,
    explanation: q.explanation ?? null,
    points: q.marks,
    order: i + 1,
  }));

  const totalPoints = questions.reduce((s, q) => s + q.points, 0);

  return {
    id: exam.id,
    title: exam.title,
    description: exam.description ?? '',
    status: exam.status,
    startTime: exam.startTime,
    endTime: exam.endTime,
    durationMinutes: exam.durationMinutes ?? 0,
    passingScore: exam.passingScore ?? 0,
    negativeMarking: exam.negativeMarking,
    negativeMarks: exam.negativeMarks,
    organizationId: exam.organizationId,
    createdBy: exam.creatorId,
    totalQuestions: questions.length,
    totalPoints,
    createdAt: exam.createdAt,
    updatedAt: exam.updatedAt,
    questions,
  };
};

export const updateExam = async (
  examId: string,
  organizationId: string,
  input: Partial<{
    title: string;
    description: string;
    startTime: string;
    endTime: string;
    durationMinutes: number;
    passingScore: number;
    negativeMarking: boolean;
    negativeMarks: number;
  }>
) => {
  const exam = await examRepository.findExamById(examId, organizationId);
  if (!exam) {
    throw new ApiError(404, 'Exam not found');
  }
  await examRepository.updateExam(examId, organizationId, {
    ...input,
    startTime: input.startTime ? new Date(input.startTime) : undefined,
    endTime: input.endTime ? new Date(input.endTime) : undefined,
  });
  return examRepository.findExamWithQuestions(examId, organizationId);
};

export const deleteExam = async (examId: string, organizationId: string) => {
  const exam = await examRepository.findExamById(examId, organizationId);
  if (!exam) {
    throw new ApiError(404, 'Exam not found');
  }
  await examRepository.deleteExam(examId, organizationId);
};

export const publishExam = async (examId: string, organizationId: string) => {
  const exam = await examRepository.findExamById(examId, organizationId);
  if (!exam) {
    throw new ApiError(404, 'Exam not found');
  }

  if (exam.status !== ExamStatus.DRAFT) {
    throw new ApiError(400, `Only DRAFT exams can be published. Current status: ${exam.status}`);
  }

  return examRepository.updateExamStatus(examId, ExamStatus.PUBLISHED);
};

export const getExamResults = async (examId: string, organizationId: string) => {
  const exam = await examRepository.findExamWithQuestions(examId, organizationId);
  if (!exam) {
    throw new ApiError(404, 'Exam not found');
  }

  const totalPoints = exam.questions.reduce((s, q) => s + q.marks, 0);
  const attempts = await attemptRepository.findAttemptsByExam(examId, organizationId);

  return attempts
    .filter((a) => a.status !== AttemptStatus.IN_PROGRESS)
    .map((a) => {
      const score = a.totalScore ?? 0;
      const correctCount = a.answers.filter((ans) => ans.isCorrect === true).length;
      const skippedCount = a.answers.filter((ans) => !ans.selectedOption).length;
      const wrongCount = a.answers.length - correctCount - skippedCount;
      const accuracyPercentage =
        totalPoints > 0 ? Math.max(0, (score / totalPoints) * 100) : 0;
      const passed =
        exam.passingScore != null ? accuracyPercentage >= exam.passingScore : false;

      const questionResults = a.answers.map((ans) => {
        const q = ans.question;
        const opts: Record<string, string> = {
          A: q.optionA,
          B: q.optionB,
          C: q.optionC,
          D: q.optionD,
        };
        return {
          questionId: q.id,
          questionText: q.questionText,
          selectedOptionId: ans.selectedOption ?? null,
          selectedOptionText: ans.selectedOption ? opts[ans.selectedOption] : null,
          correctOptionId: q.correctOption as string,
          correctOptionText: opts[q.correctOption as string],
          isCorrect: ans.isCorrect ?? false,
          points: q.marks,
        };
      });

      return {
        id: a.id,
        attemptId: a.id,
        examId: a.examId,
        examTitle: exam.title,
        userId: a.studentId,
        userName: a.student.name,
        totalScore: score,
        totalPoints,
        correctCount,
        wrongCount,
        skippedCount,
        accuracyPercentage,
        passed,
        completedAt: (a.submittedAt ?? a.startedAt).toISOString(),
        questionResults,
      };
    });
};
