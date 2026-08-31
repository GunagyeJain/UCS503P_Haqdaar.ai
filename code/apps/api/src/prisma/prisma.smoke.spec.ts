import { PrismaClient } from "@prisma/client";

describe("Prisma smoke test (Phase 1 QA gate)", () => {
  const prisma = new PrismaClient();

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("can write and read back a dummy ApplicantProfile row", async () => {
    const created = await prisma.applicantProfile.create({
      data: { age: 34, isStudent: false },
    });

    const found = await prisma.applicantProfile.findUnique({
      where: { id: created.id },
    });

    expect(found?.age).toBe(34);

    await prisma.applicantProfile.delete({ where: { id: created.id } });
  });
});
