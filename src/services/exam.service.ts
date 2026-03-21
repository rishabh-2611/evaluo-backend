import { ApiError } from '../utils/apiError';
import * as examRepository from '../repositories/exam.repository';
import * as attemptRepository from '../repositories/attempt.repository';
import { AttemptStatus, CorrectOption, ExamStatus } from '@prisma/client';
import { CreateExamInput } from '../schemas/exam.schema';
import { QUESTION_TYPES } from '../types/question';
import { QueryBuilderResult, buildPagination } from '../middleware/queryBuilder';

const optionTextMap = (question: {
  optionA: string | null;
  optionB: string | null;
  optionC: string | null;
  optionD: string | null;
}) => ({
  A: question.optionA ?? '',
  B: question.optionB ?? '',
  C: question.optionC ?? '',
  D: question.optionD ?? '',
});

const hasResponse = (answer: {
  selectedOption: CorrectOption | null;
  selectedOptions: CorrectOption[];
  selectedText: string | null;
  selectedBoolean: boolean | null;
}) => {
  return (
    !!answer.selectedOption ||
    answer.selectedOptions.length > 0 ||
    !!answer.selectedText ||
    answer.selectedBoolean !== null
  );
};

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
  questions?: { marks: number }[];
}) {
  const questions = exam.questions ?? [];
  const totalPoints = questions.reduce((s, q) => s + q.marks, 0);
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

export const getExams = async (organizationId: string, queryOptions?: QueryBuilderResult) => {
  const result = await examRepository.findExamsByOrganization(organizationId, queryOptions);
  return {
    data: result.data.map(mapExam),
    pagination: buildPagination(result.total, queryOptions ?? {
      where: {},
      orderBy: [],
      page: 1,
      pageSize: result.data.length,
      usedPagination: false,
    }),
  };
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

  const examDetails = exam as any;

  const questions = (examDetails.questions as any[]).map((q, i) => ({
    questionType: q.questionType,
    id: q.id,
    text: q.questionText,
    options:
      q.questionType === QUESTION_TYPES.NAT
        ? []
        : [
            { id: 'A', text: q.optionA ?? '' },
            { id: 'B', text: q.optionB ?? '' },
        ...(q.questionType === QUESTION_TYPES.TRUE_FALSE ? [] : [{ id: 'C', text: q.optionC ?? '' }]),
        ...(q.questionType === QUESTION_TYPES.TRUE_FALSE ? [] : [{ id: 'D', text: q.optionD ?? '' }]),
          ],
    correctOptionId: q.correctOption as string | null,
    correctOptionIds: q.correctOptions,
    correctText: q.natAnswer,
    correctBoolean: q.correctBoolean,
    explanation: q.explanation ?? null,
    points: q.marks,
    order: i + 1,
  }));

  const totalPoints = questions.reduce((s, q) => s + q.points, 0);

  return {
    id: examDetails.id,
    title: examDetails.title,
    description: examDetails.description ?? '',
    status: examDetails.status,
    startTime: examDetails.startTime,
    endTime: examDetails.endTime,
    durationMinutes: examDetails.durationMinutes ?? 0,
    passingScore: examDetails.passingScore ?? 0,
    negativeMarking: examDetails.negativeMarking,
    negativeMarks: examDetails.negativeMarks,
    organizationId: examDetails.organizationId,
    createdBy: examDetails.creatorId,
    totalQuestions: questions.length,
    totalPoints,
    createdAt: examDetails.createdAt,
    updatedAt: examDetails.updatedAt,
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

  const examDetails = exam as any;

  const totalPoints = (examDetails.questions as any[]).reduce((s, q) => s + q.marks, 0);
  const attempts = await attemptRepository.findAttemptsByExam(examId, organizationId);

  return attempts
    .filter((a) => a.status !== AttemptStatus.IN_PROGRESS)
    .map((a) => {
      const score = a.totalScore ?? 0;
      const correctCount = a.answers.filter((ans) => ans.isCorrect === true).length;
      const answeredCount = a.answers.filter((ans) =>
        hasResponse({
          selectedOption: ans.selectedOption,
          selectedOptions: ans.selectedOptions,
          selectedText: ans.selectedText,
          selectedBoolean: ans.selectedBoolean,
        })
      ).length;
      const skippedCount = examDetails.questions.length - answeredCount;
      const wrongCount = answeredCount - correctCount;
      const accuracyPercentage =
        totalPoints > 0 ? Math.max(0, (score / totalPoints) * 100) : 0;
      const passed =
        examDetails.passingScore != null ? accuracyPercentage >= examDetails.passingScore : false;

      const questionResults = a.answers.map((ans) => {
        const answer = ans as any;
        const q = answer.question as any;
        const opts = optionTextMap(q);
        const getOptionText = (option: any) => opts[option as CorrectOption] ?? '';

        const selectedOptionText = answer.selectedOption ? getOptionText(answer.selectedOption) : null;
        const selectedOptionsText = (answer.selectedOptions as any[])
          .map((option: any) => getOptionText(option))
          .filter(Boolean);
        const correctOptionText = q.correctOption ? getOptionText(q.correctOption) : undefined;
        const correctOptionsText = (q.correctOptions as any[])
          .map((option: any) => getOptionText(option))
          .filter(Boolean);

        return {
          questionId: q.id,
          questionType: q.questionType,
          questionText: q.questionText,
          selectedOptionId: answer.selectedOption ?? null,
          selectedOptionIds: answer.selectedOptions,
          selectedText: answer.selectedText,
          selectedBoolean: answer.selectedBoolean,
          selectedOptionText,
          selectedOptionTexts: selectedOptionsText,
          correctOptionId: q.correctOption as string | null,
          correctOptionIds: q.correctOptions,
          correctText: q.natAnswer,
          correctBoolean: q.correctBoolean,
          correctOptionText,
          correctOptionTexts: correctOptionsText,
          isCorrect: answer.isCorrect ?? false,
          points: q.marks,
        };
      });

      return {
        id: a.id,
        attemptId: a.id,
        examId: a.examId,
        examTitle: examDetails.title,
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
