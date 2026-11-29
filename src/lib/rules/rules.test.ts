import { describe, expect, it } from 'vitest';
import { DEFAULT_PROFILE, type Profile } from '../profile';
import { buildIndoor, DEFAULT_HOME } from './indoor';
import { savings } from './impact';
import { buildPlan } from './plan';

const profile: Profile = {
  ...DEFAULT_PROFILE, exercise: true, exerciseTypes: ['Running', 'Yoga or gym'],
  family: [{ name: 'Aarav', role: 'Child', conditions: ['Asthma'] }, { name: 'Asha', role: 'Older adult', conditions: ['Heart condition'] }],
};

describe('daily plan', () => {
  it('adds personalised family tips only when a profile exists', () => {
    expect(buildPlan(120, null).some((x) => x.who)).toBe(false);
    expect(buildPlan(120, profile).filter((x) => x.who).length).toBe(2);
  });
  it('does not treat missing NAQI as good air', () => {
    expect(buildPlan(null, null)[0].priority).toBe('high');
  });
  it('keeps item ids unique so completion ticks never collide', () => {
    const ids = buildPlan(120, profile).map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('raises priority for outdoor precautions on a poor-NAQI day', () => {
    const ex = buildPlan(250, profile).find((x) => x.cat === 'Morning');
    expect(ex?.priority).toBe('high');
    expect(ex?.title).toContain('indoors');
  });
});

describe('indoor coach', () => {
  it('puts wood cooking first and lowers the readiness score', () => {
    const r = buildIndoor({ ...DEFAULT_HOME, fuel: 'Wood' }, 250);
    expect(r.recs[0].priority).toBe('high');
    expect(r.score).toBeLessThan(100);
  });
});

describe('savings', () => {
  it('splits carpool distance and never goes negative', () => {
    const s = savings(10, 'Petrol car', 'Carpool (3 people)', 100);
    expect(s.km).toBeCloseTo(6.667, 2);
    expect(s.co2Kg).toBeGreaterThan(0);
    expect(savings(10, 'Petrol scooter', 'Cycle or walk', 100).co2Kg).toBeGreaterThan(0);
  });
});
