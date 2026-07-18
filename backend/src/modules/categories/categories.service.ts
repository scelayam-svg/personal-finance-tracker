import { prisma } from "../../lib/prisma";
import { CreateCategoryInput } from "./categories.schema";

export async function getCategoriesForUser(userId: string) {
  return prisma.category.findMany({
    where: {
      OR: [{ userId: null }, { userId }],
    },
    orderBy: { name: "asc" },
  });
}

export async function createCategory(userId: string, input: CreateCategoryInput) {
  const existing = await prisma.category.findFirst({
    where: { name: input.name, userId },
  });

  if (existing) {
    throw new Error("CATEGORY_ALREADY_EXISTS");
  }

  return prisma.category.create({
    data: {
      name: input.name,
      icon: input.icon,
      userId,
    },
  });
}