import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const globalCategories = [
  { name: "Comida", icon: "utensils" },
  { name: "Transporte", icon: "car" },
  { name: "Servicios", icon: "receipt" },
  { name: "Entretenimiento", icon: "film" },
  { name: "Salud", icon: "heart-pulse" },
  { name: "Otros", icon: "more-horizontal" },
];

async function main() {
  console.log("Seeding global categories...");

  for (const category of globalCategories) {
    const existing = await prisma.category.findFirst({
      where: { name: category.name, userId: null },
    });

    if (!existing) {
      await prisma.category.create({
        data: { name: category.name, icon: category.icon, userId: null },
      });
      console.log(`Created: ${category.name}`);
    } else {
      console.log(`Already exists: ${category.name}`);
    }
  }

  console.log("Seed completed.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });