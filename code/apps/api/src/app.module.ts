import { Controller, Get, Module } from '@nestjs/common';
import { AdminController } from './admin/admin.controller';
import { AdminService } from './admin/admin.service';
import { DatabaseModule } from './db/database.module';
import { IngestRunRepository } from './ingest/ingest-run.repository';
import { MatchLogRepository } from './match/match-log.repository';
import { MatchController } from './match/match.controller';
import { MatchService } from './match/match.service';
import { ExtractorService } from './profile/extractor.service';
import { ProfileController } from './profile/profile.controller';
import { ProfileRepository } from './profile/profile.repository';
import { SttService } from './profile/stt.service';
import { SchemeRepository } from './schemes/scheme.repository';
import { SchemesController } from './schemes/schemes.controller';
import { SchemesService } from './schemes/schemes.service';

@Controller('health')
class HealthController {
  constructor(private readonly schemes: SchemeRepository) {}

  @Get()
  async health() {
    return { status: 'ok', ...(await this.schemes.health()) };
  }
}

@Module({
  imports: [DatabaseModule],
  controllers: [HealthController, SchemesController, ProfileController, MatchController, AdminController],
  providers: [
    // repositories: data access (NFR-06)
    SchemeRepository,
    ProfileRepository,
    MatchLogRepository,
    IngestRunRepository,
    // services: use-case logic
    SchemesService,
    MatchService,
    SttService,
    ExtractorService,
    AdminService,
  ],
})
export class AppModule {}
