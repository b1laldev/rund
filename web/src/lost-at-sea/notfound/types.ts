/** what the phone menu shows of the Winter Edition */
export interface WinterControls {
  on: boolean;
  /** the freeze the water is heading for, and where it is, 0..1 */
  target: number;
  freeze: number;
  phase: string;
}
