import { ApiError } from '../utils/apiError';
import * as attemptRepository from '../repositories/attempt.repository';
import * as answerRepository from '../repositories/answer.repository';
import * as examRepository from '../repositories/exam.repository';
import * as questionRepository from '../repositories/question.repository';
import { AttemptStatus, ExamStatus } from '@prisma/client';
import { SaveAnswerInput } from '../schemas/answer.schema';

export const startExam = async (
  examId: string,
  studentId: string,
  organizationId: string
) => {
  const exam = await examRepository.findExamById(examId, organizationId);
  if (!exam) {
    throw new ApiError(404, 'Exam not found');
  }

  if (exam.status !== ExamStatus.PUBLISHED) {
    throw new ApiError(400, 'Exam is not available');
  }

  const now = new Date();
  if (exam.startTime && now < exam.startTime) {
    throw new ApiError(400, 'Exam has not started yet');
  }
  if (exam.endTime && now > exam.endTime) {
    throw new ApiError(400, 'Exam has already ended');
  }

  const existingAttempt = await attemptRepository.findAttemptByStudentAndExam(studentId, examId);
  if (existingAttempt) {
    throw new ApiError(409, 'You have already started or completed this exam');
  }

  return attemptRepository.createAttempt({ studentId, examId, organizationId });
};

export const saveAnswer = async (
  attemptId: string,
  input: SaveAnswerInput,
  studentId: string,
  organizationId: string
) => {
  const attempt = await attemptRepository.findAttemptById(attemptId);
  if (!attempt || attempt.organizationId !== organizationId) {
    // Return 404 regardless — do not reveal that the attempt exists in another org
    throw new ApiError(404, 'Attempt not found');
  }

  if (attempt.studentId !== studentId) {
    throw new ApiError(403, 'Unauthorized');
  }

  if (attempt.status !== AttemptStatus.IN_PROGRESS) {
    throw new ApiError(400, 'Cannot modify answers after submission');
  }

  return answerRepository.upsertAnswer({
    attemptId,
    questionId: input.questionId,
    selectedOption: input.selectedOption,
  });
};

export const submitExam = async (
  attemptId: string,
  studentId: string,
  organizationId: string
) => {
  const attempt = await attemptRepository.findAttemptById(attemptId);
  if (!attempt || attempt.organizationId !== organizationId) {
    throw new ApiError(404, 'Attempt not found');
  }

  if (attempt.studentId !== studentId) {
    throw new ApiError(403, 'Unauthorized');
  }

  if (attempt.status !== AttemptStatus.IN_PROGRESS) {
    throw new ApiError(400, 'Exam has already been submitted');
  }

  const questions = await questionRepository.findQuestionsByExam(attempt.examId);
  const answers = attempt.answers;
  const exam = attempt.exam;

  let totalScore = 0;
  const answerUpdates: { id: string; isCorrect: boolean; marksAwarded: number }[] = [];

  for (const answer of answers) {
    if (!answer.selectedOption) continue;

    const question = questions.find((q) => q.id === answer.questionId);
    if (!question) continue;

    let marksAwarded = 0;
    let isCorrect = false;

    if (answer.selectedOption === question.correctOption) {
      marksAwarded = question.marks;
      isCorrect = true;
    } else if (exam.negativeMarking) {
      marksAwarded = -exam.negativeMarks;
    }

    totalScore += marksAwarded;
    answerUpdates.push({ id: answer.id, isCorrect, marksAwarded });
  }

  if (answerUpdates.length > 0) {
    await answerRepository.updateAnswersWithResults(answerUpdates);
  }

  return attemptRepository.updateAttemptStatus(
    attemptId,
    AttemptStatus.SUBMITTED,
    totalScore
  );
};

export const getAttemptResult = async (
  attemptId: string,
  studentId: string,
  organizationId: string
) => {
  const attempt = await attemptRepository.findAttemptWithDetails(attemptId);
  if (!attempt) {
    throw new ApiError(404, 'Attempt not found');
  }

  if (attempt.organizationId !== organizationId || attempt.studentId !== studentId) {
    throw new ApiError(403, 'Unauthorized');
  }

  if (attempt.status === AttemptStatus.IN_PROGRESS) {
    throw new ApiError(400, 'Exam has not been submitted yet');
  }

  const totalPoints = attempt.exam.questions.reduce((s, q) => s + q.marks, 0);
  const score = attempt.totalScore ?? 0;
  const totalQuestionCount = attempt.exam.questions.length;
  const answeredCount = attempt.answers.length;
  const correctCount = attempt.answers.filter((a) => a.isCorrect === true).length;
  const skippedCount = totalQuestionCount - answeredCount; // never answered
  const wrongCount = answeredCount - correctCount;
  const accuracyPercentage = totalPoints > 0 ? Math.max(0, (score / totalPoints) * 100) : 0;
  const passingScore = attempt.exam.passingScore ?? 0;
  const passed = accuracyPercentage >= passingScore;

  const questionResults = attempt.answers.map((a) => ({
    questionId: a.questionId,
    questionText: a.question.questionText,
    selectedOptionId: a.selectedOption as string | null,
    correctOptionId: a.question.correctOption as string,
    explanation: a.question.explanation ?? null,
    isCorrect: a.isCorrect ?? false,
    points: a.marksAwarded ?? 0,
  }));

  return {
    id: attempt.id,
    attemptId: attempt.id,
    examId: attempt.examId,
    examTitle: attempt.exam.title,
    userId: attempt.studentId,
    userName: attempt.student.name,
    totalScore: score,
    totalPoints,
    correctCount,
    wrongCount,
    skippedCount,
    accuracyPercentage,
    passed,
    completedAt: attempt.submittedAt!.toISOString(),
    questionResults,
  };
};
