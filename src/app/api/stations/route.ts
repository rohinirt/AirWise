import { z } from 'zod';
import { fail, guard, ok } from '@/lib/api';
import { cpcbConfigured, getCpcbStations } from '@/lib/cpcb';

const Q = z.object({
  city: z.string().trim().min(2).max(60).regex(/^[\p{L}\s.'-]+$/u),
  alt: z.string().trim().min(2).max(60).optional(),
  lat: z.coerce.number().min(-90).max(90), lon: z.coerce.number().min(-180).max(180),
});
export async function GET(req: Request) {
  const g = guard(req, 40); if (g) return g;
  try {
    const u = new URL(req.url).searchParams;
    const q = Q.parse({ city: u.get('city'), alt: u.get('alt') ?? undefined, lat: u.get('lat'), lon: u.get('lon') });
    const configured = cpcbConfigured();
    const result = configured ? await getCpcbStations([q.city, ...(q.alt ? [q.alt] : [])], q.lat, q.lon) : { stations: [], city: null };
    return ok({ configured, city: result.city, stations: result.stations, source: 'CPCB via data.gov.in' }, 900);
  } catch (e) { return fail(e); }
}
