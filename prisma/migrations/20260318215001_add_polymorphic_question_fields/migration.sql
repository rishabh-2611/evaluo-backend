-- CreateEnum
CREATE TYPE "QuestionType" AS ENUM ('MCQ', 'NAT', 'TRUE_FALSE', 'MSQ');

-- AlterTable
ALTER TABLE "Answer" ADD COLUMN     "selectedBoolean" BOOLEAN,
ADD COLUMN     "selectedOptions" "CorrectOption"[] DEFAULT ARRAY[]::"CorrectOption"[],
ADD COLUMN     "selectedText" TEXT;

-- AlterTable
ALTER TABLE "Question" ADD COLUMN     "correctBoolean" BOOLEAN,
ADD COLUMN     "correctOptions" "CorrectOption"[] DEFAULT ARRAY[]::"CorrectOption"[],
ADD COLUMN     "natAnswer" TEXT,
ADD COLUMN     "questionType" "QuestionType" NOT NULL DEFAULT 'MCQ',
ALTER COLUMN "optionA" DROP NOT NULL,
ALTER COLUMN "optionB" DROP NOT NULL,
ALTER COLUMN "optionC" DROP NOT NULL,
ALTER COLUMN "optionD" DROP NOT NULL,
ALTER COLUMN "correctOption" DROP NOT NULL;
