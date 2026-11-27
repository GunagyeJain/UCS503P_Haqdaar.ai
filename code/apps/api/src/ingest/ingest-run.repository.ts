import { Injectable } from '@nestjs/common';
import { Database } from '../db/database';
import { InjectDb } from '../db/database.module';

export type RunMode = 'scrape+ingest' | 'ingest' | 'curator';

/** Data access for `ingest_runs`: the history and status of every corpus job (UC-06 step 6). */
@Injectable()
export class IngestRunRepository {
  constructor(@InjectDb() private readonly db: Database) {}

  recent(limit = 50) {
    return this.db.query(
      `select id, mode, status, triggered_by as "triggeredBy", started_at as "startedAt", finished_at as "finishedAt",
              corpus_version as "corpusVersion", listed, added, updated, unchanged, withdrawn, failed, flagged, error,
              report->'scrape'->'requests' as requests
       from ingest_runs order by id desc limit $1`,
      [limit],
    );
  }

  lastSucceeded() {
    return this.db.one(
      `select id, mode, status, started_at as "startedAt", finished_at as "finishedAt", listed, added, updated, flagged
       from ingest_runs where status = 'succeeded' order by id desc limit 1`,
    );
  }

  findRunning() {
    return this.db.one<{ id: number; started_at: Date }>(
      "select id, started_at from ingest_runs where status = 'running' order by id desc limit 1",
    );
  }

  async create(mode: RunMode, triggeredBy: string): Promise<number> {
    const row = await this.db.one<{ id: number }>(
      'insert into ingest_runs (mode, triggered_by) values ($1, $2) returning id',
      [mode, triggeredBy],
    );
    return row!.id;
  }

  async markFailed(id: number, error: string) {
    await this.db.query("update ingest_runs set status = 'failed', finished_at = now(), error = $2 where id = $1", [
      id,
      error.slice(0, 2000),
    ]);
  }
}
