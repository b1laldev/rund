/**
 * Fonts for the 404 experience. Declared from JS (not next/font) so the same
 * files can be parsed with opentype.js and extruded into real 3D glyphs with
 * exactly the outlines the page shows. Served as static files from
 * /public/fonts (copied from @fontsource/inter and @fontsource/instrument-serif).
 */
export interface Face {
  family: string;
  weight: number;
  style: 'normal' | 'italic';
  url: string;
  /** WOFF (zlib) copy for opentype.js, which cannot read WOFF2 */
  woff: string;
}

export const FACES: Face[] = [
  { family: 'Inter', weight: 400, style: 'normal', url: '/fonts/inter-latin-400-normal.woff2', woff: '/fonts/inter-latin-400-normal.woff' },
  { family: 'Inter', weight: 500, style: 'normal', url: '/fonts/inter-latin-500-normal.woff2', woff: '/fonts/inter-latin-500-normal.woff' },
  { family: 'Inter', weight: 600, style: 'normal', url: '/fonts/inter-latin-600-normal.woff2', woff: '/fonts/inter-latin-600-normal.woff' },
  { family: 'Inter', weight: 700, style: 'normal', url: '/fonts/inter-latin-700-normal.woff2', woff: '/fonts/inter-latin-700-normal.woff' },
  { family: 'Instrument Serif', weight: 400, style: 'normal', url: '/fonts/instrument-serif-latin-400-normal.woff2', woff: '/fonts/instrument-serif-latin-400-normal.woff' },
  { family: 'Instrument Serif', weight: 400, style: 'italic', url: '/fonts/instrument-serif-latin-400-italic.woff2', woff: '/fonts/instrument-serif-latin-400-italic.woff' },
];

export function installFonts() {
  const style = document.createElement('style');
  style.textContent = FACES.map(
    (f) => `@font-face{font-family:'${f.family}';src:url(${f.url}) format('woff2');font-weight:${f.weight};font-style:${f.style};font-display:block;}`,
  ).join('\n');
  document.head.appendChild(style);
}

export async function fontsReady() {
  await Promise.all([
    document.fonts.load("400 100px 'Instrument Serif'"),
    document.fonts.load("italic 400 100px 'Instrument Serif'"),
    document.fonts.load("400 16px 'Inter'"),
    document.fonts.load("500 16px 'Inter'"),
    document.fonts.load("600 16px 'Inter'"),
    document.fonts.load("700 16px 'Inter'"),
  ]);
  await document.fonts.ready;
}
