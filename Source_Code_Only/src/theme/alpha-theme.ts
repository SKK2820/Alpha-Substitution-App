/**
 * Alpha Mobile visual system.
 * Keep shared colours here so future screens (including the teacher workspace)
 * can use the same palette without changing application behaviour.
 */
export const ALPHA_THEME = {
  canvas: '#EAF1FB',
  canvasTop: '#F5F8FD',
  canvasBottom: '#EDF3FC',
  navy: '#173B70',
  navyDeep: '#12315E',
  blue: '#2E73C7',
  blueStrong: '#1F64B8',
  blueTint: '#EAF3FF',
  cyan: '#59A7DA',
  surface: '#FFFFFF',
  surfaceSoft: '#F8FAFE',
  border: '#DCE6F2',
  text: '#1D3558',
  textMuted: '#7789A1',
  success: '#16815D',
  successTint: '#E8F7F1',
  warning: '#A96519',
  warningTint: '#FFF5E7',
  danger: '#B93838',
  dangerTint: '#FFF0F0',
} as const;
