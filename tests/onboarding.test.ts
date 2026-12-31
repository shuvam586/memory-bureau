import { describe, expect, it } from 'vitest';
import { bureauDate, step } from '../src/screens/onboarding/stages.ts';

describe('onboarding', () => {
  it('walks forward and back without picking a mode or replaying the loader', () => {
    expect(step('motion', 1)).toBe('welcome');
    expect(step('welcome', 1)).toBe('date');
    expect(step('date', 1)).toBe('identity');
    expect(step('identity', 1)).toBe('identity');
    expect(step('welcome', -1)).toBe('welcome');
    expect(step('identity', -1)).toBe('date');
    expect(step('card', 1)).toBe('card');
    expect(step('card', -1)).toBe('identity');
  });
  it('keeps the day and month and moves the year to 2035', () => {
    expect(bureauDate(new Date(2026, 11, 31))).toEqual({ text: '31/12/2035', iso: '2035-12-31' });
    expect(bureauDate(new Date(2028, 1, 29)).text).toBe('28/02/2035');
  });
});
