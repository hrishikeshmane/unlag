/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        background: {
          DEFAULT: '#0A0A0A',
          light: '#FAFAFA',
        },
        foreground: {
          DEFAULT: '#FAFAFA',
          light: '#0A0A0A',
        },
        accent: {
          DEFAULT: '#FF3D00',
          foreground: '#0A0A0A',
        },
        muted: {
          DEFAULT: '#1A1A1A',
          foreground: '#737373',
        },
        border: {
          DEFAULT: '#262626',
          hover: '#404040',
        },
        input: '#1A1A1A',
        card: {
          DEFAULT: '#0F0F0F',
          foreground: '#FAFAFA',
        },
        // Activity type colors
        activity: {
          light: '#FFB800',
          sleep: '#6366F1',
          caffeine: '#8B4513',
          melatonin: '#9333EA',
        },
      },
      fontFamily: {
        sans: ['System'],
      },
      fontSize: {
        'display': ['48px', { lineHeight: '52px', letterSpacing: '-0.02em' }],
        'h1': ['36px', { lineHeight: '40px', letterSpacing: '-0.02em' }],
        'h2': ['28px', { lineHeight: '32px', letterSpacing: '-0.01em' }],
        'h3': ['22px', { lineHeight: '28px', letterSpacing: '-0.01em' }],
        'body': ['16px', { lineHeight: '24px' }],
        'body-lg': ['18px', { lineHeight: '28px' }],
        'small': ['14px', { lineHeight: '20px' }],
        'caption': ['12px', { lineHeight: '16px', letterSpacing: '0.05em' }],
      },
      letterSpacing: {
        tighter: '-0.06em',
        tight: '-0.04em',
        normal: '-0.01em',
        wide: '0.05em',
        wider: '0.1em',
        widest: '0.2em',
      },
      borderRadius: {
        none: '0px',
        DEFAULT: '0px',
        sm: '0px',
        md: '0px',
        lg: '0px',
        xl: '0px',
        '2xl': '0px',
        full: '9999px', // Keep full for circular elements like avatars
      },
      spacing: {
        '18': '4.5rem',
        '22': '5.5rem',
      },
    },
  },
  plugins: [],
};
