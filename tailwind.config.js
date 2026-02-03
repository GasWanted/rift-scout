/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  safelist: [
    // Dynamic color classes used in components
    'bg-rift-accent/20', 'bg-rift-green/20', 'bg-rift-gold/20', 'bg-rift-red/20', 'bg-rift-blue/20', 'bg-rift-purple/20',
    'text-rift-accent', 'text-rift-green', 'text-rift-gold', 'text-rift-red', 'text-rift-blue', 'text-rift-purple',
    'bg-rift-accent', 'bg-rift-green', 'bg-rift-gold', 'bg-rift-red', 'bg-rift-blue', 'bg-rift-purple',
    // Animation stagger classes
    'stagger-1', 'stagger-2', 'stagger-3', 'stagger-4', 'stagger-5',
  ],
  theme: {
    extend: {
      colors: {
        // Gaming dark theme
        'rift': {
          'dark': '#0a0e14',
          'darker': '#050709',
          'card': '#141b24',
          'border': '#1e2a38',
          'accent': '#00d9ff',
          'gold': '#c9aa71',
          'blue': '#0ac8b9',
          'red': '#ff4655',
          'green': '#00c851',
          'purple': '#9d4edd',
        }
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic': 'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
        'rift-gradient': 'linear-gradient(135deg, #0a0e14 0%, #141b24 50%, #0a0e14 100%)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
      },
      keyframes: {
        glow: {
          '0%': { boxShadow: '0 0 5px #00d9ff, 0 0 10px #00d9ff' },
          '100%': { boxShadow: '0 0 10px #00d9ff, 0 0 20px #00d9ff, 0 0 30px #00d9ff' },
        },
      },
    },
  },
  plugins: [],
}
