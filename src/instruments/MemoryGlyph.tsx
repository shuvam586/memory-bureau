/** Memory glyph: circle real, diamond fiction, half-filled partial. Real <0.25, fiction >0.75. */
export function MemoryGlyph(p: { fictionScore: number; size?: number; className?: string }) {
  const s = p.size ?? 14;
  return (
    <svg aria-hidden className={p.className} width={s} height={s} viewBox="0 0 14 14">
      {p.fictionScore < 0.25 ? <circle cx="7" cy="7" r="5.6" fill="var(--mem-real)" />
        : p.fictionScore > 0.75 ? <path d="M7 .5 13.5 7 7 13.5 .5 7Z" fill="var(--mem-fiction)" />
        : <><circle cx="7" cy="7" r="5.3" fill="#F8F3E3" stroke="var(--mem-partial)" strokeWidth="1.5" /><path d="M7 1.700A5.3 5.3 0 0 0 7 12.3Z" fill="var(--mem-partial)" /></>}
    </svg>
  );
}
