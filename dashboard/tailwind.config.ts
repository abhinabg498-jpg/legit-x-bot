import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // LEGIT X design tokens — premium dark-red
        bg: '#090909',
        sidebar: '#0D0D0F',
        surface: '#141416',
        elevated: '#1A1A1D',
        border: '#2A2A2F',
        'border-strong': '#3A3A3F',
        accent: '#E31B2F',
        'accent-hover': '#FF3347',
        'accent-dim': '#B21527',
        'text-primary': '#F5F5F5',
        'text-secondary': '#8A8A8A',
        'text-muted': '#666666',
        success: '#35C98A',
        warning: '#F0B44D',
        danger: '#E31B2F',
        info: '#5865F2',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', 'system-ui', 'sans-serif'],
        display: ['var(--font-manrope)', 'Manrope', 'Inter', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'JetBrains Mono', 'monospace'],
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],
      },
      boxShadow: {
        card: '0 1px 2px rgba(0,0,0,0.35), 0 0 0 1px rgba(36,41,51,0.35)',
        pop: '0 8px 24px rgba(0,0,0,0.5), 0 0 0 1px rgba(36,41,51,0.5)',
        'accent-glow': '0 0 0 1px rgba(227,27,47,0.35), 0 2px 12px rgba(227,27,47,0.12)',
      },
      keyframes: {
        'fade-in': { from: { opacity: '0', transform: 'translateY(4px)' }, to: { opacity: '1', transform: 'none' } },
        'scale-in': { from: { opacity: '0', transform: 'scale(0.97)' }, to: { opacity: '1', transform: 'none' } },
        shimmer: { from: { backgroundPosition: '200% 0' }, to: { backgroundPosition: '-200% 0' } },
      },
      animation: {
        'fade-in': 'fade-in .18s ease-out',
        'scale-in': 'scale-in .15s ease-out',
        shimmer: 'shimmer 1.6s linear infinite',
      },
    },
  },
  plugins: [],
};
export default config;
