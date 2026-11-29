import type { CpcbStation } from './cpcb-core';

export interface AirNow {
  time: string | null;
  naqi: number | null;
  pm2_5: number | null;
  pm10: number | null;
  nitrogen_dioxide: number | null;
  ozone: number | null;
  sulphur_dioxide: number | null;
  carbon_monoxide: number | null;
  ammonia: number | null;
  primary: string | null;
}
export interface Weather {
  temperature_2m: number | null;
  relative_humidity_2m: number | null;
  wind_speed_10m: number | null;
  wind_direction_10m: number | null;
}
export interface AirPayload {
  lat: number;
  lon: number;
  city: string;
  now: AirNow;
  station: CpcbStation;
  stations: CpcbStation[];
  weather: Weather;
  source: string;
  kind: 'cpcb-station';
  fetchedAt: string;
}
export interface PlaceHit { name: string; region: string; lat: number; lon: number }
export type PollutantKey = 'pm2_5' | 'pm10' | 'nitrogen_dioxide' | 'ozone' | 'sulphur_dioxide' | 'carbon_monoxide' | 'ammonia';
