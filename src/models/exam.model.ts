import { ExamStatus } from '@prisma/client';

export interface ExamModel {
  id: string;
  title: string;
  description: string | null;
  status: ExamStatus;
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
}
