import { isTargeting, Predicate } from '../src/domain/rules';

const p = (over: Partial<Predicate>): Predicate =>
  ({ id: 'x', field: 'age', op: 'in', value: [], src: 'myscheme-facet', label: '', ...over }) as Predicate;

describe('isTargeting: does a condition single out a group?', () => {
  it('age, state and rural/urban limits do not', () => {
    expect(isTargeting(p({ field: 'age', op: 'between', value: [18, 40] }))).toBe(false);
    expect(isTargeting(p({ field: 'state', op: 'in', value: ['Punjab'] }))).toBe(false);
    expect(isTargeting(p({ field: 'residence', op: 'in', value: ['rural'] }))).toBe(false);
  });

  it('occupations, students, disability, BPL and specific groups do', () => {
    expect(isTargeting(p({ field: 'occupation', op: 'in', value: ['student'] }))).toBe(true);
    expect(isTargeting(p({ field: 'student', op: 'eq', value: true }))).toBe(true);
    expect(isTargeting(p({ field: 'disability', op: 'eq', value: true }))).toBe(true);
    expect(isTargeting(p({ field: 'bpl', op: 'eq', value: true }))).toBe(true);
    expect(isTargeting(p({ field: 'gender', op: 'in', value: ['female'] }))).toBe(true);
    expect(isTargeting(p({ field: 'caste', op: 'in', value: ['sc', 'st'] }))).toBe(true);
    expect(isTargeting(p({ field: 'marital_status', op: 'in', value: ['widowed'] }))).toBe(true);
  });

  it('lists that still take almost everyone do not', () => {
    expect(isTargeting(p({ field: 'caste', op: 'in', value: ['general', 'sc', 'st'] }))).toBe(false);
    expect(isTargeting(p({ field: 'gender', op: 'in', value: ['female', 'male'] }))).toBe(false);
    expect(isTargeting(p({ field: 'gov_employee', op: 'eq', value: false }))).toBe(false);
  });

  it('low income ceilings do; middle-class ones do not', () => {
    expect(isTargeting(p({ field: 'annual_income', op: 'lte', value: 250000 }))).toBe(true);
    expect(isTargeting(p({ field: 'annual_income', op: 'lte', value: 800000 }))).toBe(true);
    expect(isTargeting(p({ field: 'annual_income', op: 'lte', value: 1200000 }))).toBe(false);
    expect(isTargeting(p({ field: 'annual_income', op: 'gte', value: 100000 }))).toBe(false);
  });
});
