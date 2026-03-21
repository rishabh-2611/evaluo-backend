import { ApiError } from '../utils/apiError';
import * as attemptRepository from '../repositories/attempt.repository';
import * as answerRepository from '../repositories/answer.repository';
import * as examRepository from '../repositories/exam.repository';
import * as questionRepository from '../repositories/question.repository';
import { AttemptStatus, CorrectOption, ExamStatus } from '@prisma/client';
import { SaveAnswerInput } from '../schemas/answer.schema';
import { QUESTION_TYPES, type QuestionType } from '../types/question';

const normalizeText = (value: string) => value.trim().toLowerCase();

const isNumeric = (value: string) => !isNaN(Number(value));

const answersEqual = (left: string, right: string) => {
  const normalizedLeft = left.trim();
  const normalizedRight = right.trim();

  if (isNumeric(normalizedLeft) && isNumeric(normalizedRight)) {
    return Number(normalizedLeft) === Number(normalizedRight);
  }

  return normalizeText(normalizedLeft) === normalizeText(normalizedRight);
};

const sameOptionSet = (left: CorrectOption[], right: CorrectOption[]) => {
  if (left.length !== right.length) {
    return false;
  }
  const leftSet = new Set(left);
  return right.every((option) => leftSet.has(option));
};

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

type QuestionForValidation = {
  examId: string | null;
  questionType: QuestionType;
};

type QuestionForScoring = {
  id: string;
  questionType: QuestionType;
  correctOption: CorrectOption | null;
  correctOptions: CorrectOption[];
  natAnswer: string | null;
  correctBoolean: boolean | null;
  marks: number;
};

type AnswerForScoring = {
  id: string;
  questionId: string;
  selectedOption: CorrectOption | null;
  selectedOptions: CorrectOption[];
  selectedText: string | null;
  selectedBoolean: boolean | null;
};

const evaluateAnswer = (
  question: {
    questionType: QuestionType;
    correctOption: CorrectOption | null;
    correctOptions: CorrectOption[];
    natAnswer: string | null;
    correctBoolean: boolean | null;
    marks: number;
  },
  answer: {
    selectedOption: CorrectOption | null;
    selectedOptions: CorrectOption[];
    selectedText: string | null;
    selectedBoolean: boolean | null;
  },
  negativeMarking: boolean,
  negativeMarks: number
) => {
  if (!hasResponse(answer)) {
    return { isAnswered: false, isCorrect: false, marksAwarded: 0 };
  }

  let isCorrect = false;

  if (question.questionType === QUESTION_TYPES.MCQ) {
    isCorrect = !!question.correctOption && answer.selectedOption === question.correctOption;
  } else if (question.questionType === QUESTION_TYPES.MSQ) {
    isCorrect = sameOptionSet(answer.selectedOptions, question.correctOptions);
  } else if (question.questionType === QUESTION_TYPES.TRUE_FALSE) {
    isCorrect =
      question.correctBoolean !== null &&
      answer.selectedBoolean !== null &&
      answer.selectedBoolean === question.correctBoolean;
  } else {
    isCorrect =
      !!question.natAnswer && !!answer.selectedText && answersEqual(answer.selectedText, question.natAnswer);
  }

  if (isCorrect) {
    return { isAnswered: true, isCorrect: true, marksAwarded: question.marks };
  }

  const marksAwarded = negativeMarking ? -negativeMarks : 0;
  return { isAnswered: true, isCorrect: false, marksAwarded };
};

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

  const question = (await questionRepository.findQuestionById(
    input.questionId,
    organizationId
  )) as QuestionForValidation | null;
  if (!question || question.examId !== attempt.examId) {
    throw new ApiError(404, 'Question not found for this attempt');
  }

  if (question.questionType === QUESTION_TYPES.MCQ) {
    if (!input.selectedOption) {
      throw new ApiError(400, 'selectedOption is required for MCQ questions');
    }
  } else if (question.questionType === QUESTION_TYPES.MSQ) {
    if (!input.selectedOptions || input.selectedOptions.length === 0) {
      throw new ApiError(400, 'selectedOptions is required for MSQ questions');
    }
  } else if (question.questionType === QUESTION_TYPES.TRUE_FALSE) {
    if (input.selectedBoolean === undefined) {
      throw new ApiError(400, 'selectedBoolean is required for TRUE_FALSE questions');
    }
  } else if (!input.selectedText) {
    throw new ApiError(400, 'selectedText is required for NAT questions');
  }

  const normalizedText = input.selectedText?.trim();

  return answerRepository.upsertAnswer({
    attemptId,
    questionId: input.questionId,
    selectedOption: input.selectedOption ?? null,
    selectedOptions: input.selectedOptions ?? [],
    selectedText: normalizedText ? normalizedText : null,
    selectedBoolean: input.selectedBoolean ?? null,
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

  const questions = (await questionRepository.findQuestionsByExam(
    attempt.examId
  )) as unknown as QuestionForScoring[];
  const answers = attempt.answers as unknown as AnswerForScoring[];
  const exam = attempt.exam;

  let totalScore = 0;
  const answerUpdates: { id: string; isCorrect: boolean; marksAwarded: number }[] = [];

  for (const answer of answers) {
    const question = questions.find((q) => q.id === answer.questionId);
    if (!question) continue;

    const evaluation = evaluateAnswer(
      {
        questionType: question.questionType,
        correctOption: question.correctOption,
        correctOptions: question.correctOptions,
        natAnswer: question.natAnswer,
        correctBoolean: question.correctBoolean,
        marks: question.marks,
      },
      {
        selectedOption: answer.selectedOption,
        selectedOptions: answer.selectedOptions,
        selectedText: answer.selectedText,
        selectedBoolean: answer.selectedBoolean,
      },
      exam.negativeMarking,
      exam.negativeMarks
    );

    if (!evaluation.isAnswered) continue;

    totalScore += evaluation.marksAwarded;
    answerUpdates.push({
      id: answer.id,
      isCorrect: evaluation.isCorrect,
      marksAwarded: evaluation.marksAwarded,
    });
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

  const details = attempt as any;

  if (details.organizationId !== organizationId || details.studentId !== studentId) {
    throw new ApiError(403, 'Unauthorized');
  }

  if (details.status === AttemptStatus.IN_PROGRESS) {
    throw new ApiError(400, 'Exam has not been submitted yet');
  }

  const totalPoints = (details.exam.questions as any[]).reduce((s, q) => s + q.marks, 0);
  const score = details.totalScore ?? 0;
  const totalQuestionCount = details.exam.questions.length;
  const answeredCount = (details.answers as any[]).filter((a) =>
    hasResponse({
      selectedOption: a.selectedOption,
      selectedOptions: a.selectedOptions,
      selectedText: a.selectedText,
      selectedBoolean: a.selectedBoolean,
    })
  ).length;
  const correctCount = (details.answers as any[]).filter((a) => a.isCorrect === true).length;
  const skippedCount = totalQuestionCount - answeredCount; // never answered
  const wrongCount = answeredCount - correctCount;
  const accuracyPercentage = totalPoints > 0 ? Math.max(0, (score / totalPoints) * 100) : 0;
  const passingScore = details.exam.passingScore ?? 0;
  const passed = accuracyPercentage >= passingScore;

  const questionResults = (details.answers as any[]).map((a) => {
    const answer = a as any;
    const optionTextById: Record<CorrectOption, string> = {
      A: answer.question.optionA ?? '',
      B: answer.question.optionB ?? '',
      C: answer.question.optionC ?? '',
      D: answer.question.optionD ?? '',
    };
    const getOptionText = (option: any) => optionTextById[option as CorrectOption] ?? '';

    const selectedOptionText = answer.selectedOption ? getOptionText(answer.selectedOption) : null;
    const selectedOptionTexts = (answer.selectedOptions as any[])
      .map((option: any) => getOptionText(option))
      .filter(Boolean);

    const correctOptionText = answer.question.correctOption
      ? getOptionText(answer.question.correctOption)
      : null;
    const correctOptionTexts = (answer.question.correctOptions as any[])
      .map((option: any) => getOptionText(option))
      .filter(Boolean);

    return {
      questionId: answer.questionId,
      questionType: answer.question.questionType,
      questionText: answer.question.questionText,
      selectedOptionId: answer.selectedOption as string | null,
      selectedOptionIds: answer.selectedOptions,
      selectedText: answer.selectedText,
      selectedBoolean: answer.selectedBoolean,
      selectedOptionText,
      selectedOptionTexts,
      correctOptionId: answer.question.correctOption as string | null,
      correctOptionIds: answer.question.correctOptions,
      correctText: answer.question.natAnswer,
      correctBoolean: answer.question.correctBoolean,
      correctOptionText,
      correctOptionTexts,
      explanation: answer.question.explanation ?? null,
      isCorrect: answer.isCorrect ?? false,
      points: answer.marksAwarded ?? 0,
    };
  });

  return {
    id: details.id,
    attemptId: details.id,
    examId: details.examId,
    examTitle: details.exam.title,
    userId: details.studentId,
    userName: details.student.name,
    totalScore: score,
    totalPoints,
    correctCount,
    wrongCount,
    skippedCount,
    accuracyPercentage,
    passed,
    completedAt: details.submittedAt!.toISOString(),
    questionResults,
  };
};
