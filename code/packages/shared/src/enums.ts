/**
 * Single source of truth for every categorical value used in the applicant
 * profile and in scheme eligibility rules. Both the Prisma schema (Phase 1)
 * and the scraper normaliser (Phase 2) must import from here rather than
 * redeclaring these lists, or the three representations (DB, API, UI) will
 * drift apart.
 */

export const GENDERS = ["MALE", "FEMALE", "OTHER"] as const;
export type Gender = (typeof GENDERS)[number];

export const SOCIAL_CATEGORIES = ["GENERAL", "OBC", "SC", "ST", "EWS"] as const;
export type SocialCategory = (typeof SOCIAL_CATEGORIES)[number];

export const OCCUPATIONS = [
  "FARMER",
  "STUDENT",
  "UNEMPLOYED",
  "SELF_EMPLOYED",
  "SALARIED",
  "DAILY_WAGE_LABOURER",
  "ARTISAN",
  "OTHER",
] as const;
export type Occupation = (typeof OCCUPATIONS)[number];

export const RESIDENCE_TYPES = ["RURAL", "URBAN"] as const;
export type ResidenceType = (typeof RESIDENCE_TYPES)[number];

export const DISABILITY_STATUSES = ["NONE", "PARTIAL", "SEVERE"] as const;
export type DisabilityStatus = (typeof DISABILITY_STATUSES)[number];

/**
 * Wildcard used by categorical eligibility predicates to mean "excludes
 * nobody" — always present rather than modelled as an absent/null field, so
 * matching stays a flat containment test instead of a null-check branch.
 * See docs/phase0-requirements.md, "Predicate types".
 */
export const CATEGORY_WILDCARD = "*" as const;
