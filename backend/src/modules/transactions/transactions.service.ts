import { prisma } from "../../lib/prisma";
import { convertToBaseCurrency } from "../../utils/currency";
import {
  CreateTransactionInput,
  UpdateTransactionInput,
  ListTransactionsQuery,
} from "./transactions.schema";

async function validateOwnership(
  userId: string,
  accountId: string,
  categoryId: string
) {
  const account = await prisma.account.findFirst({
    where: { id: accountId, userId },
  });

  if (!account) {
    throw new Error("ACCOUNT_NOT_FOUND");
  }

  const category = await prisma.category.findFirst({
    where: { id: categoryId, OR: [{ userId: null }, { userId }] },
  });

  if (!category) {
    throw new Error("CATEGORY_NOT_FOUND");
  }

  return account;
}

export async function createTransaction(userId: string, input: CreateTransactionInput) {
  const account = await validateOwnership(userId, input.accountId, input.categoryId);

  const { amountInBaseCurrency, exchangeRateUsed } = await convertToBaseCurrency(
    input.amount,
    account.currency
  );

  return prisma.transaction.create({
    data: {
      type: input.type,
      amount: input.amount,
      amountInBaseCurrency,
      exchangeRateUsed,
      description: input.description,
      date: new Date(input.date),
      accountId: input.accountId,
      categoryId: input.categoryId,
    },
  });
}

export async function listTransactions(userId: string, query: ListTransactionsQuery) {
  const { accountId, categoryId, startDate, endDate, page, limit } = query;

  const where = {
    account: { userId },
    ...(accountId && { accountId }),
    ...(categoryId && { categoryId }),
    ...((startDate || endDate) && {
      date: {
        ...(startDate && { gte: new Date(startDate) }),
        ...(endDate && { lte: new Date(endDate) }),
      },
    }),
  };

  const [transactions, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      include: { account: true, category: true },
      orderBy: { date: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.transaction.count({ where }),
  ]);

  return {
    data: transactions,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getTransactionById(userId: string, transactionId: string) {
  const transaction = await prisma.transaction.findFirst({
    where: { id: transactionId, account: { userId } },
    include: { account: true, category: true },
  });

  if (!transaction) {
    throw new Error("TRANSACTION_NOT_FOUND");
  }

  return transaction;
}

export async function updateTransaction(
  userId: string,
  transactionId: string,
  input: UpdateTransactionInput
) {
  const existing = await getTransactionById(userId, transactionId);

  let amountInBaseCurrency = existing.amountInBaseCurrency;
  let exchangeRateUsed = existing.exchangeRateUsed;

  if (input.amount !== undefined || input.accountId !== undefined) {
    const accountId = input.accountId ?? existing.accountId;
    const account = await prisma.account.findFirst({
      where: { id: accountId, userId },
    });

    if (!account) {
      throw new Error("ACCOUNT_NOT_FOUND");
    }

    const amount = input.amount ?? Number(existing.amount);
    const converted = await convertToBaseCurrency(amount, account.currency);
    amountInBaseCurrency = converted.amountInBaseCurrency as any;
    exchangeRateUsed = converted.exchangeRateUsed as any;
  }

  return prisma.transaction.update({
    where: { id: transactionId },
    data: {
      ...input,
      ...(input.date && { date: new Date(input.date) }),
      amountInBaseCurrency,
      exchangeRateUsed,
    },
  });
}

export async function deleteTransaction(userId: string, transactionId: string) {
  await getTransactionById(userId, transactionId); // valida ownership
  return prisma.transaction.delete({ where: { id: transactionId } });
}

export async function exportTransactionsToCsv(
  userId: string,
  filters: { accountId?: string; categoryId?: string; startDate?: string; endDate?: string }
) {
  const { accountId, categoryId, startDate, endDate } = filters;

  const where = {
    account: { userId },
    ...(accountId && { accountId }),
    ...(categoryId && { categoryId }),
    ...((startDate || endDate) && {
      date: {
        ...(startDate && { gte: new Date(startDate) }),
        ...(endDate && { lte: new Date(endDate) }),
      },
    }),
  };

  return prisma.transaction.findMany({
    where,
    include: { account: true, category: true },
    orderBy: { date: "desc" },
  });
}