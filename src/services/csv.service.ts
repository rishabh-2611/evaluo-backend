import { CorrectOption } from '@prisma/client';
import { ApiError } from '../utils/apiError';
import * as examRepository from '../repositories/exam.repository';
import * as questionRepository from '../repositories/question.repository';
import { ExamStatus } from '@prisma/client';
import { QUESTION_TYPES, type QuestionType } from '../types/question';

interface CsvParseResult {
  totalInserted: number;
  failedRows: { row: number; reason: string }[];
}

export const processCSV = async (
  fileBuffer: Buffer,
  examId: string,
  organizationId: string
): Promise<CsvParseResult> => {
  // Verify the exam exists and belongs to this organisation
  const exam = await examRepository.findExamById(examId, organizationId);
  if (!exam) {
    throw new ApiError(404, 'Exam not found');
  }

  if (exam.status !== ExamStatus.DRAFT) {
    throw new ApiError(400, 'Questions can only be uploaded to DRAFT exams');
  }

  const content = fileBuffer.toString('utf-8').replace(/\r/g, '');
  const lines = content.split('\n').filter((line) => line.trim());

  if (lines.length < 2) {
    throw new ApiError(400, 'CSV must contain a header row and at least one data row');
  }

  const rawHeaders = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const required = [
    'question_text',
    'option_a',
    'option_b',
    'option_c',
    'option_d',
    'correct_option',
    'marks',
    // 'explanation' is optional — no validation needed
  ];

  for (const col of required) {
    if (!rawHeaders.includes(col)) {
      throw new ApiError(400, `Missing required CSV column: ${col}`);
    }
  }

  const validQuestions: {
    questionType: QuestionType;
    questionText: string;
    optionA?: string | null;
    optionB?: string | null;
    optionC?: string | null;
    optionD?: string | null;
    correctOption?: CorrectOption | null;
    correctOptions?: CorrectOption[];
    explanation?: string;
    marks: number;
    examId: string;
    organizationId: string;
  }[] = [];

  const failedRows: { row: number; reason: string }[] = [];

  for (let i = 1; i < lines.length; i++) {
    // Basic split – assumes no commas inside field values
    const values = lines[i].split(',').map((v) => v.trim());
    const row: Record<string, string> = {};
    rawHeaders.forEach((h, idx) => {
      row[h] = values[idx] ?? '';
    });

    if (!row['question_text']) {
      failedRows.push({ row: i, reason: 'Empty question_text' });
      continue;
    }

    const missingOption = ['option_a', 'option_b', 'option_c', 'option_d'].find(
      (col) => !row[col]
    );
    if (missingOption) {
      failedRows.push({ row: i, reason: `Empty ${missingOption}` });
      continue;
    }

    const correctOption = row['correct_option']?.toUpperCase();
    if (!['A', 'B', 'C', 'D'].includes(correctOption)) {
      failedRows.push({
        row: i,
        reason: `Invalid correct_option "${row['correct_option']}". Must be A, B, C, or D`,
      });
      continue;
    }

    const marks = parseFloat(row['marks']);
    if (isNaN(marks) || marks <= 0) {
      failedRows.push({
        row: i,
        reason: `Invalid marks "${row['marks']}". Must be a positive number`,
      });
      continue;
    }

    validQuestions.push({
      questionType: QUESTION_TYPES.MCQ,
      questionText: row['question_text'],
      optionA: row['option_a'],
      optionB: row['option_b'],
      optionC: row['option_c'],
      optionD: row['option_d'],
      correctOption: correctOption as CorrectOption,
      correctOptions: [],
      explanation: row['explanation'] || undefined,
      marks,
      examId,
      organizationId,
    });
  }

  if (validQuestions.length > 0) {
    await questionRepository.bulkInsertQuestions(validQuestions);
  }

  return {
    totalInserted: validQuestions.length,
    failedRows,
  };
};
