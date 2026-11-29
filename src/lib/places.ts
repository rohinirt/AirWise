import { z } from 'zod';
import { haversineKm } from './geo';
import { fetchJson } from './http';
import type { PlaceHit } from './types';

export type PlaceType = 'mall' | 'park' | 'exercise' | 'school' | 'hospital' | 'restaurant' | 'market' | 'temple' | 'transit' | 'office' | 'sight' | 'area' | 'other';
export interface PlaceResult extends PlaceHit { type: PlaceType }
export interface PlaceMeta { label: string; kind: 'active' | 'outdoor' | 'mixed'; tip: string }
export const PLACE_META: Record<PlaceType, PlaceMeta> = {
  mall: { label: 'Mall', kind: 'mixed', tip: 'Use public transport if practical and avoid waiting beside idling vehicles.' },
  sight: { label: 'Sightseeing', kind: 'outdoor', tip: 'Take breaks indoors where possible and keep outdoor exertion moderate.' },
  park: { label: 'Park or promenade', kind: 'active', tip: 'Keep the pace gentle and stay away from busy roads.' },
  exercise: { label: 'Sports or exercise', kind: 'active', tip: 'Avoid strenuous outdoor effort when the CPCB NAQI is elevated.' },
  office: { label: 'Office or work', kind: 'mixed', tip: 'Reduce time spent beside heavy traffic and consider shared transport.' },
  transit: { label: 'Travel hub', kind: 'mixed', tip: 'Wait in indoor areas where possible and minimise roadside waiting.' },
  restaurant: { label: 'Restaurant', kind: 'mixed', tip: 'Choose indoor seating when outdoor pollution is elevated.' },
  market: { label: 'Market', kind: 'outdoor', tip: 'Keep the visit efficient and avoid busy traffic corridors.' },
  school: { label: 'School or college', kind: 'outdoor', tip: 'Keep waiting time outdoors short and avoid idling vehicles.' },
  hospital: { label: 'Hospital or clinic', kind: 'mixed', tip: 'Do not delay necessary medical visits; minimise avoidable roadside waiting.' },
  temple: { label: 'Place of worship', kind: 'outdoor', tip: 'Keep outdoor queues short and take breaks indoors.' },
  area: { label: 'Area', kind: 'outdoor', tip: 'Check the nearest CPCB station reading and keep away from traffic hotspots.' },
  other: { label: 'Outing', kind: 'outdoor', tip: 'Take breaks indoors where possible and check local conditions.' },
};

/** Decide what kind of place something is from its OpenStreetMap tags and name. */
export function classifyPlace(name: string, key = '', value = ''): PlaceType {
  const s = `${name} ${key} ${value}`.toLowerCase();
  if (/mall|plaza|shopping|supermarket|department_store/.test(s)) return 'mall';
  if (/office|tech park|it park|software|business/.test(s)) return 'office';
  if (/stadium|sports|gym|fitness|pitch|swimming|academy/.test(s)) return 'exercise';
  if (/park|garden|lake|promenade|nature|playground|trail/.test(s)) return 'park';
  if (/school|college|university|kindergarten|campus/.test(s)) return 'school';
  if (/hospital|clinic|medical|pharmacy|doctors/.test(s)) return 'hospital';
  if (/restaurant|cafe|biryani|food|bakery|fast_food|dhaba/.test(s)) return 'restaurant';
  if (/market|bazaar|bazar|mandi|marketplace/.test(s)) return 'market';
  if (/temple|mosque|church|masjid|gurudwara|worship|dargah/.test(s)) return 'temple';
  if (/airport|railway|station|bus_station|terminal|metro/.test(s)) return 'transit';
  if (/fort|monument|museum|tourism|historic|palace|zoo|attraction|minar/.test(s)) return 'sight';
  return 'other';
}

const photon = z.object({
  features: z.array(z.object({
    geometry: z.object({ coordinates: z.tuple([z.number(), z.number()]) }),
    properties: z.object({ name: z.string().optional(), city: z.string().optional(), district: z.string().optional(), state: z.string().optional(), osm_key: z.string().optional(), osm_value: z.string().optional() }),
  })),
});

/** Place search biased to the selected city (Photon, built on OpenStreetMap data). https://photon.komoot.io */
export async function searchPlaces(q: string, lat: number, lon: number): Promise<PlaceResult[]> {
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=${lat}&lon=${lon}&limit=10&lang=en`;
  const data = photon.parse(await fetchJson(url, { revalidate: 3600 }));
  const out: PlaceResult[] = [];
  for (const f of data.features) {
    const p = f.properties;
    const [plon, plat] = f.geometry.coordinates;
    if (!p.name || haversineKm(lat, lon, plat, plon) > 40) continue;
    out.push({ name: p.name, region: [p.district ?? p.city, p.state].filter(Boolean).join(', ') || 'India', lat: plat, lon: plon, type: classifyPlace(p.name, p.osm_key, p.osm_value) });
    if (out.length === 6) break;
  }
  return out;
}

const nominatim = z.object({ name: z.string().optional(), address: z.record(z.string()).optional() });

/** Name a GPS position. Nominatim asks for an identifying User-Agent and max 1 request/second. */
export async function reverseGeocode(lat: number, lon: number): Promise<{ name: string; region: string }> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=14&lat=${lat}&lon=${lon}`;
  const data = nominatim.parse(await fetchJson(url, { headers: { 'User-Agent': `AirWise/1.0 (${process.env.CONTACT_EMAIL ?? 'contact-not-set'})` }, revalidate: 86400 }));
  const a = data.address ?? {};
  return {
    name: a.suburb ?? a.neighbourhood ?? a.city_district ?? a.city ?? a.town ?? a.village ?? a.county ?? 'Your location',
    region: [a.city ?? a.state_district, a.state].filter(Boolean).join(', ') || 'India',
  };
}
