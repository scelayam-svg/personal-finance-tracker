import { prisma } from "../../lib/prisma";
import { CreateAccountInput, UpdateAccountInput } from "./accounts.schema";

export async function createAccount(userId: string, input: CreateAccountInput) {
  return prisma.account.create({
    data: {
      ...input,
      userId,
    },
  });
}

export async function getAccountsByUser(userId: string) {
  return prisma.account.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

export async function getAccountById(userId: string, accountId: string) {
  const account = await prisma.account.findFirst({
    where: { id: accountId, userId },
  });

  if (!account) {
    throw new Error("ACCOUNT_NOT_FOUND");
  }

  return account;
}

export async function updateAccount(
  userId: string,
  accountId: string,
  input: UpdateAccountInput
) {
  await getAccountById(userId, accountId); // valida ownership

  return prisma.account.update({
    where: { id: accountId },
    data: input,
  });
}

export async function deleteAccount(userId: string, accountId: string) {
  await getAccountById(userId, accountId); // valida ownership

  return prisma.account.delete({
    where: { id: accountId },
  });
}