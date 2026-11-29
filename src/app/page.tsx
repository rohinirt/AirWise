'use client';
import { useState } from 'react';
import { AirGate } from '@/components/AirGate';
import { useApp } from '@/components/AppProvider';
import { Gauge } from '@/components/Gauge';
import { Icon } from '@/components/Icon';
import { TrendCard } from '@/components/TrendCard';
import { BANDS, bandFor, dirName, round1 } from '@/lib/aqi';
import type { AirPayload } from '@/lib/types';

const POLLUTANTS = [
  ['PM2.5', 'pm2_5', 'µg/m³'], ['PM10', 'pm10', 'µg/m³'], ['NO₂', 'nitrogen_dioxide', 'µg/m³'],
  ['O₃', 'ozone', 'µg/m³'], ['SO₂', 'sulphur_dioxide', 'µg/m³'], ['CO', 'carbon_monoxide', 'mg/m³'], ['NH₃', 'ammonia', 'µg/m³'],
] as const;
const INFO = 'India’s National Air Quality Index (NAQI) is a 0–500 index published by CPCB. It is calculated from pollutant sub-indices; the highest eligible sub-index determines the station NAQI. A valid calculation needs at least three pollutants, including PM2.5 or PM10.';

function actions(v: number | null) {
  const unknown = v == null, hi = !unknown && v > 200, mid = !unknown && v > 100;
  return [
    { icon: 'walk', tag: 'Outdoor activity', title: unknown ? 'Check the next station update' : hi ? 'Move strenuous exercise indoors' : mid ? 'Keep outdoor effort light' : 'Normal outdoor activity is generally fine', why: 'Avoid prolonged exertion when local pollution is elevated.', pri: unknown || hi ? 'high' : mid ? 'med' : 'low' },
    { icon: 'train', tag: 'Commute', title: hi ? 'Consider metro, bus or carpool' : 'Avoid unnecessary idling and combine errands', why: 'Reduce time spent close to traffic emissions.', pri: hi ? 'high' : 'low' },
    { icon: 'door', tag: 'Indoor protection', title: mid ? 'Limit road-facing ventilation during elevated pollution' : 'Ventilate to dilute indoor pollutants', why: 'Balance outdoor infiltration with indoor cooking and other sources.', pri: mid ? 'med' : 'low' },
    { icon: 'users', tag: 'Family', title: mid ? 'Limit strenuous outdoor play for sensitive family members' : 'Follow normal routines and monitor symptoms', why: 'Children, older adults and people with heart or lung conditions can be more sensitive.', pri: mid ? 'high' : 'low' },
  ] as const;
}
const PRI = { high: 'High priority', med: 'Medium priority', low: 'Routine' } as const;

function Hero({ air }: { air: AirPayload }) {
  const { loc } = useApp();
  const [info, setInfo] = useState(false);
  const v = air.now.naqi, b = v == null ? null : bandFor(v);
  const rows = POLLUTANTS.map(([label, key, unit]) => ({ label, val: air.now[key], unit })).filter((x) => x.val != null);
  return (
    <section className="card hero" aria-labelledby="hh">
      <button className="infob" onClick={() => setInfo(true)} aria-label="What is CPCB NAQI?" title="What is CPCB NAQI?"><Icon name="info" /></button>
      <div className="hg2">
        <div className="gw">{v == null ? <div className="gauge2" style={{ display: 'grid', placeItems: 'center', color: '#fff' }}><b>NAQI unavailable</b></div> : <Gauge value={v} />}</div>
        <div className="hd">
          <div className="loc" id="hh"><Icon name="pin" size={20} /><span>{loc.name}</span>{loc.gps && <span className="gpsb2"><Icon name="locate" size={12} /> GPS</span>}</div>
          <div className="reg">{loc.region} · <span className="livetag">CPCB station data</span></div>
          <div className="upd">Station: {air.station.station}</div>
          <div className="upd">Updated {air.now.time ? new Date(air.now.time).toLocaleString('en-IN') : 'time unavailable'}{air.station.stale ? ' · reading may be stale' : ''}</div>
          <p className="adv">{b?.advice ?? 'CPCB has not reported enough pollutants at this station to calculate NAQI. Check another nearby station.'}</p>
          <div className="chips">
            <div className="chip"><b>{v ?? '—'} · {b?.name ?? 'Unavailable'}</b>India CPCB NAQI</div>
            {air.now.primary && <div className="chip"><b>{air.now.primary}</b>Highest pollutant sub-index</div>}
            <div className="chip"><b>{air.station.distKm == null ? '—' : `${air.station.distKm} km`}</b>From selected location</div>
          </div>
        </div>
      </div>
      <div className="pbs">
        {rows.map((x) => <div className="pb" key={x.label}>
          <div className="ph2"><span>{x.label}</span><b>{round1(x.val)} <small>{x.unit}</small></b></div>
          <div className="cap"><span>CPCB station concentration</span><span>Latest available average</span></div>
        </div>)}
      </div>
      <div style={{ marginTop: 16 }}>
        <h3 className="sec" style={{ marginTop: 0 }}>CPCB National AQI spectrum</h3>
        <div className="lg">{BANDS.map((x) => <span key={x.name}><i style={{ background: x.color }} />{x.name} <small>{x.range}</small></span>)}</div>
      </div>
      {info && <div className="ov" onClick={() => setInfo(false)}><div className="dlg" role="dialog" aria-modal="true" aria-labelledby="it" onClick={(e) => e.stopPropagation()}>
        <button className="xb" style={{ float: 'right' }} onClick={() => setInfo(false)} aria-label="Close"><Icon name="x" /></button>
        <h2 id="it">About CPCB National AQI</h2><p className="sub2">{INFO}</p>
        <p className="note">AirWise calculates an indicative station-level NAQI from the latest pollutant averages returned by the data.gov.in CPCB feed. This is not represented as CPCB’s official 24-hour city bulletin. Individual pollutant values retain their CPCB units; CO is shown in mg/m³ and other listed pollutants in µg/m³.</p>
      </div></div>}
    </section>
  );
}

export default function AirTodayPage() {
  return <AirGate>{(air) => <>
    <Hero air={air} />
    <div className="grid" style={{ marginTop: 16, alignItems: 'stretch' }}>
      <section className="card c4 wcard" aria-labelledby="hw"><h2 id="hw">Weather</h2><div className="wg">
        {([['temp', `${round1(air.weather.temperature_2m)}°C`, 'Temperature'], ['drop', `${round1(air.weather.relative_humidity_2m)}%`, 'Humidity'], ['wind', `${round1(air.weather.wind_speed_10m)} km/h`, 'Wind speed'], ['compass', dirName(air.weather.wind_direction_10m), 'Wind from']] as const).map(([i, val, l]) => <div className="wt" key={l}><span className="wi"><Icon name={i} /></span><div><b>{val}</b><span className="l">{l}</span></div></div>)}
      </div><p className="note">Weather only · Open-Meteo. Air-quality readings below are from CPCB.</p></section>
      <TrendCard air={air} />
    </div>
    <h3 className="sec">Today’s priority actions</h3>
    <div className="grid">{actions(air.now.naqi).map((a) => <article className="card c3 act" key={a.tag}>
      <span className="tag"><Icon name={a.icon} /></span><span className="note" style={{ margin: 0 }}>{a.tag}</span><h4>{a.title}</h4><p>{a.why}</p><span className={`pri ${a.pri}`}>{PRI[a.pri]}</span>
    </article>)}</div>
    <p className="note" style={{ marginTop: 16, color: '#fff', textShadow: '0 1px 6px rgba(0,0,0,.4)' }}>{air.source}. NAQI is calculated from the latest available station pollutant averages; timestamps and station coverage vary.</p>
  </>}</AirGate>;
}
