/**
 * The "Take me home" pill that floats in the tank, painted on canvas at `pr`
 * px per content px, in the page's own type (Inter), so it matches the UI
 * above the water.
 */
export function ctaPrint(w: number, h: number, u: number, pr: number) {
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(w * pr);
  cv.height = Math.ceil(h * pr);
  const c = cv.getContext('2d')!;
  c.scale(pr, pr);
  const label = 'Take me home';
  c.font = `600 ${21 * u}px Inter`;
  const tw = c.measureText(label).width;
  const r = h * 0.33;
  const gap = 14 * u;
  const x0 = (w - (tw + gap + r * 2)) / 2;
  c.fillStyle = '#121314';
  c.textBaseline = 'middle';
  c.fillText(label, x0, h / 2 + 0.5 * u);
  // an arrow in a dark disc
  const cx = x0 + tw + gap + r;
  c.beginPath();
  c.arc(cx, h / 2, r, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#f4f5f7';
  c.lineWidth = 2.4 * u;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const a = r * 0.42;
  c.beginPath();
  c.moveTo(cx - a, h / 2);
  c.lineTo(cx + a, h / 2);
  c.moveTo(cx + a * 0.15, h / 2 - a * 0.85);
  c.lineTo(cx + a, h / 2);
  c.lineTo(cx + a * 0.15, h / 2 + a * 0.85);
  c.stroke();
  return cv;
}
