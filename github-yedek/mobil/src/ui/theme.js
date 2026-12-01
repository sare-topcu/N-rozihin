// Görsel dil: derin "nöral gece" zemini, cam (glassmorphism) yüzeyler, neon vurgu renkleri.
export const C = {
  bg: '#0a0720',
  bg2: '#140d36',
  surface: 'rgba(255,255,255,0.055)',
  surfaceHi: 'rgba(255,255,255,0.09)',
  surfaceSolid: '#17123a',
  sheet: '#120d2e',
  border: 'rgba(255,255,255,0.10)',
  borderHi: 'rgba(255,255,255,0.18)',
  text: '#f3f0ff',
  textDim: '#c9c2e8',
  muted: '#9a92bf',
  faint: '#6d6694',
  primary: '#8b7cf6',
  primary2: '#6c5ae6',
  pink: '#f472b6',
  fuchsia: '#e879f9',
  mint: '#34d399',
  amber: '#fbbf24',
  sky: '#60a5fa',
  rose: '#fb7185',
  danger: '#f43f5e',
};

export const GRAD = {
  brand: ['#6c5ae6', '#c084fc', '#f472b6'],
  primary: ['#7c6cf2', '#5b47e0'],
  studio: ['#e2559a', '#6c5ae6'],
  mint: ['#10b981', '#0d9488'],
  amber: ['#f59e0b', '#ea580c'],
};

export const F = {
  brand: 'SpaceGrotesk_700Bold',
  brandMed: 'SpaceGrotesk_500Medium',
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semi: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
};

export const R = { sm: 10, md: 14, lg: 20, xl: 28 };

export const alpha = (hex, a) => {
  const h = String(hex).replace('#', '');
  if (h.length !== 6) return hex;
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
