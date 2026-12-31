import { describe, expect, it } from 'vitest';
import { code128, SYMBOLS } from '../src/screens/onboarding/idcard/barcode.ts';
import { idNumber, isIdentity, makeIdentity } from '../src/screens/onboarding/idcard/identity.ts';

describe('identity', () => {
  it('makes a callsign and number that pass their own check, at both ends of the dice', () => {
    for (const random of [() => 0, () => 0.999999, Math.random]) expect(isIdentity(makeIdentity(random))).toBe(true);
    expect(idNumber({ sign: 'K-417', serial: '7QX2' })).toBe('BTI-K417-7QX2');
  });
  it('refuses anything else found in storage', () => {
    for (const x of [null, 7, {}, { sign: 'K-417' }, { sign: '<b>', serial: '7QX2' }]) expect(isIdentity(x)).toBe(false);
  });
});

describe('barcode', () => {
  it('has a sound symbol table', () => {
    expect(SYMBOLS).toHaveLength(107);
    expect(new Set(SYMBOLS).size).toBe(107);
    for (const s of SYMBOLS.slice(0, 106)) {
      expect([...s].reduce((a, w) => a + +w, 0)).toBe(11);
      expect((+s[0] + +s[2] + +s[4]) % 2).toBe(0);
    }
  });
  it('reads back as the text it was given', () => {
    const { d, width } = code128('BTI-K417-7QX2');
    const bars = [...d.matchAll(/M(\d+) 0h(\d)/g)].map((m) => [+m[1], +m[2]]);
    const widths = bars.map(([x, w], i) => `${w}${i + 1 < bars.length ? bars[i + 1][0] - x - w : ''}`).join('');
    const symbols = widths.slice(0, -7).match(/.{6}/g)!.map((s) => SYMBOLS.indexOf(s));
    expect(width).toBe(11 * 15 + 13);
    expect(symbols[0]).toBe(104);
    expect(symbols.slice(1, -1).map((v) => String.fromCharCode(v + 32)).join('')).toBe('BTI-K417-7QX2');
    expect(symbols.at(-1)).toBe(symbols.slice(1, -1).reduce((a, v, i) => a + v * (i + 1), 104) % 103);
  });
});
