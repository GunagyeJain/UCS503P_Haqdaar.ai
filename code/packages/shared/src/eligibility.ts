import { z } from "zod";
import {
  CATEGORY_WILDCARD,
  DISABILITY_STATUSES,
  GENDERS,
  OCCUPATIONS,
  RESIDENCE_TYPES,
  SOCIAL_CATEGORIES,
} from "./enums";

/**
 * Predicate types a v1 scheme rule can express, decided in Phase 0 against
 * 10–15 hand-reviewed clauses from myscheme.gov.in. Anything eligibility
 * prose states that doesn't fit one of these four shapes (e.g. a
 * conditional like "SC/ST only if male") is NOT modelled — it is relaxed to
 * the wildcard and the scheme is flagged for manual review (Phase 2).
 * Extending this list is a Phase-2+ decision, not a Phase-0 one.
 */
export const PREDICATE_TYPES = ["RANGE", "ENUM_SET", "BOOLEAN", "WILDCARD"] as const;
export type PredicateType = (typeof PREDICATE_TYPES)[number];

/**
 * A numeric bound. `null` means "unbounded" so a missing minAge/maxAge etc.
 * always evaluates as trivially satisfied rather than requiring a null
 * branch in the matching query.
 */
const rangeBound = z.number().nullable();

export const eligibilityRuleSchema = z
  .object({
    minAge: rangeBound.default(null),
    maxAge: rangeBound.default(null),
    maxAnnualIncome: rangeBound.default(null),

    gender: z.union([z.enum(GENDERS), z.literal(CATEGORY_WILDCARD)]).default(CATEGORY_WILDCARD),
    socialCategory: z
      .array(z.union([z.enum(SOCIAL_CATEGORIES), z.literal(CATEGORY_WILDCARD)]))
      .default([CATEGORY_WILDCARD]),
    occupation: z
      .array(z.union([z.enum(OCCUPATIONS), z.literal(CATEGORY_WILDCARD)]))
      .default([CATEGORY_WILDCARD]),
    residenceType: z
      .union([z.enum(RESIDENCE_TYPES), z.literal(CATEGORY_WILDCARD)])
      .default(CATEGORY_WILDCARD),
    states: z.array(z.string()).default([CATEGORY_WILDCARD]),

    requiresDisability: z.enum(DISABILITY_STATUSES).nullable().default(null),
    maxLandHoldingHectares: rangeBound.default(null),
    isStudentOnly: z.boolean().default(false),
  })
  .strict();

export type EligibilityRule = z.infer<typeof eligibilityRuleSchema>;

/**
 * Which applicant-profile field each criterion reads, and which predicate
 * type it uses. This is the data dictionary from Phase 0: eligibility prose
 * -> structured predicate. `satisfies` below fails typecheck if a rule
 * field is added here without a corresponding profile field, so the two
 * schemas cannot silently drift apart.
 */
export const ELIGIBILITY_CRITERION_META = {
  minAge: { predicate: "RANGE", profileField: "age" },
  maxAge: { predicate: "RANGE", profileField: "age" },
  maxAnnualIncome: { predicate: "RANGE", profileField: "annualIncome" },
  gender: { predicate: "ENUM_SET", profileField: "gender" },
  socialCategory: { predicate: "ENUM_SET", profileField: "socialCategory" },
  occupation: { predicate: "ENUM_SET", profileField: "occupation" },
  residenceType: { predicate: "ENUM_SET", profileField: "residenceType" },
  states: { predicate: "ENUM_SET", profileField: "stateCode" },
  requiresDisability: { predicate: "BOOLEAN", profileField: "disabilityStatus" },
  maxLandHoldingHectares: { predicate: "RANGE", profileField: "landHoldingHectares" },
  isStudentOnly: { predicate: "BOOLEAN", profileField: "isStudent" },
} as const satisfies Record<keyof EligibilityRule, { predicate: PredicateType; profileField: string }>;

/** Per-criterion verdict. UNKNOWN, not FAIL, is the default for an unasked field. */
export const CRITERION_VERDICTS = ["PASS", "FAIL", "UNKNOWN"] as const;
export type CriterionVerdict = (typeof CRITERION_VERDICTS)[number];
