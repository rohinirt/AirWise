import { BANDS, bandFor, gaugeFraction } from '@/lib/aqi';

/** Semicircle gauge using India's CPCB National AQI categories. */
export function Gauge({ value }: { value: number }) {
  const cx = 150, cy = 150, r = 116, bd = bandFor(value), bad = value > 100;
  const pt = (q: number, rad: number): [number, number] => { const a = Math.PI * (1 - q); return [cx + rad * Math.cos(a), cy - rad * Math.sin(a)]; };
  const arc = (q1: number, q2: number) => { const [a, b] = pt(q1, r), [c, d] = pt(q2, r); return `M${a.toFixed(1)} ${b.toFixed(1)}A${r} ${r} 0 0 1 ${c.toFixed(1)} ${d.toFixed(1)}`; };
  const [nx, ny] = pt(gaugeFraction(value), r - 34);
  const stroke = { stroke: 'rgba(0,0,0,.4)', strokeWidth: 0.7, paintOrder: 'stroke' } as const;
  return (
    <svg viewBox="0 0 300 290" className="gauge2" role="group" aria-label={`India CPCB NAQI ${value} out of 500, ${bd.name}`}>
      {BANDS.map((b, i) => <path key={b.name} className="gseg" tabIndex={0} data-tip={`${b.range} · ${b.short}|${b.advice}`} aria-label={`${b.range} ${b.short}`} d={arc(i / 6 + 0.006, (i + 1) / 6 - 0.006)} stroke={b.color} strokeWidth={24} fill="none" />)}
      <line x1={150} y1={150} x2={nx} y2={ny} stroke="#fff" strokeWidth={6} strokeLinecap="round" />
      {bad && <circle className="hpulse" cx={150} cy={150} r={16} fill={bd.color} />}
      <circle cx={150} cy={150} r={16} fill="#fff" />
      <circle className={bad ? 'hblink' : undefined} cx={150} cy={150} r={9} fill={bd.color} />
      <text x={150} y={185} textAnchor="middle" fontSize={10.5} fontWeight={600} fill="#cfe6dc" letterSpacing={0.8}>INDIA NATIONAL AQI</text>
      <text x={150} y={231} textAnchor="middle" fontSize={46} fontWeight={700} fill="#fff" letterSpacing={-1}>{value}</text>
      <text x={150} y={262} textAnchor="middle" fontSize={24} fontWeight={700} fill={bd.color} {...stroke}>{bd.name}</text>
    </svg>
  );
}
