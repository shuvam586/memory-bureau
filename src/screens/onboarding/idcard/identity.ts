// A callsign for whoever is using this browser. Not an account: made up once, kept here, sent nowhere.
export interface Identity { sign: string; serial: string }
const KEY = 'bti.identity.v1';
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ', CODE = LETTERS + '23456789'; // no I, O, 0 or 1 to misread

export function makeIdentity(random: () => number = Math.random): Identity {
  const pick = (from: string) => from[Math.floor(random() * from.length)];
  return { sign: `${pick(LETTERS)}-${100 + Math.floor(random() * 900)}`, serial: Array.from({ length: 4 }, () => pick(CODE)).join('') };
}
export const isIdentity = (x: unknown): x is Identity => {
  const i = x as Identity | null;
  return /^[A-HJ-NP-Z]-[1-9]\d\d$/.test(i?.sign ?? '') && /^[A-HJ-NP-Z2-9]{4}$/.test(i?.serial ?? '');
};
export const idNumber = (i: Identity) => `BTI-${i.sign.replace('-', '')}-${i.serial}`;

let mine: Identity | null = null;
export function readIdentity(): Identity {
  if (mine) return mine;
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? '');
    if (isIdentity(kept)) return (mine = kept);
  } catch { /* first visit, or storage is blocked */ }
  mine = makeIdentity();
  try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch { /* private mode: lasts for this visit */ }
  return mine;
}
