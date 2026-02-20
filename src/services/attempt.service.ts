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
  studentId: string
) => {
  const attempt = await attemptRepository.findAttemptById(attemptId);
  if (!attempt) {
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

export const submitExam = async (attemptId: string, studentId: string) => {
  const attempt = await attemptRepository.findAttemptById(attemptId);
  if (!attempt) {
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

  return attempt;
};
