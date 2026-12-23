import type { ButtonHTMLAttributes } from 'react';
import './Button.css';

/** Primary = vermilion seal, secondary = brass outline, quiet = text. */
export function Button({ kind = 'secondary', className = '', children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'primary' | 'secondary' | 'quiet' }) {
  return <button type="button" data-kind={kind} className={`bt-btn ${className}`} {...p}><span className="bt-btn-in">{children}</span></button>;
}
