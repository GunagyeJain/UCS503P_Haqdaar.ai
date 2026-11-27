import { Injectable } from '@nestjs/common';
import { Database } from '../db/database';
import { InjectDb } from '../db/database.module';
import { Profile } from '../domain/profile';
import type { InputMode } from '../match/match.service';

/** D1 Profile Store: the confirmed profiles sent for matching (matching fields only, NFR-05). */
@Injectable()
export class ProfileRepository {
  constructor(@InjectDb() private readonly db: Database) {}

  async save(profile: Profile, inputMode: InputMode): Promise<string> {
    const row = await this.db.one<{ id: string }>(
      'insert into profiles (input_mode, profile) values ($1, $2) returning id',
      [inputMode, JSON.stringify(profile)],
    );
    return row!.id;
  }

  findById(id: string) {
    return this.db.one<{ id: string; createdAt: Date; inputMode: InputMode; profile: Profile }>(
      'select id, created_at as "createdAt", input_mode as "inputMode", profile from profiles where id = $1',
      [id],
    );
  }
}
