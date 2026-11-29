import { z } from 'zod';
import { fail, guard, ok } from '@/lib/api';
import { getCpcbStations, cpcbConfigured } from '@/lib/cpcb';
import { getWeather } from '@/lib/openmeteo';
import { UpstreamError } from '@/lib/http';
import type { AirPayload } from '@/lib/types';

const name = z.string().trim().min(2).max(60).regex(/^[\p{L}\s.'-]+$/u);
const Q = z.object({
  lat: z.coerce.number().min(-90).max(90), lon: z.coerce.number().min(-180).max(180),
  city: name, alt: name.optional(),
});

/** Current station-based CPCB NAQI. CPCB feed does not provide hourly forecasts/history. */
export async function GET(req: Request) {
  const g = guard(req);
  if (g) return g;
  try {
    const u = new URL(req.url).searchParams;
    const q = Q.parse({ lat: u.get('lat'), lon: u.get('lon'), city: u.get('city'), alt: u.get('alt') ?? undefined });
    if (!cpcbConfigured()) throw new UpstreamError('CPCB API key is not configured. Add DATAGOV_API_KEY on the server.', 503);
    const result = await getCpcbStations([q.city, ...(q.alt ? [q.alt] : [])], q.lat, q.lon);
    if (!result.stations.length) throw new UpstreamError(`No CPCB monitoring-station records were returned for ${q.city}. Try a nearby larger city.`, 404);
    const ordered = [...result.stations].sort((a, b) => {
      const av = a.aqi != null ? 0 : 1, bv = b.aqi != null ? 0 : 1;
      return av - bv || Number(a.stale) - Number(b.stale) || (a.distKm ?? 1e9) - (b.distKm ?? 1e9);
    });
    const station = ordered[0];
    const [weatherResult] = await Promise.allSettled([getWeather(q.lat, q.lon)]);
    const weather = weatherResult.status === 'fulfilled' ? weatherResult.value : {
      temperature_2m: null, relative_humidity_2m: null, wind_speed_10m: null, wind_direction_10m: null,
    };
    const v = station.values;
    const payload: AirPayload = {
      lat: q.lat, lon: q.lon, city: q.city, station, stations: result.stations,
      now: {
        time: station.updated, naqi: station.aqi,
        pm2_5: v.pm25 ?? null, pm10: v.pm10 ?? null, nitrogen_dioxide: v.no2 ?? null,
        ozone: v.o3 ?? null, sulphur_dioxide: v.so2 ?? null, carbon_monoxide: v.co ?? null,
        ammonia: v.nh3 ?? null, primary: station.primary,
      },
      weather, source: 'Central Pollution Control Board (CPCB), via data.gov.in',
      kind: 'cpcb-station', fetchedAt: new Date().toISOString(),
    };
    return ok(payload, 900);
  } catch (e) { return fail(e); }
}
