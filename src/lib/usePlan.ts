'use client';
import { useCallback, useEffect, useMemo } from 'react';
import { DEFAULT_PROFILE, load, save, today, type Profile } from './profile';
import { buildPlan, type PlanItem } from './rules/plan';
import type { AirPayload } from './types';
import { useLocalState } from './useLocalState';

export function usePlan(air: AirPayload) {
  const [profile, setProfile] = useLocalState<Profile | null>('aw_profile', null);
  const [done, setDone] = useLocalState<Record<string, boolean>>(`aw_done_${today()}`, {});
  const plan = useMemo<PlanItem[]>(() => buildPlan(air.now.naqi, profile), [air.now.naqi, profile]);
  const needed = useMemo(() => plan.filter((x) => x.priority !== 'low'), [plan]);
  useEffect(() => {
    const h = load<Record<string, { need: number; done: number }>>('aw_hist', {});
    h[today()] = { need: needed.length, done: needed.filter((x) => done[x.id]).length };
    save('aw_hist', h);
  }, [needed, done]);
  const toggle = useCallback((id: string) => setDone((d) => ({ ...d, [id]: !d[id] })), [setDone]);
  const setMany = useCallback((ids: string[], val: boolean) => setDone((d) => ({ ...d, ...Object.fromEntries(ids.map((i) => [i, val])) })), [setDone]);
  return { profile, setProfile, plan, needed, done, toggle, setMany, defaults: DEFAULT_PROFILE };
}
