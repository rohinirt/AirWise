'use client';
import type { AirPayload } from '@/lib/types';
import { bandFor, round1 } from '@/lib/aqi';

/** CPCB station comparison. The CPCB real-time feed is not a forecast/history API. */
export function TrendCard({ air }: { air: AirPayload }) {
  const rows = [...air.stations].filter((s) => s.aqi != null).sort((a, b) => (a.distKm ?? 1e9) - (b.distKm ?? 1e9)).slice(0, 6);
  const max = Math.max(100, ...rows.map((s) => s.aqi ?? 0));
  return (
    <section className="card c8" aria-labelledby="ht">
      <div className="trh"><h2 id="ht" style={{ margin: 0 }}>Nearby CPCB station readings</h2><span className="note" style={{ margin: 0 }}>NAQI · India</span></div>
      {rows.length ? <div style={{ display: 'grid', gap: 12, marginTop: 14 }}>
        {rows.map((s) => {
          const v = s.aqi as number, b = bandFor(v);
          return <div key={s.station}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
              <span><b>{s.station}</b><small className="note" style={{ display: 'block', margin: 0 }}>{s.distKm == null ? 'Distance unavailable' : `${s.distKm} km away`} · {s.stale ? 'Older reading' : 'Recent reading'}</small></span>
              <span className="badge" style={{ background: b.color, color: v > 300 ? '#fff' : '#10201a' }}>{v} · {b.short}</span>
            </div>
            <div className="bar" style={{ marginTop: 6 }}><i style={{ width: `${Math.max(2, (v / max) * 100)}%`, background: b.color }} /></div>
          </div>;
        })}
      </div> : <p className="note">No station currently has enough pollutant readings to calculate a CPCB NAQI.</p>}
      <p className="note">These are station-level readings from the CPCB feed, not an hourly forecast. Stations measure different locations and may not represent your exact surroundings.</p>
    </section>
  );
}
