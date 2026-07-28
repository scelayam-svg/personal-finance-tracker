/*
  Warnings:

  - Added the required column `accountId` to the `fixed_expenses` table without a default value. This is not possible if the table is not empty.
  - Added the required column `accountId` to the `incomes` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "fixed_expenses" ADD COLUMN     "accountId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "incomes" ADD COLUMN     "accountId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "transactions" ADD COLUMN     "generatedFromId" TEXT;

-- AddForeignKey
ALTER TABLE "fixed_expenses" ADD CONSTRAINT "fixed_expenses_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "incomes" ADD CONSTRAINT "incomes_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
