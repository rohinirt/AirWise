import type { Priority } from './plan';
export interface HomeSettings {
  size: 'Small' | 'Medium' | 'Large'; people: '1–2' | '3–4' | '5+'; fuel: 'LPG' | 'Induction' | 'Wood';
  ventilation: 'Limited' | 'Good'; exhaust: boolean; purifier: boolean; road: boolean; incense: boolean; budget: keyof typeof BUDGET;
}
export const DEFAULT_HOME: HomeSettings = { size: 'Medium', people: '3–4', fuel: 'LPG', ventilation: 'Limited', exhaust: false, purifier: false, road: false, incense: false, budget: '₹1,000' };
export const BUDGET = {
  '₹0': 'Time ventilation when local conditions are better, damp-mop, use lids and an exhaust fan, and stop indoor burning.',
  '₹1,000': 'Add a damp mop and microfibre cloths, stove lids and door draught strips.',
  '₹3,000': 'Consider a correctly built fan-and-filter unit using suitable filters for one room.',
  '₹10,000+': 'Consider a HEPA purifier sized to your main room, including the ongoing cost of replacement filters.',
} as const;
export const ROOMS: Record<string, string[]> = {
  Bedroom: ['Keep road-facing windows closed when outdoor pollution is elevated', 'Damp-wipe surfaces and wash bedding weekly', 'Run a correctly sized purifier if available', 'Avoid incense, coils or sprays before sleep'],
  Kitchen: ['Use an exhaust fan vented outdoors while cooking', 'Use lids and a pressure cooker to reduce cooking time and smoke', 'Keep the kitchen door closed so smoke stays out of living areas', 'Clean the exhaust filter regularly'],
  'Living room': ['Damp-mop instead of dry sweeping', 'Vacuum with a HEPA filter if available, or wipe with a damp cloth', 'Keep road-side doors and windows closed during heavy traffic', 'Clean doormats and carpets regularly'],
  Workspace: ['Place the desk away from windows facing the road', 'Ventilate when outdoor air quality is better', 'Keep a purifier near the occupied area if available', 'Avoid candles and indoor burning'],
};
export interface Rec { id: string; title: string; why: string; impact: string; priority: Priority }
export function buildIndoor(h: HomeSettings, aqi: number | null): { recs: Rec[]; score: number } {
  const known = aqi != null, hi = known && aqi > 200, mid = known && aqi > 100;
  const pts = ({ Wood: 30, LPG: 10, Induction: 0 }[h.fuel]) + (!h.exhaust && h.fuel !== 'Induction' ? 15 : 0) + (!h.purifier && hi ? 10 : 0) + (h.road ? 10 : 0) + (h.ventilation === 'Limited' ? 10 : 0) + (h.incense ? 8 : 0) + (h.people === '5+' ? 5 : 0);
  const recs: Rec[] = [];
  const add = (id: string, priority: Priority, title: string, why: string, impact: string) => recs.push({ id, priority, title, why, impact });
  if (h.fuel === 'Wood') add('fuel', 'high', 'Avoid burning wood or other solid fuels indoors where a cleaner option is available', 'Solid-fuel combustion is a major source of indoor fine particles.', 'Reduces smoke at its source.');
  else if (h.fuel === 'LPG' && !h.exhaust) add('fuel', 'med', 'Use an exhaust fan vented outdoors while cooking', 'Gas cooking can release NO₂ and particles that build up without extraction.', 'Reduces kitchen pollutants.');
  else if (h.exhaust) add('fuel', 'low', 'Run and maintain the kitchen exhaust throughout cooking', 'Extraction works best when used for the whole cooking period.', 'Keeps cooking emissions out of living areas.');
  else add('fuel', 'low', 'Continue using induction cooking where practical', 'Induction avoids combustion emissions at the cooking point.', 'Avoids flame-related indoor emissions.');
  if (!known) add('data', 'high', 'Check the latest CPCB station reading; local NAQI is currently unavailable', 'The selected station does not have enough pollutant readings to calculate NAQI.', 'Avoids treating missing data as clean air.');
  else if (hi) add('vent', 'high', 'Keep external windows closed during elevated pollution; ventilate when readings improve', `Current CPCB NAQI is ${aqi}.`, 'Can reduce outdoor particle infiltration.');
  else if (mid) add('vent', 'med', 'Limit long periods with road-facing windows open', `Current CPCB NAQI is ${aqi}; station readings may differ from indoor conditions.`, 'Helps limit traffic-related infiltration.');
  else add('vent', 'low', 'Ventilate briefly to dilute cooking fumes and indoor pollutants', `Current CPCB NAQI is ${aqi}.`, 'Reduces indoor pollutant build-up.');
  if (h.road) add('road', 'med', 'Keep road-facing windows shut during heavy traffic', 'Pollution close to busy roads can be higher than at a monitoring station.', 'Reduces direct roadside infiltration.');
  if (!h.purifier) add('pur', hi ? 'med' : 'low', 'Consider a HEPA purifier sized to the room, or an appropriately built fan-and-filter unit', 'Particle filtration can reduce indoor PM when sized and maintained correctly.', 'Can lower indoor particle levels.');
  else add('pur', 'low', 'Run the purifier in the occupied room and replace filters as directed', 'A clogged or unsuitable filter will perform poorly.', 'Maintains filtration performance.');
  if (h.incense) add('inc', 'med', 'Reduce incense, mosquito coils and aerosol sprays indoors', 'Burning and spraying can release particles and chemicals.', 'Reduces indoor pollution sources.');
  add('dust', 'low', 'Damp-mop and wipe instead of dry sweeping', 'Dry sweeping lifts settled dust back into the air.', 'Reduces resuspended dust.');
  const rank = { high: 0, med: 1, low: 2 } as const;
  return { recs: recs.sort((a, b) => rank[a.priority] - rank[b.priority]), score: 100 - Math.min(pts, 90) };
}
