import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#090A0D',
        surface: '#101217',
        card: '#151922',
        border: '#232833',
        accent: '#E31B2F',
        'accent-hover': '#FF3347',
        'text-primary': '#F5F5F5',
        'text-muted': '#9298A5',
        success: '#35C98A',
        warning: '#F0B44D',
        info: '#5865F2',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
};
export default config;
