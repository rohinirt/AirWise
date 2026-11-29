import { z } from 'zod';
import { fetchJson } from './http';
import type { PlaceHit, Weather } from './types';

const wxSchema = z.object({ current: z.object({ temperature_2m: z.number().nullable(), relative_humidity_2m: z.number().nullable(), wind_speed_10m: z.number().nullable(), wind_direction_10m: z.number().nullable() }) });
const geoSchema = z.object({
  results: z.array(z.object({ name: z.string(), latitude: z.number(), longitude: z.number(), admin1: z.string().optional(), admin2: z.string().optional(), country_code: z.string().optional() })).optional(),
});

/** Weather only. All air-quality measurements and NAQI in AirWise come from CPCB/data.gov.in. */
export async function getWeather(lat: number, lon: number): Promise<Weather> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m&timezone=auto`;
  const data = wxSchema.parse(await fetchJson(url, { revalidate: 1800 }));
  return data.current;
}

/** City search for the location bar. Geocoding only; it is not an air-quality source. */
export async function searchCities(q: string): Promise<PlaceHit[]> {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json&countryCode=IN`;
  const data = geoSchema.parse(await fetchJson(url, { revalidate: 86400 }));
  return (data.results ?? []).map((r) => ({ name: r.name, region: [r.admin2 ?? r.admin1, 'India'].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude }));
}
