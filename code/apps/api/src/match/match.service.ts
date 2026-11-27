import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { normaliseProfileInput, Profile, ProfileSchema, REQUIRED_FIELDS, toMatchDocument } from '../domain/profile';
import { reasonFor, verifyFor } from '../domain/rules';
import { ProfileRepository } from '../profile/profile.repository';
import { SchemeRepository } from '../schemes/scheme.repository';
import { MatchLogRepository } from './match-log.repository';
import { rank } from './ranking';

export type InputMode = 'form' | 'voice' | 'text';

export interface MatchResult {
  slug: string;
  name: string;
  shortTitle: string | null;
  level: 'central' | 'state';
  states: string[];
  categories: string[];
  brief: string | null;
  benefitType: string | null;
  closeDate: string | null;
  closed: boolean;
  sourceUrl: string;
  status: 'eligible' | 'likely';
  score: number;
  /** the satisfied conditions, phrased from the citizen's profile (FR-06) */
  reasons: { condition: string; why: string }[];
  /** conditions the citizen should confirm */
  verify: string[];
  /** how many structured conditions this scheme has */
  conditionsChecked: number;
}

@Injectable()
export class MatchService {
  constructor(
    private readonly schemes: SchemeRepository,
    private readonly logs: MatchLogRepository,
    private readonly profiles: ProfileRepository,
  ) {}

  /** UC-04 step 2: normalise, and reject naming any missing or unreadable field. */
  validateProfile(input: unknown): Profile {
    if (!input || typeof input !== 'object') throw new BadRequestException('Body must contain a "profile" object');
    const { values, invalid } = normaliseProfileInput(input as Record<string, unknown>);
    const missing = REQUIRED_FIELDS.filter((f) => values[f] === undefined);
    if (missing.length || invalid.length) {
      throw new BadRequestException({
        message: missing.length ? `Missing required field(s): ${missing.join(', ')}` : `Unreadable field(s): ${invalid.join(', ')}`,
        missing,
        invalid,
      });
    }
    return ProfileSchema.parse(values);
  }

  async run(profile: Profile, today = new Date().toISOString().slice(0, 10)) {
    // DFD 4.2-4.3: one parameterised JSONB query, evaluated by haqdaar_match() in PostgreSQL.
    const rows = await this.schemes.match(toMatchDocument(profile));
    const ranked = rank(rows, profile, today);
    return ranked.map<MatchResult>((r) => ({
      slug: r.slug,
      name: r.name,
      shortTitle: r.shortTitle,
      level: r.level,
      states: r.states,
      categories: r.categories,
      brief: r.brief && r.brief.length > 280 ? `${r.brief.slice(0, 277)}…` : r.brief,
      benefitType: r.benefitType,
      closeDate: r.closeDate,
      closed: r.closed,
      sourceUrl: r.sourceUrl,
      status: r.status,
      score: r.score,
      reasons: r.passed.map((p) => ({ condition: p.label, why: reasonFor(p, profile) })),
      verify: r.verify.map((p) => verifyFor(p, profile)),
      conditionsChecked: Number(r.total),
    }));
  }

  /** UC-04 end to end: validate, store the profile (D1), match, rank, log (D3, FR-11), respond. */
  async match(input: unknown, mode: InputMode) {
    const started = performance.now();
    const profile = this.validateProfile(input);
    const [profileId, corpusVersion] = await Promise.all([this.profiles.save(profile, mode), this.schemes.corpusVersion()]);
    const results = await this.run(profile);
    const durationMs = Math.round(performance.now() - started);
    const eligible = results.filter((r) => r.status === 'eligible').length;
    const likely = results.length - eligible;
    const matchId = await this.logs.insert({
      profileId,
      corpusVersion,
      inputMode: mode,
      profile,
      eligible,
      likely,
      result: results.map((r) => [r.slug, r.status, r.score]),
      durationMs,
    });
    return {
      matchId,
      profileId,
      corpusVersion,
      durationMs,
      profile,
      counts: {
        total: results.length,
        eligible,
        likely,
        central: results.filter((r) => r.level === 'central').length,
        state: results.filter((r) => r.level === 'state').length,
        open: results.filter((r) => !r.closed).length,
      },
      categories: countBy(results.flatMap((r) => r.categories)),
      results,
    };
  }

  /** NFR-01 check: re-run a logged match and compare it with what was returned then. */
  async replay(id: string) {
    const log = await this.logs.findById(id);
    if (!log) throw new NotFoundException(`No match log ${id}`);
    const currentVersion = await this.schemes.corpusVersion();
    const now = await this.run(ProfileSchema.parse(log.profile), log.created_at.toISOString().slice(0, 10));
    const before = log.result.map(([slug, status]) => `${slug}:${status}`);
    const after = now.map((r) => `${r.slug}:${r.status}`);
    const identical = before.length === after.length && before.every((x, i) => x === after[i]);
    const beforeSet = new Set(before);
    const afterSet = new Set(after);
    return {
      id,
      loggedCorpusVersion: log.corpus_version,
      currentCorpusVersion: currentVersion,
      sameCorpus: log.corpus_version === currentVersion,
      identical,
      loggedCount: before.length,
      replayCount: after.length,
      added: after.filter((x) => !beforeSet.has(x)).slice(0, 50),
      removed: before.filter((x) => !afterSet.has(x)).slice(0, 50),
    };
  }
}

function countBy(values: string[]) {
  const m = new Map<string, number>();
  for (const v of values) m.set(v, (m.get(v) ?? 0) + 1);
  return [...m.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || (a.name < b.name ? -1 : 1));
}
