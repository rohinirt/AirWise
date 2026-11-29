import { describe, expect, it } from 'vitest';
import { BANDS, bandFor, gaugeFraction, naqiCategory, ratioLevel } from './aqi';

describe('India CPCB NAQI helpers', () => {
  it('uses the six CPCB categories and boundary values', () => {
    expect(bandFor(50).name).toBe('Good');
    expect(bandFor(51).name).toBe('Satisfactory');
    expect(bandFor(100).name).toBe('Satisfactory');
    expect(bandFor(101).name).toBe('Moderate');
    expect(bandFor(200).name).toBe('Moderate');
    expect(bandFor(201).name).toBe('Poor');
    expect(bandFor(301).name).toBe('Very Poor');
    expect(bandFor(401).name).toBe('Severe');
    expect(naqiCategory(120)).toBe('Moderate');
    expect(BANDS).toHaveLength(6);
  });
  it('maps NAQI onto the gauge with equal-width category bands', () => {
    expect(gaugeFraction(0)).toBe(0);
    expect(gaugeFraction(500)).toBe(1);
    expect(gaugeFraction(50)).toBeCloseTo(1 / 6, 9);
    expect(gaugeFraction(-20)).toBe(0);
  });
  it('rates pollutant-to-guideline ratios', () => {
    expect(ratioLevel(0.5)).toBe(1);
    expect(ratioLevel(2.5)).toBe(3);
    expect(ratioLevel(9)).toBe(5);
  });
});
