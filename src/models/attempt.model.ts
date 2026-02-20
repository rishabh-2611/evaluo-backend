import { AttemptStatus } from '@prisma/client';

export interface AttemptModel {
  id: string;
  studentId: string;
  examId: string;
  organizationId: string;
  status: AttemptStatus;
  totalScore: number | null;
  startedAt: Date;
  submittedAt: Date | null;
}
