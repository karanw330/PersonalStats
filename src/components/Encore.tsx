import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { DashboardData, ImportedProject } from '../types';
import { observe, type Win, type History } from '../lib/achievements';
import { sealObject, unsealObject } from '../lib/crypto';
import './encore.css';

const storageKey = 'devpulse-encore-v1';
async function read(password: string): Promise<History> {
  try {
    const value = localStorage.getItem(storageKey);
    if (value) return await unsealObject<History>(JSON.parse(value), password);
  } catch { /* Private browsing or a rotated key. */ }
  return { seen: [] };
}

type Props = { data: DashboardData; projects?: ImportedProject[]; password: string };

export function Encore({ data, projects, password }: Props) {
  const [queue, setQueue] = useState<Win[]>([]);
  const pending = useRef<Promise<History> | null>(null);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false };
  }, []);

  // Serialize observations so quick edits can't overtake a vault read or write.
  useEffect(() => {
    pending.current = (pending.current ?? read(password)).then(async previous => {
      if (!mounted.current) return previous;
      const { history, wins } = observe(data, projects ?? [], previous);
      if (wins.length) setQueue(items => [...items, ...wins]);
      if (JSON.stringify(previous) !== JSON.stringify(history)) {
        try {
          localStorage.setItem(storageKey, JSON.stringify(await sealObject(history, password)));
        } catch { /* Keep session-only history when storage is unavailable. */ }
      }
      return history;
    });
  }, [data, projects, password]);

  const win = queue[0];
  useEffect(() => {
    if (!win) return;
    const next = () => setQueue(items => items.slice(1));
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') next() };
    const timer = window.setTimeout(next, 5100);
    window.addEventListener('keydown', escape);
    return () => { clearTimeout(timer); window.removeEventListener('keydown', escape) };
  }, [win]);

  if (!win) return null;
  return createPortal(<div className="encore" key={win.key} role="status">
    <div className="encore-seal">
      <svg viewBox="-160 -160 320 320" aria-hidden="true">
        <circle className="encore-ring" r="143" pathLength="1"/>
        <circle r="135" strokeDasharray="1 6.069" strokeWidth="5"/>
        {Array.from({length: 48}, (_, i) =>
          <g key={i} transform={'rotate(' + i * 137.508 + ')'}>
            <path className="encore-ray" style={{animationDelay: (760 + i % 7 * 74) + 'ms'}}
              d={'M0 -146v-' + (32 + (i * 31) % 120)} pathLength="1"/>
          </g>)}
        <path className="encore-star" d="M0 -109 Q2 -89 18 -87 Q2 -85 0 -65 Q-2 -85 -18 -87 Q-2 -89 0 -109"/>
        <path className="encore-check" d="M-12 88l8 8 18-20" pathLength="1" strokeWidth="3"/>
      </svg>
      <div className="encore-type">
        <span>{win.label}</span>
        <strong style={{fontSize: win.number.length > 4 ? '16cqw' : '25cqw'}}>{win.number}</strong>
        <div>{win.title}</div>
      </div>
    </div>
    <p>{win.line}</p>
  </div>, document.body);
}
