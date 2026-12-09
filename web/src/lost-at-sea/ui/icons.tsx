/** the small glyphs used by the phone menu's controls */
export function Glyph({ name, size = 16 }: { name: string; size?: number }) {
  const s = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (name) {
    case 'waves':
      return <svg {...s}><path d="M2 9c3-3 5-3 8 0s5 3 8 0 3-2 4-1M2 15c3-3 5-3 8 0s5 3 8 0 3-2 4-1" /></svg>;
    case 'drop':
      return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5s7 7.6 7 12.5a7 7 0 0 1-14 0C5 10.1 12 2.5 12 2.5z" /></svg>;
    case 'cube':
      return <svg {...s}><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" /><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" /></svg>;
    case 'shake':
      return <svg {...s}><rect x="7" y="5" width="10" height="14" rx="2" /><path d="M3 9v6M21 9v6" /></svg>;
    case 'reset':
      return <svg {...s}><path d="M4 11a8 8 0 1 1 2.3 5.7" /><path d="M4 4v7h7" /></svg>;
    case 'snow':
      return <svg {...s}><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9.9 3.3L12 5.4l2.1-2.1M3.5 9.5l2.8-.8-.8-2.8M5.5 18.1l.8-2.8-2.8-.8M14.1 20.7L12 18.6l-2.1 2.1M20.5 14.5l-2.8.8.8 2.8M18.5 5.9l-.8 2.8 2.8.8" /></svg>;
    case 'thaw':
      return <svg {...s}><path d="M12 3s5.5 6 5.5 10a5.5 5.5 0 0 1-11 0C6.5 9 12 3 12 3z" /><path d="M9.6 13.6a2.6 2.6 0 0 0 2.4 2.6" /><path d="M3 20.5h3M18 20.5h3" /></svg>;
    default:
      return null;
  }
}
