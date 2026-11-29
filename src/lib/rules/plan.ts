import type { Profile } from '../profile';
export type Priority = 'high' | 'med' | 'low';
export interface PlanItem { id: string; hour: number; cat: string; title: string; why: string; impact: string; priority: Priority; who?: string }
export const PERIODS = [
  { name: 'Morning', range: '5 am – 11 am', icon: 'sunrise' },
  { name: 'Afternoon', range: '11 am – 4 pm', icon: 'sun' },
  { name: 'Evening', range: '4 pm – 8 pm', icon: 'sunset' },
  { name: 'Night', range: '8 pm – 5 am', icon: 'moon' },
] as const;
export const periodOf = (h: number) => (h >= 5 && h < 11 ? 0 : h >= 11 && h < 16 ? 1 : h >= 16 && h < 20 ? 2 : 3);

/** CPCB NAQI-based daily actions. CPCB's current feed has no hourly forecast, so no future hour is invented. */
export function buildPlan(aqi: number | null, profile: Profile | null): PlanItem[] {
  const known = aqi != null, hi = known && aqi > 200, mid = known && aqi > 100;
  const mode = profile?.mode ?? 'Two-wheeler';
  const P = (hour: number, cat: string, title: string, why: string, impact: string, priority: Priority, id = '', who?: string): PlanItem =>
    ({ id: `${cat}${hour}${id}`, hour, cat, title, why, impact, priority, who });
  const L: PlanItem[] = [];
  if (!known) L.push(P(7, 'Air data', 'Check the next CPCB station update before planning outdoor activity', 'The selected station does not currently have enough pollutant data to calculate NAQI.', 'Avoids treating missing data as clean air.', 'high'));
  else {
    L.push(P(7, 'Morning', hi ? 'Move strenuous outdoor exercise indoors' : mid ? 'Keep outdoor exercise light and away from busy roads' : 'Normal outdoor activity is generally fine', `Current CPCB NAQI is ${aqi} (${aqi <= 50 ? 'Good' : aqi <= 100 ? 'Satisfactory' : aqi <= 200 ? 'Moderate' : aqi <= 300 ? 'Poor' : aqi <= 400 ? 'Very Poor' : 'Severe'}).`, 'Reduces avoidable exposure during physical exertion.', hi ? 'high' : mid ? 'med' : 'low'));
    const commute = mode === 'Work from home'
      ? 'No commute today. Combine errands into one trip if you need to go out.'
      : mode === 'Metro / bus'
        ? 'Prefer metro or bus and minimise waiting beside busy roads.'
        : mode === 'Car'
          ? 'Keep windows closed in traffic, use recirculation where appropriate and consider carpooling.'
          : mode === 'Walk or cycle'
            ? 'Choose quieter streets away from heavy traffic; consider public transport if pollution is poor or severe.'
            : (hi ? 'Consider metro, bus or carpool instead of a two-wheeler in heavy traffic.' : 'Avoid unnecessary idling and combine errands into one trip.');
    L.push(P(profile?.leave ?? 8, 'Commute', commute, 'CPCB station readings indicate the current local pollution category; roadside exposure can differ from the station.', 'Can reduce time spent close to traffic emissions.', hi ? 'high' : mid ? 'med' : 'low'));
    L.push(P(11, 'Workday', hi ? 'Keep outdoor tasks short and take breaks indoors' : mid ? 'Avoid prolonged exertion near busy roads' : 'Continue normal routines and avoid unnecessary vehicle idling', 'The CPCB reading describes current station conditions, not every street or indoor space.', 'Helps limit avoidable exposure.', hi ? 'high' : mid ? 'med' : 'low'));
    L.push(P(13, 'Indoor protection', mid ? 'Keep external windows closed when outdoor pollution is elevated; ventilate when conditions improve' : 'Ventilate briefly to dilute indoor pollutants, especially after cooking', 'Indoor air is affected by both outdoor infiltration and indoor sources.', 'Supports cleaner indoor air.', mid ? 'med' : 'low'));
    L.push(P(19, 'Cooking', 'Use the kitchen exhaust while cooking and reduce indoor smoke sources', 'Cooking fumes, incense and mosquito coils can add particles indoors.', 'Reduces indoor pollution sources.', 'med'));
  }
  if (profile?.family?.length) profile.family.forEach((f, i) => {
    const nm = f.name || f.role;
    const high = mid || f.role !== 'Adult' || (f.conditions?.length ?? 0) > 0;
    L.push(P(16, 'Family', `${nm}: avoid strenuous outdoor activity if pollution is elevated`, 'Children, older adults and people with heart or lung conditions can be more sensitive to air pollution.', 'Adds a household-specific precaution.', high ? 'high' : 'low', `f${i}`, nm));
  });
  return L.sort((a, b) => a.hour - b.hour);
}
