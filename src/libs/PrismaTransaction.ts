import type { Prisma } from "@prisma/client";
import type { DatabaseTransaction } from "@/libs/DatabaseTransaction";
import { prisma } from "@/libs/prisma";

export class PrismaTransaction implements DatabaseTransaction {
  async run<T>(
    callback: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    return prisma.$transaction(async (tx) => callback(tx));
  }
}
