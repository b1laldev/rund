/**
 * Sound is disabled in this build. This stub keeps SoftWater's exact public
 * API so every call site (SankEngine, the Winter Edition) works unchanged;
 * nothing here ever creates an AudioContext or plays anything.
 */
export class SoftWater {
  ctx: BaseAudioContext | null = null;
  ice = 0;
  winter = 0;
  muted = true;
  hardMuted: boolean;
  level = 1.15;

  constructor(hardMuted: boolean) {
    this.hardMuted = hardMuted;
  }

  unlock() {}
  build(_ctx: BaseAudioContext) {}
  setMuted(_m: boolean) {}
  wave(_when: number, _strength: number) {}
  plink(_when: number, _gain: number, _f0?: number) {}
  splash(_size: number, _speed: number) {}
  knock(_intensity: number) {}
  bubble() {}
  crack(_strength: number) {}
  shatter() {}
  tick() {}
  update(_dt: number, _energy: number, _surface: number) {}

  static async selfTest() {
    return { disabled: true };
  }
}
