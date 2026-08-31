import { Module } from "@nestjs/common";
import { PrismaModule } from "./prisma/prisma.module";
import { HealthModule } from "./health/health.module";

// Phase 2 adds SchemeModule + MatchingModule here.
// Phase 3 adds VoiceModule here.
@Module({
  imports: [PrismaModule, HealthModule],
})
export class AppModule {}
