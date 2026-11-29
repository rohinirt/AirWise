'use client';
import { useEffect, useRef, useState } from 'react';
import { AirGate } from '@/components/AirGate';
import { useApp } from '@/components/AppProvider';
import { bandFor } from '@/lib/aqi';
import { load, type Profile } from '@/lib/profile';
import { SUGGESTIONS } from '@/lib/rules/assistant';

interface Msg { role: 'user' | 'ai'; text: string; why?: string; basis?: string[]; mode?: 'gemini' | 'rules' }
function Chat({ naqi }: { naqi: number | null }) {
  const { loc } = useApp();
  const [msgs, setMsgs] = useState<Msg[]>([{ role: 'ai', text: `Hi! I answer using the latest CPCB station data for ${loc.name}. Ask about walks, commutes, children, your home, or what the NAQI category means.` }]);
  const [input, setInput] = useState(''), [busy, setBusy] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [msgs]);
  const send = async (text: string) => {
    const question = text.trim().slice(0, 300); if (!question || busy) return;
    setInput(''); setBusy(true); setMsgs((m) => [...m, { role: 'user', text: question }]);
    const profile = load<Profile | null>('aw_profile', null);
    try {
      const r = await fetch('/api/assistant', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question, lat: loc.lat, lon: loc.lon, city: loc.name, alt: loc.region.split(',')[0], place: loc.name, household: profile?.family.map((f) => ({ role: f.role, conditions: f.conditions })) }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error ?? 'Request failed');
      setMsgs((m) => [...m, { role: 'ai', text: j.answer, why: j.why, basis: j.basis, mode: j.mode }]);
    } catch (e) { setMsgs((m) => [...m, { role: 'ai', text: `Sorry, I couldn’t answer that right now (${(e as Error).message}). Please try again.` }]); }
    finally { setBusy(false); }
  };
  const b = naqi == null ? null : bandFor(naqi);
  return <div className="grid">
    <section className="card c8 chat" aria-labelledby="ha"><h2 id="ha">Ask AirWise</h2>
      <div id="chatlog" ref={log} role="log" aria-live="polite">{msgs.map((m, i) => <div key={i} className={`msg ${m.role === 'user' ? 'u' : 'a'}`}><div>{m.text}</div>{m.why && <div style={{ marginTop: 8 }}><b>Why:</b> {m.why}</div>}{m.basis?.length ? <small className="note">Basis: {m.basis.join(' · ')}</small> : null}</div>)}{busy && <div className="msg a" role="status">Thinking…</div>}</div>
      <div className="sugs">{SUGGESTIONS.map((s) => <button key={s} className="sug" onClick={() => void send(s)} disabled={busy}>{s}</button>)}</div>
      <div className="composer"><label htmlFor="ai-in" className="sr-only">Your question</label><input id="ai-in" className="ctl" maxLength={300} placeholder="Ask about CPCB air quality…" autoComplete="off" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void send(input); }} /><button className="ctl go" onClick={() => void send(input)} disabled={busy}>Send</button></div>
    </section>
    <section className="card c4"><h2>Right now</h2><div className="myth"><b>{loc.name}:</b> {naqi == null ? 'CPCB NAQI unavailable (insufficient pollutant readings).' : `India CPCB NAQI ${naqi}, ${b?.name}.`}</div></section>
  </div>;
}
export default function AskPage() { return <AirGate>{(air) => <Chat naqi={air.now.naqi} />}</AirGate>; }
