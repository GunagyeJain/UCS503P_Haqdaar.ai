import { Injectable } from '@nestjs/common';
import { Database } from '../db/database';
import { InjectDb } from '../db/database.module';
import { Profile } from '../domain/profile';
import type { InputMode } from './match.service';

export interface NewMatchLog {
  profileId: string;
  corpusVersion: number;
  inputMode: InputMode;
  profile: Profile;
  eligible: number;
  likely: number;
  /** [[slug, status, score], ...] in rank order */
  result: [string, string, number][];
  durationMs: number;
}

/** D3 Match Log: every match request and its result, for audit and replay (FR-11, NFR-01). */
@Injectable()
export class MatchLogRepository {
  constructor(@InjectDb() private readonly db: Database) {}

  async insert(log: NewMatchLog): Promise<string> {
    const row = await this.db.one<{ id: string }>(
      `insert into match_logs (profile_id, corpus_version, input_mode, profile, eligible_count, likely_count, result, duration_ms)
       values ($1, $2, $3, $4, $5, $6, $7, $8) returning id`,
      [log.profileId, log.corpusVersion, log.inputMode, JSON.stringify(log.profile), log.eligible, log.likely,
       JSON.stringify(log.result), log.durationMs],
    );
    return row!.id;
  }

  findById(id: string) {
    return this.db.one<{ profile: Profile; result: [string, string, number][]; corpus_version: number; created_at: Date }>(
      'select profile, result, corpus_version, created_at from match_logs where id = $1',
      [id],
    );
  }

  summary() {
    return this.db.one(
      `select count(*)::int as total,
              count(*) filter (where created_at > now() - interval '7 days')::int as "last7Days",
              coalesce(round(avg(duration_ms)), 0)::int as "avgDurationMs",
              coalesce(round(avg(eligible_count + likely_count)), 0)::int as "avgResults",
              count(*) filter (where input_mode = 'voice')::int as voice,
              count(*) filter (where input_mode = 'text')::int as text,
              count(*) filter (where input_mode = 'form')::int as form
       from match_logs`,
    );
  }

  async page(size: number, offset: number) {
    const rows = await this.db.query(
      `select id, created_at as "createdAt", corpus_version as "corpusVersion", input_mode as "inputMode",
              eligible_count as eligible, likely_count as likely, duration_ms as "durationMs",
              profile->>'state' as state, profile->>'age' as age, profile->>'gender' as gender,
              count(*) over() as total
       from match_logs order by created_at desc limit $1 offset $2`,
      [size, offset],
    );
    return { total: rows.length ? Number(rows[0].total) : 0, items: rows.map(({ total: _t, ...r }) => r) };
  }
}
