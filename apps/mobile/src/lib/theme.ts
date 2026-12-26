/* VORKEI tmavá téma: pozadie #171717, zelený akcent, neónový rámik composeru
   (červená → oranžová → žltá → biela) podľa návrhu z Design canvasu. */
export const colors = {
  background: '#171717',
  surface: '#1F1F1F',
  surfaceRaised: '#262626',
  field: '#141414',
  border: '#2E2E2E',
  text: '#FAFAFA',
  muted: '#A3A3A3',
  accent: '#22C55E',
  accentText: '#052E16',
  warning: '#FBBF24',
  danger: '#F87171',
} as const;

export const neonGradient = ['#FF3B30', '#FF6A1A', '#FFB300', '#FFE45C', '#FFFFFF'] as const;
