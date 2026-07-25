/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Neo Kinpaku surfaces — warm mineral, never pure black
        lacquer: 'oklch(7% 0.006 95)',
        'lacquer-deep': 'oklch(4% 0.004 95)',
        raised: 'oklch(11% 0.006 95)',
        graphite: 'oklch(15% 0.008 95)',
        'graphite-2': 'oklch(19% 0.008 95)',

        // Gold system
        kinpaku: 'oklch(84% 0.19 80.46)',
        'kinpaku-rich': 'oklch(77% 0.13 82)',
        'kinpaku-deep': 'oklch(61% 0.085 78)',
        'kinpaku-pale': 'oklch(86% 0.07 84)',

        // Patina (state / live)
        patina: 'oklch(70% 0.12 188)',
        'patina-pale': 'oklch(82% 0.07 188)',
        'patina-deep': 'oklch(49% 0.08 188)',

        // Text ramp — neutral, bright
        champagne: 'oklch(91% 0 0)',
        warm: 'oklch(88% 0 0)',
        muted: 'oklch(72% 0 0)',
        faint: 'oklch(62% 0 0)',
        'mute-deep': 'oklch(52% 0 0)',

        vermilion: 'oklch(58% 0.15 35)',

        // Category accents (kept, tuned toward kinpaku/patina family)
        cat: {
          politics: 'oklch(64% 0.2 25)',
          humanitarian: 'oklch(80% 0.14 70)',
          culture: 'oklch(68% 0.15 300)',
          economy: 'oklch(75% 0.16 150)',
          technology: 'oklch(70% 0.13 240)',
          education: 'oklch(72% 0.11 188)',
          climate: 'oklch(68% 0.15 155)',
        },
      },
      borderColor: {
        hairline: 'oklch(78% 0 0 / 0.16)',
        'hairline-gold': 'oklch(74% 0.09 82 / 0.5)',
      },
      fontFamily: {
        display: ['"Alumni Sans"', 'Albert Sans', 'Arial', 'sans-serif'],
        sans: ['"Albert Sans"', 'Avenir Next', 'Helvetica Neue', 'system-ui', 'sans-serif'],
        mono: ['"Roboto Mono"', 'SFMono-Regular', 'Consolas', 'monospace'],
      },
      borderRadius: {
        xs: '2px',
        sm: '4px',
        md: '6px',
      },
      boxShadow: {
        setback: '0 24px 70px oklch(2% 0.004 95 / 0.42)',
        cta: '0 18px 48px oklch(2% 0.004 95 / 0.4)',
        'patina-glow': '0 0 22px oklch(70% 0.105 190 / 0.24)',
      },
      animation: {
        'slide-in': 'slideIn 0.32s cubic-bezier(0.2, 0.8, 0.2, 1)',
        'fade-up': 'fadeUp 0.4s cubic-bezier(0.2, 0.8, 0.2, 1) both',
      },
      keyframes: {
        slideIn: {
          '0%': { transform: 'translateX(24px)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        fadeUp: {
          '0%': { transform: 'translateY(8px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
