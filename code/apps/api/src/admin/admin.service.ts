import { ConflictException, Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { z } from 'zod';
import { config } from '../config';
import { PROFILE_FIELDS } from '../domain/profile';
import { Predicate, predicateLabel, RuleSet } from '../domain/rules';
import { IngestRunRepository } from '../ingest/ingest-run.repository';
import { MatchLogRepository } from '../match/match-log.repository';
import { MatchService } from '../match/match.service';
import { SchemeRepository } from '../schemes/scheme.repository';
import { SchemesService } from '../schemes/schemes.service';

const num = z.number().finite();
export const PredicateInput = z
  .object({
    id: z.string().max(40).optional(),
    field: z.enum(PROFILE_FIELDS as [string, ...string[]]),
    op: z.enum(['in', 'eq', 'gte', 'lte', 'between']),
    value: z.union([z.array(z.string().min(1)).min(1), z.boolean(), num, z.tuple([num, num])]),
    strict: z.union([num, z.tuple([num, num])]).optional(),
    strength: z.enum(['hard', 'soft']).optional(),
    src: z.enum(['myscheme-facet', 'eligibility-text', 'curator']).optional(),
  })
  .refine(
    (p) =>
      (p.op === 'in' && Array.isArray(p.value) && typeof p.value[0] === 'string') ||
      (p.op === 'eq' && typeof p.value === 'boolean') ||
      ((p.op === 'gte' || p.op === 'lte') && typeof p.value === 'number') ||
      (p.op === 'between' && Array.isArray(p.value) && typeof p.value[0] === 'number' && p.value[0] <= (p.value[1] as number)),
    { message: 'value does not fit the operator (in: list of values, eq: true/false, gte/lte: number, between: [lo, hi])' },
  );

export const SchemeEdit = z.object({
  rules: z.array(PredicateInput).max(30).optional(),
  reviewStatus: z.enum(['approved', 'edited', 'flagged']),
  note: z.string().max(1000).optional(),
});

const STALE_RUN_MS = 4 * 60 * 60 * 1000;

@Injectable()
export class AdminService {
  private readonly logger = new Logger('Admin');

  constructor(
    private readonly schemes: SchemesService,
    private readonly matcher: MatchService,
    private readonly schemeRepo: SchemeRepository,
    private readonly runRepo: IngestRunRepository,
    private readonly matchLogs: MatchLogRepository,
  ) {}

  async overview() {
    const [stats, review, matches, runs] = await Promise.all([
      this.schemes.stats(),
      this.schemeRepo.countByReviewStatus(),
      this.matchLogs.summary(),
      this.runs(8),
    ]);
    return { stats, review, matches, runs };
  }

  runs(limit = 50) {
    return this.runRepo.recent(limit);
  }

  /** UC-06 trigger: starts the batch job in its own process and returns its run id. */
  async startRun(mode: 'refresh' | 'ingest') {
    // A serverless function cannot keep a child process or write the scrape cache, so on the
    // hosted deployment runs come from the CLI or the scheduled workflow instead (UC-06).
    if (process.env.VERCEL) {
      throw new ServiceUnavailableException(
        'Scrape and ingest runs cannot start on the hosted API. Run them from the CLI (npm run scrape, npm run ingest) ' +
          'or the weekly "Weekly scheme refresh" GitHub workflow.',
      );
    }
    const running = await this.runRepo.findRunning();
    if (running) {
      if (Date.now() - running.started_at.getTime() < STALE_RUN_MS) {
        throw new ConflictException(`Run ${running.id} is still in progress`);
      }
      await this.runRepo.markFailed(running.id, 'abandoned (stale)');
    }
    const runId = await this.runRepo.create(mode === 'refresh' ? 'scrape+ingest' : 'ingest', 'admin');
    const cli = path.join(__dirname, '..', 'cli.js');
    const logDir = path.join(path.dirname(config.myscheme.cacheDir), 'logs');
    fs.mkdirSync(logDir, { recursive: true });
    const out = fs.openSync(path.join(logDir, `run-${runId}.log`), 'a');
    const child = spawn(process.execPath, [cli, mode, '--run-id', String(runId), '--triggered-by', 'admin'], {
      detached: true,
      stdio: ['ignore', out, out],
      windowsHide: true,
    });
    child.on('error', (err) => this.logger.error(`run ${runId} failed to start: ${err.message}`));
    child.unref();
    this.logger.log(`started ${mode} run ${runId} (pid ${child.pid})`);
    return { runId: runId, mode };
  }

  async reviewQueue(status: string, page: number, q?: string) {
    const size = 20;
    const { total, items } = await this.schemeRepo.reviewQueue(status, q, size, (page - 1) * size);
    return { total, page, size, items };
  }

  /** Curator correction (UC-07, UC-06 4a): new rules and/or a review decision, audited. */
  async editScheme(slug: string, edit: z.infer<typeof SchemeEdit>) {
    return this.schemeRepo.curate(async (tx) => {
      const prev = await tx.lockBySlug(slug);
      if (!prev) throw new NotFoundException(`No scheme with slug "${slug}"`);
      let rules: RuleSet = prev.rules;
      let corpusVersion: number | null = null;
      if (edit.rules) {
        rules = {
          version: 1,
          all: edit.rules.map((p, i) => {
            const base = { ...p, id: p.id ?? `${p.field}-${i}`, src: p.src ?? 'curator' } as Omit<Predicate, 'label'>;
            return { ...base, label: predicateLabel(base) };
          }),
        };
        // A rule change is a new corpus version, so match logs stay reproducible (NFR-01).
        if (JSON.stringify(rules) !== JSON.stringify(prev.rules)) corpusVersion = await tx.newCuratorCorpusVersion();
      }
      const status = corpusVersion !== null ? 'edited' : edit.reviewStatus;
      await tx.updateScheme(prev.id, rules, status, edit.note ?? null, corpusVersion);
      await tx.recordEdit(prev.id, status, prev.rules, rules, edit.note ?? null);
      return { slug, reviewStatus: status, rules, corpusVersion };
    });
  }

  async matches(page: number) {
    const size = 25;
    const { total, items } = await this.matchLogs.page(size, (page - 1) * size);
    return { total, page, size, items };
  }

  replay(id: string) {
    return this.matcher.replay(id);
  }
}
