/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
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
        activity: {
          light: '#FFB800',
          sleep: '#6366F1',
          caffeine: '#8B4513',
          melatonin: '#9333EA',
        },
      },
    },
  },
  plugins: [],
};
