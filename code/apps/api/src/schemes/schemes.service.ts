import { Injectable, NotFoundException } from '@nestjs/common';
import { IngestRunRepository } from '../ingest/ingest-run.repository';
import { SchemeQuery, SchemeRepository } from './scheme.repository';

@Injectable()
export class SchemesService {
  constructor(
    private readonly schemes: SchemeRepository,
    private readonly runs: IngestRunRepository,
  ) {}

  async list(q: SchemeQuery) {
    const { total, items } = await this.schemes.list(q);
    return { total, page: q.page, size: q.size, items };
  }

  async get(slug: string) {
    const row = await this.schemes.findBySlug(slug);
    if (!row) throw new NotFoundException(`No scheme with slug "${slug}"`);
    return row;
  }

  async stats() {
    const [totals, states, categories, fields, lastRun] = await Promise.all([
      this.schemes.totals(),
      this.schemes.countByState(),
      this.schemes.countByCategory(),
      this.schemes.countByConditionField(),
      this.runs.lastSucceeded(),
    ]);
    return { ...totals, states, categories, fields, lastRun };
  }
}
