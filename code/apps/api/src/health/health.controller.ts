import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Controller("api/health")
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: "ok", db: "connected" };
    } catch (err) {
      throw new ServiceUnavailableException({
        status: "error",
        db: "unreachable",
        detail: err instanceof Error ? err.message : String(err),
      });
    }
  }
}
