import type { PollutantKey } from './types';
export interface Band { max: number; name: string; short: string; range: string; color: string; advice: string }

/** India's CPCB National Air Quality Index categories and colour convention. */
export const BANDS: Band[] = [
  { max: 50, name: 'Good', short: 'Good', range: '0–50', color: '#22c55e', advice: 'Air quality is good; normal outdoor activities are generally fine.' },
  { max: 100, name: 'Satisfactory', short: 'Satisfactory', range: '51–100', color: '#84cc16', advice: 'Air quality is satisfactory; unusually sensitive people may experience minor discomfort.' },
  { max: 200, name: 'Moderate', short: 'Moderate', range: '101–200', color: '#eab308', advice: 'People with asthma, lung or heart conditions may experience discomfort. Sensitive people should limit prolonged outdoor exertion.' },
  { max: 300, name: 'Poor', short: 'Poor', range: '201–300', color: '#f97316', advice: 'Prolonged exposure may cause breathing discomfort, including in people with no known respiratory conditions.' },
  { max: 400, name: 'Very Poor', short: 'Very poor', range: '301–400', color: '#ef4444', advice: 'Prolonged exposure may cause respiratory illness. Reduce outdoor exertion and follow local health advisories.' },
  { max: 500, name: 'Severe', short: 'Severe', range: '401–500', color: '#9f1239', advice: 'Even healthy people may experience respiratory effects. Avoid strenuous outdoor activity and follow official advisories.' },
];
export const bandFor = (v: number): Band => BANDS.find((b) => v <= b.max) ?? BANDS[BANDS.length - 1];
/** Place NAQI 0–500 on six CPCB category segments. */
export function gaugeFraction(v: number): number {
  const x = Math.max(0, Math.min(500, v));
  const edges = [0, 50, 100, 200, 300, 400, 500];
  let i = 0;
  while (i < 5 && x > edges[i + 1]) i++;
  return (i + (x - edges[i]) / (edges[i + 1] - edges[i])) / 6;
}
export const NAQI_BANDS = ['Good', 'Satisfactory', 'Moderate', 'Poor', 'Very Poor', 'Severe'];
export const naqiCategory = (v: number) => bandFor(v).name;
export const dirName = (deg: number | null) => (deg == null ? '–' : ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(deg / 45) % 8]);
export const fmtHour = (h: number) => `${h % 12 || 12}:00 ${h < 12 ? 'am' : 'pm'}`;
export const round1 = (x: number | null | undefined) => (x == null || !Number.isFinite(x) ? '–' : String(Math.round(x * 10) / 10));
export const WHO_24H: Record<PollutantKey, { label: string; limit: number }> = {
  pm2_5: { label: 'PM2.5', limit: 15 }, pm10: { label: 'PM10', limit: 45 },
  nitrogen_dioxide: { label: 'NO₂', limit: 25 }, ozone: { label: 'O₃', limit: 100 },
  sulphur_dioxide: { label: 'SO₂', limit: 40 }, carbon_monoxide: { label: 'CO', limit: 4 },
  ammonia: { label: 'NH₃', limit: 200 },
};
export function ratioLevel(r: number): 1 | 2 | 3 | 4 | 5 { return r <= 1 ? 1 : r <= 2 ? 2 : r <= 3 ? 3 : r <= 5 ? 4 : 5; }
export const ratioColor = (r: number) => (r <= 1 ? '#4ade80' : r <= 2 ? '#facc15' : r <= 3 ? '#fb923c' : r <= 5 ? '#f87171' : '#c084fc');
