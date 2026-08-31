import { z } from "zod";
import {
  DISABILITY_STATUSES,
  GENDERS,
  OCCUPATIONS,
  RESIDENCE_TYPES,
  SOCIAL_CATEGORIES,
} from "./enums";

/**
 * Canonical applicant profile — Phase 0 deliverable.
 *
 * Every field is OPTIONAL/nullable by design. A profile is built up
 * incrementally (typed form field-by-field, or voice turn-by-turn), so
 * "not answered yet" is the normal state for most of a session, not an
 * error state. `undefined` at match time resolves to the UNKNOWN verdict
 * for any criterion that field would otherwise decide — see
 * docs/phase0-requirements.md, "Resolution logic for UNKNOWN".
 *
 * This schema is imported by:
 *  - apps/web  — the typed form's client-side validation
 *  - apps/api  — request validation on /api/matching (Phase 2)
 *  - apps/api  — the voice profile-extraction layer's output contract (Phase 3),
 *    so a spoken answer and a typed answer are validated identically and can
 *    never diverge in shape.
 */
export const applicantProfileSchema = z
  .object({
    age: z.number().int().min(0).max(120).optional(),
    gender: z.enum(GENDERS).optional(),
    socialCategory: z.enum(SOCIAL_CATEGORIES).optional(),
    occupation: z.enum(OCCUPATIONS).optional(),
    residenceType: z.enum(RESIDENCE_TYPES).optional(),
    disabilityStatus: z.enum(DISABILITY_STATUSES).optional(),

    /** ISO 3166-2:IN state/UT code, e.g. "IN-PB". Central schemes ignore this field. */
    stateCode: z.string().regex(/^IN-[A-Z]{2}$/).optional(),

    /**
     * Annual household income in INR. Applicants report an exact figure when
     * they have one; `incomeBracketLower`/`Upper` accommodate a spoken range
     * ("one to one and a half lakh a year") when they don't. The matcher
     * treats an exact figure as `[value, value]`. See "Income handling" in
     * docs/phase0-requirements.md for how a bracket straddling a scheme's
     * cap resolves to UNKNOWN rather than a guess.
     */
    annualIncome: z.number().nonnegative().optional(),
    incomeBracketLower: z.number().nonnegative().optional(),
    incomeBracketUpper: z.number().nonnegative().optional(),

    /** Hectares. Land records in acres/bigha are converted before this field is set. */
    landHoldingHectares: z.number().nonnegative().optional(),

    isStudent: z.boolean().optional(),
  })
  .strict();

export type ApplicantProfile = z.infer<typeof applicantProfileSchema>;

/**
 * Merge a new (possibly partial) set of extracted/typed fields into an
 * existing profile without ever letting an absent field overwrite a known
 * value. A turn that mentions nothing new must not erase earlier answers;
 * a turn that states a value again must still correct an earlier one.
 */
export function mergeApplicantProfile(
  current: ApplicantProfile,
  patch: Partial<ApplicantProfile>,
): ApplicantProfile {
  const next: ApplicantProfile = { ...current };
  for (const [key, value] of Object.entries(patch) as [
    keyof ApplicantProfile,
    ApplicantProfile[keyof ApplicantProfile],
  ][]) {
    if (value !== undefined && value !== null) {
      (next as Record<string, unknown>)[key] = value;
    }
  }
  return applicantProfileSchema.parse(next);
}
