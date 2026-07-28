-- AlterTable
ALTER TABLE "fixed_expenses" ADD COLUMN     "lastGeneratedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "incomes" ADD COLUMN     "lastGeneratedAt" TIMESTAMP(3);
