import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { WindowManager } from '../engine/WindowManager';
import { BodyWorld } from '../engine/physics/Bodies';
import { fontsReady } from '../styles/fonts';
import { SankEngine, pageUnit, type PhoneProfile } from './SankEngine';
import { PhoneMenu, type PhoneMenuApi } from './PhoneMenu';
import { PhoneMotion, type MotionState } from './PhoneMotion';
import { WinterMode, type WinterState } from './winter/Winter';
import type { WinterControls } from './types';

/**
 * RunD's 404 page: a tank of real water with the 404 digits floating in it,
 * filling the screen edge to edge on every device (the source demo's Mac
 * desktop / browser-window chrome is not ported here — only its full-screen
 * "phone" layout is used, unconditionally). Water motion that a desktop
 * version of the demo drove by dragging a window comes instead from the
 * Shake control, which already works without real device motion (see
 * PhoneMotion.shake): a mouse user gets the same tank-shaking interaction a
 * phone user gets from shaking the device.
 */

const params = new URLSearchParams(location.search);
const LAYOUT = params.get('layout');
const PR = params.get('pr') ? Number(params.get('pr')) : undefined;
const FIXED: Record<string, [number, number]> = { '16x9': [1920, 1080], '9x16': [1080, 1920], '1x1': [1080, 1080] };
// ?winter turns the Winter Edition on at load; ?winter=frozen starts it frozen solid
const WINTER = params.get('winter');

/**
 * A budget device: fewer CPU cores or little memory, or ?weak=1/0 to force
 * it for testing. Scales the fluid grid, particle count, pixel ratio and
 * MSAA down in SankEngine so the tank does not freeze on a budget phone.
 */
function detectWeak(): boolean {
  const forced = params.get('weak');
  if (forced === '1') return true;
  if (forced === '0') return false;
  const cores = navigator.hardwareConcurrency;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
  if (typeof cores === 'number' && cores > 0 && cores <= 4) return true;
  if (typeof mem === 'number' && mem > 0 && mem <= 4) return true;
  return false;
}
const WEAK = detectWeak();

/** everything in the tank is sized from the screen's short side */
const SCREEN_SHORT = Math.min(screen.width || innerWidth, screen.height || innerHeight);
const PHONE_PROFILE: PhoneProfile = { unit: Math.max(0.25, Math.min(0.42, (Math.min(SCREEN_SHORT, innerWidth, innerHeight) - 102) / 868)) };
// a finger, not a cursor: the hints say tap instead of click and shake
const TOUCH = matchMedia('(pointer: coarse)').matches;

/** the screen's safe area (a notch, a status bar or the home indicator over the page), CSS px */
function safeArea() {
  const el = document.createElement('div');
  el.style.cssText =
    'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;' +
    'padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
  document.body.appendChild(el);
  const cs = getComputedStyle(el);
  const r = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
  el.remove();
  return r;
}

function stageSize() {
  const fixed = LAYOUT ? FIXED[LAYOUT] : null;
  if (fixed) return { w: fixed[0], h: fixed[1], scale: Math.min(innerWidth / fixed[0], innerHeight / fixed[1]), fixed: true };
  return { w: innerWidth, h: innerHeight, scale: 1, fixed: false };
}

/** the Dock-less layout: a control pill in the corner, the window filling the rest */
function phoneLayout(w: number, h: number) {
  const portrait = h >= w;
  return { portrait };
}

declare global {
  interface Window {
    sank: unknown;
  }
}

export function SankApp() {
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement>(null);
  const winRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const winterWallRef = useRef<HTMLDivElement>(null);
  const snowBackRef = useRef<HTMLCanvasElement>(null);
  const snowFrontRef = useRef<HTMLCanvasElement>(null);
  const frostRef = useRef<HTMLCanvasElement>(null);
  const hazeRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<PhoneMenuApi | null>(null);
  const motionRef = useRef<PhoneMotion | null>(null);
  const [motionState, setMotionState] = useState<MotionState>('unavailable');
  const engineRef = useRef<SankEngine | null>(null);
  const winterRef = useRef<WinterMode | null>(null);
  const wmRef = useRef<WindowManager | null>(null);
  const [stage] = useState(stageSize);
  // the stage's shape follows the viewport
  const [shape, setShape] = useState(() => ({ w: stage.w, h: stage.h }));
  const phone = phoneLayout(shape.w, shape.h);
  const [wst, setWst] = useState<WinterControls>({ on: false, target: 0, freeze: 0, phase: 'off' });

  useEffect(() => {
    let disposed = false;
    const stageEl = stageRef.current!;
    const win = winRef.current!;
    const content = contentRef.current!;
    const wm = new WindowManager(win, stageEl);
    wmRef.current = wm;
    wm.chromeH = 0;
    wm.phone = true;
    let st = stageSize();
    let safe = { t: 0, r: 0, b: 0, l: 0 };
    const fit = () => {
      st = stageSize();
      stageEl.style.width = `${st.w}px`;
      stageEl.style.height = `${st.h}px`;
      stageEl.style.transform = st.fixed
        ? `translate(${(innerWidth - st.w * st.scale) / 2}px, ${(innerHeight - st.h * st.scale) / 2}px) scale(${st.scale})`
        : 'none';
      // the page is the screen: no menu bar, Dock or margins around it
      wm.topInset = 0;
      wm.inset = { l: 0, r: 0, t: 0, b: 0 };
      wm.setStage(st.w, st.h, st.scale, 0);
      safe = safeArea();
      if (engineRef.current) engineRef.current.safeTop = safe.t;
    };
    fit();
    const sizeContent = () => {
      const W = wm.contentW;
      const H = Math.max(1, wm.h - wm.chromeH);
      content.style.height = `${H}px`;
      content.style.setProperty('--u', String(pageUnit(W, H, PHONE_PROFILE)));
    };
    wm.onChange = sizeContent;
    wm.place(wm.defaultRect());
    const onResize = () => {
      fit();
      setShape({ w: st.w, h: st.h });
      if (wm.state === 'normal' && !st.fixed) wm.place(wm.defaultRect());
      else if (wm.state === 'maximized') {
        // the screen turned with the window zoomed: it fills the new screen
        const wa = wm.workArea;
        wm.normalRect = wm.defaultRect();
        wm.place({ x: wa.x + 6, y: wa.y + 6, w: wa.w - 12, h: wa.h - 10 });
      }
      // a screen that turns puts its window in a new place: that is not a shake
      wm.resetMotion();
    };
    window.addEventListener('resize', onResize);

    (async () => {
      await fontsReady();
      await BodyWorld.init();
      // a browser pane can open before it has a size: wait for a real window
      while (!disposed && (wm.contentW < 40 || wm.contentH < 40)) {
        await new Promise((r) => setTimeout(r, 100));
        onResize();
      }
      if (disposed) return;
      // the screen can turn: the tank may grow to its long side either way
      const long = Math.max(innerWidth, innerHeight, screen.width || 0, screen.height || 0);
      const engine = new SankEngine(wm, content, canvasRef.current!, long, long, true, PR, PHONE_PROFILE, WEAK);
      engineRef.current = engine;
      engine.safeTop = safe.t;
      engine.onGrab = (on) => content.classList.toggle('grabbing', on);
      await engine.build();
      if (disposed) return;
      // the Winter Edition: off until it is switched on (no lake/wallpaper crossfade: there is no desktop behind the page)
      const winter = new WinterMode(engine, {
        wall: winterWallRef.current!,
        wallpaper: '',
        snowBack: snowBackRef.current!,
        snowFront: snowFrontRef.current!,
        frost: frostRef.current!,
        haze: hazeRef.current!,
        hint: hintRef.current!,
        dock: () => null,
        chromeH: 0,
        lake: { fade: 1 },
      });
      // the shake gestures (tap, drag) are a phone's, on every device: a smaller motion next to a desktop window drag
      winter.shakeGain = 2.4;
      winter.frost.lineScale = 0.62;
      // a tap knocks harder (fast taps harder still): the ice breaks without motion too
      winter.tapGain = 2.5;
      // the page fills the screen: snow falls over it, but there is no window edge to settle on
      winter.snow.windowEdges = false;
      // the device's own motion moves the water and strains the ice; on a desktop with no accelerometer,
      // the Shake control below still works (PhoneMotion.shake runs on a scripted tween, not real hardware)
      const motion = new PhoneMotion(wm, engine.g);
      motion.onChange = setMotionState;
      motionRef.current = motion;
      setMotionState(motion.state);
      winter.onChange = (s: WinterState) => setWst({ on: s.active && s.phase !== 'thawing', target: s.target, freeze: s.freeze, phase: s.phase });
      engine.winter = winter;
      winterRef.current = winter;
      engine.start();
      if (WINTER === 'frozen') {
        // frozen solid at once: freeze a calm tank, not the first slosh
        engine.reset();
        void winter.start({ frozen: true });
      } else if (WINTER !== null) void winter.start();
      window.sank = {
        engine,
        wm,
        state: () => engine.debugState(),
        winter: {
          mode: winter,
          start: (o?: { frozen?: boolean }) => winter.start(o),
          thaw: (o?: { instant?: boolean }) => winter.thaw(o),
          setFreeze: (p: number, o?: { instant?: boolean }) => winter.setFreeze(p, o),
          crack: (x: number, y: number, strength?: number) => winter.crack(x, y, strength),
          shakeWindow: () => motionRef.current?.shake(),
          ready: () => winter.loadWallpaper(),
          state: () => winter.state(),
          get freeze() {
            return winter.freeze;
          },
          get phase() {
            return winter.phase;
          },
          get stress() {
            return winter.stress;
          },
          get active() {
            return winter.active;
          },
        },
        motion: {
          shake: (seconds?: number, strength?: number) => motionRef.current?.shake(seconds, strength),
          feel: (x: number, y: number) => motionRef.current?.feel(x, y),
          request: () => motionRef.current?.request(),
          get state() {
            return motionRef.current?.state;
          },
        },
        menu: {
          open: () => menuRef.current?.open(),
          close: () => menuRef.current?.close(),
          toggle: () => menuRef.current?.toggle(),
          get isOpen() {
            return !!menuRef.current?.isOpen;
          },
          get progress() {
            return menuRef.current?.progress ?? 0;
          },
        },
      };
    })();
    return () => {
      disposed = true;
      window.removeEventListener('resize', onResize);
      engineRef.current?.stop();
      motionRef.current?.dispose();
    };
  }, []);

  // the water and the pieces in it: a mouse, or one finger at a time. A tap
  // (no real drag) on the "Take me home" button navigates home; anything
  // else grabbed is thrown back, same as any other piece.
  useEffect(() => {
    const content = contentRef.current!;
    let activeId = -1;
    let downAt = { x: 0, y: 0, t: 0 };
    const cdown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest('button, a, .lv-menu, .lv-scrim, .lv-footer')) return;
      if (activeId !== -1 && e.pointerId !== activeId) return;
      const eng = engineRef.current;
      if (eng?.pointerDown(e.clientX, e.clientY)) {
        activeId = e.pointerId;
        downAt = { x: e.clientX, y: e.clientY, t: performance.now() };
        content.setPointerCapture(e.pointerId);
      }
    };
    const cmove = (e: PointerEvent) => {
      const eng = engineRef.current;
      if (!eng) return;
      if (activeId !== -1 ? e.pointerId !== activeId : e.pointerType !== 'mouse') return;
      eng.pointerMove(e.clientX, e.clientY);
      if (!eng.grab && e.pointerType === 'mouse') content.classList.toggle('grab', eng.isOverDigit(e.clientX, e.clientY));
    };
    const cup = (e: PointerEvent) => {
      if (e.pointerId !== activeId) return;
      activeId = -1;
      const eng = engineRef.current;
      const isTap = performance.now() - downAt.t < 400 && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) < 10;
      const home = isTap && eng?.grab?.body.spec.id === 'cta';
      eng?.pointerUp();
      if (home) router.push('/');
    };
    const cleave = () => {
      if (engineRef.current) engineRef.current.pointer.inside = false;
    };
    content.addEventListener('pointerdown', cdown);
    content.addEventListener('pointermove', cmove);
    content.addEventListener('pointerup', cup);
    content.addEventListener('pointercancel', cup);
    content.addEventListener('pointerleave', cleave);
    // a long press must not open a menu over the water
    const noMenu = (e: Event) => {
      if (TOUCH) e.preventDefault();
    };
    window.addEventListener('contextmenu', noMenu);
    // iOS lets a page feel the phone move only after asking from a tap: the
    // first tap on the page asks (the menu's Shake asks too)
    const askMotion = (e: Event) => {
      const m = motionRef.current;
      if (!m || m.state !== 'ask') return;
      if ((e.target as HTMLElement).closest('.lv-nav, .lv-menu, .lv-scrim')) return;
      void m.request();
    };
    content.addEventListener('touchend', askMotion);
    return () => {
      content.removeEventListener('touchend', askMotion);
      content.removeEventListener('pointerdown', cdown);
      content.removeEventListener('pointermove', cmove);
      content.removeEventListener('pointerup', cup);
      content.removeEventListener('pointercancel', cup);
      content.removeEventListener('pointerleave', cleave);
      window.removeEventListener('contextmenu', noMenu);
    };
  }, [router]);

  const act = useCallback((a: string) => {
    const e = engineRef.current;
    if (!e) return;
    if (a === 'wave') e.sendWave(Math.random() < 0.5);
    if (a === 'shake') {
      const m = motionRef.current;
      void m?.request();
      m?.shake();
    }
    if (a === 'toss') e.tossDigit();
    if (a === 'bubbles') e.bubbles();
    if (a === 'reset') {
      e.reset();
      const wm = wmRef.current!;
      if (wm.state === 'normal') wm.animateTo({ ...wm.defaultRect(), angle: 0, duration: 0.6, ease: 'power3.inOut' });
    }
    const w = winterRef.current;
    if (a === 'winter' && w) {
      if (w.active && w.phase !== 'thawing') w.thaw();
      else void w.start();
    }
    if (a === 'thaw') w?.thaw();
  }, []);
  const setFreeze = useCallback((p: number) => {
    winterRef.current?.setFreeze(p);
  }, []);

  return (
    <div className={`lv-viewport lv-phone${!phone.portrait ? ' lv-land' : ''}`}>
      <div className="lv-stage" ref={stageRef} style={{ width: stage.w, height: stage.h }}>
        <div className="lv-wall lv-wall-winter" ref={winterWallRef} />
        <canvas className="lv-snow lv-snow-back" ref={snowBackRef} aria-hidden="true" />
        <div className="lv-win" ref={winRef}>
          <div className="lv-content" ref={contentRef}>
            <canvas ref={canvasRef} className="lv-gl" />
            <div className="lv-overlay">
              <PhoneMenu
                apiRef={menuRef}
                wide={!phone.portrait}
                controls={{ winter: wst, motion: motionState, act, setFreeze }}
                onProgress={(p) => {
                  // the front snow falls in front of the page: let it fade while the menu is open
                  const f = snowFrontRef.current;
                  if (f) f.style.opacity = p > 0 ? (1 - p).toFixed(4) : '';
                }}
              />
              <h1 className="sr-only">RunD — Page not found</h1>
              <p className="sr-only">Oops, 404. This page drifted away. Give it a shake and bring it back to shore, or grab the button and head home.</p>
              <div className="lv-hint" ref={hintRef} role="status">
                {motionState === 'denied' || motionState === 'unavailable' ? 'Frozen solid · tap the ice fast to break it' : 'Frozen solid · tap the ice or shake your device'}
              </div>
              <footer className="lv-footer">
                <a className="lv-footer-link" href="mailto:bilolkxonakxmadjanov@gmail.com">Email</a>
                <a className="lv-footer-link" href="https://t.me/b1laldev" target="_blank" rel="noreferrer">Telegram</a>
                <a className="lv-footer-link" href="https://instagram.com/b1laldev" target="_blank" rel="noreferrer">Instagram</a>
                <a className="lv-footer-link" href="https://github.com/b1laldev" target="_blank" rel="noreferrer">GitHub</a>
                <span className="lv-footer-copy">© {new Date().getFullYear()} RunD</span>
              </footer>
            </div>
          </div>
          <div className="lv-frost-haze" ref={hazeRef} aria-hidden="true" />
          <canvas className="lv-frost" ref={frostRef} aria-hidden="true" />
        </div>
        <canvas className="lv-snow lv-snow-front" ref={snowFrontRef} aria-hidden="true" />
      </div>
    </div>
  );
}
