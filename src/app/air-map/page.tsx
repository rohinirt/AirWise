'use client';
import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { AirGate } from '@/components/AirGate';
import { useApp } from '@/components/AppProvider';
import type { MapPoint } from '@/components/MapView';
import { OutingPlanner } from '@/components/OutingPlanner';
import { bandFor, round1 } from '@/lib/aqi';
import type { AirPayload } from '@/lib/types';
import { ALTERNATIVES, savings, VEHICLES, type AltName, type VehicleName } from '@/lib/rules/impact';

const MapView = dynamic(() => import('@/components/MapView'), { ssr: false, loading: () => <div className="mapbox" style={{ display: 'grid', placeItems: 'center' }}>Loading map…</div> });
function Calculator({ naqi }: { naqi: number | null }) {
  const [veh, setVeh] = useState<VehicleName>('Petrol scooter'), [alt, setAlt] = useState<AltName>('Metro');
  const [km, setKm] = useState(8), [days, setDays] = useState(5), [price, setPrice] = useState(105);
  const s = savings(km * 2 * days, veh, alt, price), base = ((km * 2 * days) / VEHICLES[veh].kmpl) * VEHICLES[veh].ef, after = Math.max(0, base - s.co2Kg);
  const periods = [['Week', 1], ['Month', 4.33], ['Year', 52]] as const;
  return <div className="grid" style={{ marginTop: 16 }}>
    <section className="card c5" aria-labelledby="hs"><h2 id="hs">Your regular trip</h2>
      <div className="q"><label>Your vehicle</label><div className="prof">{(Object.keys(VEHICLES) as VehicleName[]).map((v) => <button key={v} className="pl" aria-pressed={veh === v} onClick={() => setVeh(v)}>{v}</button>)}</div></div>
      <div className="q"><label>Alternative to try</label><div className="prof">{(Object.keys(ALTERNATIVES) as AltName[]).map((v) => <button key={v} className="pl" aria-pressed={alt === v} onClick={() => setAlt(v)}>{v}</button>)}</div></div>
      <div className="q"><label htmlFor="km">One-way distance: <b>{km} km</b></label><input id="km" type="range" min={1} max={40} value={km} onChange={(e) => setKm(+e.target.value)} /></div>
      <div className="q"><label htmlFor="dy">Days per week: <b>{days}</b></label><input id="dy" type="range" min={1} max={7} value={days} onChange={(e) => setDays(+e.target.value)} /></div>
      <div className="q"><label htmlFor="pr">Fuel price (₹ per litre)</label><input id="pr" className="ctl" type="number" min={50} max={200} value={price} onChange={(e) => setPrice(Math.min(200, Math.max(50, +e.target.value || 105)))} /></div>
      <p className="note">{naqi == null ? 'Current CPCB NAQI is unavailable.' : `Current CPCB NAQI is ${naqi} (${bandFor(naqi).name}).`} This trip calculator estimates transport emissions; it does not measure local AQI changes.</p></section>
    <section className="card c7" aria-labelledby="hx"><h2 id="hx">What you could save with {alt.toLowerCase()}</h2>
      <div className="kpis"><div className="kpi"><b>{round1(s.fuelL)} L</b><span>Fuel saved per week</span></div><div className="kpi"><b>₹{Math.round(s.cost).toLocaleString('en-IN')}</b><span>Fuel cost saved per week</span></div><div className="kpi"><b>{round1(s.co2Kg)} kg</b><span>CO₂ avoided per week</span></div><div className="kpi"><b>{Math.round(s.km)} km</b><span>Own-vehicle km avoided per week</span></div></div>
      <p>CO₂ per week now: <b>{round1(base)} kg</b></p><div className="bar"><i style={{ width: '100%', background: '#ef4444' }} /></div><p>With {alt.toLowerCase()}: <b>{round1(after)} kg</b></p><div className="bar"><i style={{ width: `${base ? (after / base) * 100 : 0}%`, background: '#4ade80' }} /></div>
      <div className="scroll"><table className="tbl"><thead><tr><th>Period</th><th>Fuel</th><th>Fuel cost</th><th>CO₂</th><th>Km avoided</th></tr></thead><tbody>{periods.map(([n, m]) => <tr key={n}><td>{n}</td><td>{round1(s.fuelL * m)} L</td><td>₹{Math.round(s.cost * m).toLocaleString('en-IN')}</td><td>{round1(s.co2Kg * m)} kg</td><td>{Math.round(s.km * m).toLocaleString('en-IN')} km</td></tr>)}</tbody></table></div>
      <details className="as"><summary>How estimates are calculated</summary><p>Uses stated vehicle fuel-economy and emissions factors, round trips, and selected travel days. Estimates only, not measurements.</p></details>
    </section>
  </div>;
}
function AirMap({ air }: { air: AirPayload }) {
  const { loc } = useApp(), [dest, setDest] = useState<import('@/lib/places').PlaceResult | null>(null);
  const stations = air.stations;
  const points = useMemo<MapPoint[]>(() => {
    const pts: MapPoint[] = stations.filter((s) => s.aqi != null && s.lat != null && s.lon != null).map((s) => ({
      id: s.station, name: s.station, lat: s.lat as number, lon: s.lon as number, aqi: s.aqi as number,
      note: `CPCB station · ${s.stale ? 'older reading' : 'recent reading'} · ${s.updated ?? 'time unavailable'}`,
    }));
    if (dest) {
      const closest = [...stations].filter((s) => s.aqi != null && s.lat != null && s.lon != null).sort((a, b) => Math.hypot((a.lat as number) - dest.lat, (a.lon as number) - dest.lon) - Math.hypot((b.lat as number) - dest.lat, (b.lon as number) - dest.lon))[0];
      if (closest) pts.push({ id: 'dest', name: dest.name, lat: dest.lat, lon: dest.lon, aqi: closest.aqi as number, note: `Nearest CPCB station: ${closest.station}; ${closest.distKm ?? 'unknown'} km from your selected location`, dest: true });
    }
    return pts;
  }, [stations, dest]);
  return <>
    <div className="grid">
      <section className="card c8" aria-labelledby="hm"><h2 id="hm">CPCB neighbourhood air quality map</h2>
        {points.length ? <div className="mapbox"><MapView points={points} center={[loc.lat, loc.lon]} /></div> : <p className="note">CPCB returned no stations with coordinates and a calculable NAQI for this city.</p>}
        <p className="note">Markers show India CPCB NAQI. Each marker represents a monitoring station, not a street-level estimate. Source: data.gov.in.</p></section>
      <section className="card c4" aria-labelledby="hc"><h2 id="hc">CPCB monitoring stations</h2>
        {!stations.length && <p className="note">No CPCB stations were returned for {loc.name}.</p>}
        {stations.map((s) => <div key={s.station} className="logrow"><span><b>{s.station}</b><br /><small className="note">{s.distKm == null ? 'Distance unavailable' : `${s.distKm} km`} · {s.updated ? new Date(s.updated).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : 'time unknown'}{s.stale ? ' · older' : ''}</small></span>
          <span className="badge" style={{ background: s.aqi == null ? 'var(--sky)' : bandFor(s.aqi).color, color: (s.aqi ?? 0) > 300 ? '#fff' : '#10201a' }}>{s.aqi == null ? 'NA' : `NAQI ${s.aqi}`}</span></div>)}
      </section>
    </div>
    <OutingPlanner air={air} stations={stations} onPlace={setDest} />
    <h3 className="sec">Lower-emission ways to get around</h3><Calculator naqi={air.now.naqi} />
  </>;
}
export default function AirMapPage() { return <AirGate>{(air) => <AirMap air={air} />}</AirGate>; }
