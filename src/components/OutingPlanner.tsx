'use client';
import { useEffect, useRef, useState } from 'react';
import { bandFor } from '@/lib/aqi';
import { haversineKm } from '@/lib/geo';
import { PLACE_META, type PlaceResult } from '@/lib/places';
import type { AirPayload } from '@/lib/types';
import type { CpcbStation } from '@/lib/cpcb-core';
import { load, type Profile } from '@/lib/profile';
import { useApp } from './AppProvider';
import { Icon } from './Icon';

/** Destination checker uses the nearest available CPCB station; it does not invent time-specific forecasts. */
export function OutingPlanner({ air, stations, onPlace }: { air: AirPayload; stations: CpcbStation[]; onPlace: (p: PlaceResult | null) => void }) {
  const { loc } = useApp();
  const [go, setGo] = useState<'yes' | 'no' | null>(null), [q, setQ] = useState('');
  const [hits, setHits] = useState<PlaceResult[]>([]), [msg, setMsg] = useState('');
  const [place, setPlace] = useState<PlaceResult | null>(null);
  const seq = useRef(0);
  useEffect(() => { setPlace(null); setQ(''); setHits([]); onPlace(null); }, [loc.lat, loc.lon]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (q.trim().length < 3 || (place && q === place.name)) { setHits([]); setMsg(''); return; }
    const my = ++seq.current, t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/places?q=${encodeURIComponent(q.trim())}&lat=${loc.lat}&lon=${loc.lon}`);
        const j = await r.json(); if (my !== seq.current) return;
        const list = Array.isArray(j) ? j as PlaceResult[] : [];
        setHits(list); setMsg(list.length ? '' : `No match found in ${loc.name}. Try another name.`);
      } catch { if (my === seq.current) setMsg('Place search is unavailable right now.'); }
    }, 350);
    return () => clearTimeout(t);
  }, [q, loc.lat, loc.lon, loc.name, place]);
  const pick = (p: PlaceResult) => { setPlace(p); setQ(p.name); setHits([]); onPlace(p); };
  const near = place ? stations.filter((s) => s.aqi != null && s.lat != null && s.lon != null)
    .map((s) => ({ s, d: haversineKm(place.lat, place.lon, s.lat as number, s.lon as number) }))
    .sort((a, b) => a.d - b.d)[0] : null;
  const profile = load<Profile | null>('aw_profile', null);
  const sensitive = !!profile?.family.some((f) => f.role !== 'Adult' || f.conditions.length);
  const aqi = near && near.d <= 20 ? near.s.aqi : null;
  const kind = place ? PLACE_META[place.type].kind : 'outdoor';
  const limit = (kind === 'active' ? 100 : kind === 'mixed' ? 150 : 125) - (sensitive ? 25 : 0);
  const status = aqi == null ? 'unknown' : aqi <= limit ? 'ok' : aqi <= limit + 50 ? 'care' : 'avoid';
  const label = status === 'ok' ? 'Current station category is relatively lower' : status === 'care' ? 'Take extra care' : status === 'avoid' ? 'Consider changing the plan' : 'No nearby CPCB reading found';
  return <section className="card" style={{ marginTop: 16 }} aria-labelledby="hpl">
    <h2 id="hpl" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Icon name="compass" size={18} /> Checking a destination</h2>
    <p className="note" style={{ margin: '-6px 0 12px' }}>Choose a place to compare it with the nearest CPCB monitoring station. The reading is current station data, not a forecast or a street-level measurement.</p>
    <div className="prof"><button className="pl" aria-pressed={go === 'yes'} onClick={() => setGo('yes')}>I’m planning to go out</button><button className="pl" aria-pressed={go === 'no'} onClick={() => { setGo('no'); setPlace(null); onPlace(null); }}>Not today</button></div>
    {go === 'no' && <p className="note">No problem. Check again when your plans change.</p>}
    {go === 'yes' && <>
      <div className="fld" style={{ marginTop: 14 }}><label htmlFor="pq">Where are you going?</label><div className="psearch"><span className="si"><Icon name="search" size={18} /></span>
        <input id="pq" type="search" autoComplete="off" placeholder={`Search a place in ${loc.name}`} value={q} onChange={(e) => { setQ(e.target.value); if (place && e.target.value !== place.name) { setPlace(null); onPlace(null); } }} />
        {hits.length > 0 && <ul className="psug" role="listbox" aria-label="Place suggestions">{hits.map((h) => <li key={`${h.lat},${h.lon}`} role="option" aria-selected={false} onMouseDown={(e) => { e.preventDefault(); pick(h); }}><Icon name="pin" size={16} /><span><b>{h.name}</b><small>{h.region} · {PLACE_META[h.type].label}</small></span></li>)}</ul>}
      </div></div>
      {msg && <p className="note">{msg}</p>}
      {place && <div className="selp"><Icon name="pin" size={14} /><b>{place.name}</b> · {PLACE_META[place.type].label}</div>}
      {place && <div className="verdict" style={{ marginTop: 14 }} data-status={status === 'ok' ? 'ok' : status === 'unknown' ? 'care' : status}>
        <span className="vi"><Icon name={status === 'ok' ? 'shield' : 'info'} size={22} /></span>
        <div><b>{label}</b>
          {aqi != null && near ? <p>Nearest CPCB station: {near.s.station}, {near.d.toFixed(1)} km away. NAQI {aqi} ({bandFor(aqi).name}). Station updated {near.s.updated ? new Date(near.s.updated).toLocaleString('en-IN') : 'at an unknown time'}{near.s.stale ? ' and may be stale' : ''}.</p>
            : <p>No CPCB station with a calculable NAQI was found within 20 km of this destination. Do not assume the air is clean; use the nearest city reading as context only.</p>}
          {sensitive && <small>Recommendations are more cautious because your saved household profile includes sensitive members.</small>}
        </div>
      </div>}
      {place && <div className="tile wide" style={{ marginTop: 12 }}><span className="lb"><Icon name="spark" size={16} /> Practical tip</span><span>{PLACE_META[place.type].tip} Check the station timestamp again before leaving.</span></div>}
    </>}
  </section>;
}
