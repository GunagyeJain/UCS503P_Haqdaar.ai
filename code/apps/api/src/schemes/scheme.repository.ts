import { Injectable } from '@nestjs/common';
import { PoolClient } from 'pg';
import { Database } from '../db/database';
import { InjectDb } from '../db/database.module';
import { Predicate, RuleSet } from '../domain/rules';

export interface SchemeQuery {
  q?: string;
  level?: 'central' | 'state';
  state?: string;
  category?: string;
  page: number;
  size: number;
}

/** One row of `haqdaar_match()` joined with the scheme card it refers to. */
export interface MatchRow {
  status: 'eligible' | 'likely';
  passed: Predicate[];
  verify: Predicate[];
  slug: string;
  name: string;
  shortTitle: string | null;
  level: 'central' | 'state';
  states: string[];
  categories: string[];
  brief: string | null;
  benefitType: string | null;
  closeDate: string | null;
  sourceUrl: string;
  total: number;
}

export const SCHEME_CARD_COLUMNS = `s.slug, s.name, s.short_title as "shortTitle", s.level, s.states, s.categories,
  s.brief, s.benefit_type as "benefitType", to_char(s.close_date, 'YYYY-MM-DD') as "closeDate", s.source_url as "sourceUrl",
  s.ministry`;

/**
 * Data access for the scheme corpus (D2): browsing, statistics, the curator's review queue and
 * the deterministic matcher. Services hold the use-case logic; this class holds the SQL (NFR-06).
 */
@Injectable()
export class SchemeRepository {
  constructor(@InjectDb() private readonly db: Database) {}

  async corpusVersion(): Promise<number> {
    return (await this.db.one<{ v: number }>('select haqdaar_corpus_version() as v'))!.v;
  }

  async health() {
    const row = await this.db.one<{ schemes: number; v: number }>(
      'select (select count(*)::int from schemes where withdrawn_at is null) as schemes, haqdaar_corpus_version() as v',
    );
    return { schemes: row?.schemes ?? 0, corpusVersion: row?.v ?? 0 };
  }

  /** DFD 4.2-4.3: one parameterised call evaluates every scheme's JSONB rules in PostgreSQL. */
  match(matchDocument: object) {
    return this.db.query<MatchRow>(
      `select m.status, m.passed, m.verify, s.slug, s.name, s.short_title as "shortTitle", s.level, s.states,
              s.categories, s.brief, s.benefit_type as "benefitType", to_char(s.close_date, 'YYYY-MM-DD') as "closeDate",
              s.source_url as "sourceUrl", jsonb_array_length(s.rules->'all') as total
       from haqdaar_match($1::jsonb) m join schemes s on s.id = m.scheme_id`,
      [JSON.stringify(matchDocument)],
    );
  }

  async list(q: SchemeQuery) {
    const rows = await this.db.query(
      `select ${SCHEME_CARD_COLUMNS}, count(*) over() as total
       from schemes s
       where s.withdrawn_at is null
         and ($1::text is null or s.search_doc @@ websearch_to_tsquery('english', $1))
         and ($2::text is null or s.level = $2)
         and ($3::text is null or $3 = any(s.states) or s.states = '{}')
         and ($4::text is null or $4 = any(s.categories))
       order by case when $1::text is null then 0 else ts_rank(s.search_doc, websearch_to_tsquery('english', $1)) end desc,
                s.name asc, s.slug asc
       limit $5 offset $6`,
      [q.q?.trim() || null, q.level ?? null, q.state ?? null, q.category ?? null, q.size, (q.page - 1) * q.size],
    );
    return { total: rows.length ? Number(rows[0].total) : 0, items: rows.map(({ total: _t, ...r }) => r) };
  }

  findBySlug(slug: string) {
    return this.db.one(
      `select ${SCHEME_CARD_COLUMNS}, s.scheme_type as "schemeType", s.scheme_for as "schemeFor", s.department,
              s.implementing_agency as "implementingAgency", s.sub_categories as "subCategories", s.tags,
              s.description_md as "descriptionMd", s.benefits_md as "benefitsMd", s.exclusions_md as "exclusionsMd",
              s.eligibility_md as "eligibilityMd", s.documents_md as "documentsMd", s.application_md as "applicationMd",
              s.application_modes as "applicationModes", s.apply_url as "applyUrl", s.references_json as "references",
              s.is_dbt as "isDbt", to_char(s.open_date, 'YYYY-MM-DD') as "openDate", s.rules,
              s.review_status as "reviewStatus", s.review_reasons as "reviewReasons", s.curator_note as "curatorNote",
              s.corpus_version as "corpusVersion", s.scraped_at as "scrapedAt", s.withdrawn_at as "withdrawnAt"
       from schemes s where s.slug = $1`,
      [slug],
    );
  }

  async totals() {
    const [row] = await this.db.query(
      `select count(*)::int as total,
              count(*) filter (where level = 'central')::int as central,
              count(*) filter (where level = 'state')::int as state,
              count(*) filter (where jsonb_array_length(rules->'all') > 0)::int as "withRules",
              count(*) filter (where review_status = 'flagged')::int as flagged,
              coalesce(sum(jsonb_array_length(rules->'all')), 0)::int as predicates,
              haqdaar_corpus_version() as "corpusVersion"
       from schemes where withdrawn_at is null`,
    );
    return row;
  }

  countByState() {
    return this.db.query(
      `select st as state, count(*)::int as count
       from schemes, unnest(states) st where withdrawn_at is null group by st order by count desc, st`,
    );
  }

  countByCategory() {
    return this.db.query(
      `select c as category, count(*)::int as count
       from schemes, unnest(categories) c where withdrawn_at is null group by c order by count desc, c`,
    );
  }

  /** How many schemes carry each kind of condition (e.g. how many have an age limit). */
  countByConditionField() {
    return this.db.query<{ field: string; schemes: number }>(
      `select p->>'field' as field, count(distinct s.id)::int as schemes
       from schemes s, jsonb_array_elements(s.rules->'all') p
       where s.withdrawn_at is null group by 1 order by 2 desc`,
    );
  }

  countByReviewStatus() {
    return this.db.query(
      `select review_status as status, count(*)::int as count from schemes where withdrawn_at is null group by 1 order by 1`,
    );
  }

  async reviewQueue(status: string, q: string | undefined, size: number, offset: number) {
    const rows = await this.db.query(
      `select slug, name, level, states, review_status as "reviewStatus", review_reasons as "reviewReasons",
              rules, eligibility_md as "eligibilityMd", curator_note as "curatorNote", source_url as "sourceUrl",
              updated_at as "updatedAt", count(*) over() as total
       from schemes
       where withdrawn_at is null and ($1 = 'all' or review_status = $1)
         and ($2::text is null or search_doc @@ websearch_to_tsquery('english', $2))
       order by array_length(review_reasons, 1) desc nulls last, name, slug
       limit $3 offset $4`,
      [status, q?.trim() || null, size, offset],
    );
    return { total: rows.length ? Number(rows[0].total) : 0, items: rows.map(({ total: _t, ...r }) => r) };
  }

  /** UC-07: runs a curator correction in one transaction, through the methods of {@link CurationTx}. */
  curate<T>(fn: (tx: CurationTx) => Promise<T>): Promise<T> {
    return this.db.tx((c) => fn(new CurationTx(c)));
  }
}

/** The statements a curator edit needs, bound to one open transaction. */
export class CurationTx {
  constructor(private readonly c: PoolClient) {}

  async lockBySlug(slug: string) {
    const row = (await this.c.query('select id, rules, review_status from schemes where slug = $1 for update', [slug])).rows[0];
    return row as { id: number; rules: RuleSet; review_status: string } | undefined;
  }

  /** A rule change is a new corpus version, so match logs stay reproducible (NFR-01). */
  async newCuratorCorpusVersion(): Promise<number> {
    const run = (
      await this.c.query(
        "insert into ingest_runs (mode, triggered_by, status, finished_at) values ('curator', 'admin', 'succeeded', now()) returning id",
      )
    ).rows[0];
    await this.c.query('update ingest_runs set corpus_version = $1, updated = 1 where id = $1', [run.id]);
    return run.id;
  }

  async updateScheme(id: number, rules: RuleSet, status: string, note: string | null, corpusVersion: number | null) {
    await this.c.query(
      `update schemes set rules = $2, review_status = $3, curator_note = coalesce($4, curator_note),
         corpus_version = coalesce($5, corpus_version), updated_at = now(),
         review_reasons = case when $3 = 'flagged' then review_reasons else '{}' end
       where id = $1`,
      [id, JSON.stringify(rules), status, note, corpusVersion],
    );
  }

  async recordEdit(schemeId: number, status: string, oldRules: RuleSet, newRules: RuleSet, note: string | null) {
    await this.c.query(
      'insert into curator_edits (scheme_id, review_status, old_rules, new_rules, note) values ($1, $2, $3, $4, $5)',
      [schemeId, status, JSON.stringify(oldRules), JSON.stringify(newRules), note],
    );
  }
}
