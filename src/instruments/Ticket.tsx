import type { CSSProperties, ReactNode } from 'react';
import { Stamp } from './Stamp.tsx';
import './Ticket.css';

/** Perforated ticket with push-pin. fade 0 (fresh) .. 1 (lost to violet blur). The footer never blurs, so controls stay usable. */
export function Ticket(p: { children: ReactNode; pinned?: boolean; fade?: number; stamp?: string; footer?: ReactNode; className?: string }) {
  const f = p.pinned ? 0 : Math.min(1, Math.max(0, p.fade ?? 0));
  const tone = p.stamp && /reconstruct/i.test(p.stamp) ? 'vermilion' : 'violet';
  return (
    <article className={`bt-ticket ${p.className ?? ''}`} data-pinned={p.pinned || undefined} data-lost={f > 0.5 || undefined} style={{ '--f': f } as CSSProperties}>
      <div className="bt-ticket-shade" aria-hidden><div className="bt-ticket-paper"><div className="bt-ticket-mist" /></div></div>
      <svg className="bt-ticket-pin" viewBox="0 0 40 40" aria-hidden>
        <path d="M17 25 27 37" stroke="#4A2C06" strokeWidth="5" opacity=".25" strokeLinecap="round" /><path d="M19 24 23 34" stroke="#8E8A80" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="18" cy="16" r="12" fill="#8E2415" /><circle cx="17" cy="14.5" r="10.5" fill="#C83E2C" /><circle cx="16.5" cy="13.5" r="6" fill="#E8644F" stroke="#8E2415" strokeWidth=".8" /><path d="M12.5 11.5Q15 8 19 9" stroke="#FFD9CF" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      </svg>
      <div className="bt-ticket-body">{p.stamp && <span className="bt-ticket-stamp"><Stamp tone={tone} rotate={3}>{p.stamp}</Stamp></span>}{p.children}</div>
      {p.footer && <div className="bt-ticket-foot">{p.footer}</div>}
    </article>
  );
}
