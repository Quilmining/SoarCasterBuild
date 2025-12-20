import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      /*
       * ===========================================
       * SOARCASTER DESIGN SYSTEM
       * ===========================================
       * 
       * Design Principles:
       * 1. WCAG 4.5:1 contrast minimum for text
       * 2. Soft backgrounds + dark text for badges (Apple/Stripe style)
       * 3. Aviation-inspired, professional aesthetic
       * 4. Optimized for outdoor/bright light readability
       * 5. Progressive disclosure - calm defaults, detail on demand
       */
      
      colors: {
        /*
         * BRAND COLORS
         * Primary: Deep sky blue (aviation/trust)
         * Darker than typical SaaS blue for authority
         */
        brand: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
          800: '#075985',
          900: '#0c4a6e',
          950: '#082f49',
        },
        
        /*
         * SEMANTIC COLORS - Flyability Status
         * Soft bg + dark text for WCAG contrast
         */
        'status-excellent': {
          bg: '#ecfdf5',
          text: '#065f46',
          border: '#a7f3d0',
          accent: '#10b981',
        },
        'status-good': {
          bg: '#f7fee7',
          text: '#365314',
          border: '#bef264',
          accent: '#84cc16',
        },
        'status-marginal': {
          bg: '#fffbeb',
          text: '#92400e',
          border: '#fcd34d',
          accent: '#f59e0b',
        },
        'status-poor': {
          bg: '#fff7ed',
          text: '#9a3412',
          border: '#fdba74',
          accent: '#f97316',
        },
        'status-unflyable': {
          bg: '#fef2f2',
          text: '#991b1b',
          border: '#fca5a5',
          accent: '#ef4444',
        },
        
        // Simplified flyability accents for charts/markers
        flyable: {
          excellent: '#10b981',
          good: '#84cc16',
          marginal: '#f59e0b',
          poor: '#f97316',
          unflyable: '#ef4444',
        },
        
        // Confidence
        confidence: {
          high: '#10b981',
          medium: '#f59e0b',
          low: '#ef4444',
        },
        
        // Trends
        trend: {
          building: '#d97706',
          dropping: '#0ea5e9',
          steady: '#10b981',
          shifting: '#8b5cf6',
          gusty: '#ef4444',
        },
        
        // UI Colors
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
      },
      
      fontFamily: {
        sans: ['var(--font-geist-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-geist-mono)', 'monospace'],
      },
      
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      
      boxShadow: {
        'card': '0 1px 3px 0 rgb(0 0 0 / 0.04), 0 1px 2px -1px rgb(0 0 0 / 0.04)',
        'card-hover': '0 10px 15px -3px rgb(0 0 0 / 0.06), 0 4px 6px -4px rgb(0 0 0 / 0.06)',
        'glow-brand': '0 0 30px -5px rgb(14 165 233 / 0.25)',
        'glow-success': '0 0 20px -5px rgb(16 185 129 / 0.3)',
      },
      
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'fade-up': 'fadeUp 0.4s ease-out',
        'slide-up': 'slideUp 0.5s ease-out',
        'pulse-subtle': 'pulseSubtle 2s ease-in-out infinite',
        'shimmer': 'shimmer 2s linear infinite',
      },
      
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseSubtle: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      
      backgroundImage: {
        'topo-pattern': `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M30 5c13.807 0 25 11.193 25 25S43.807 55 30 55 5 43.807 5 30 16.193 5 30 5zm0 5c-11.046 0-20 8.954-20 20s8.954 20 20 20 20-8.954 20-20-8.954-20-20-20zm0 5c8.284 0 15 6.716 15 15s-6.716 15-15 15-15-6.716-15-15 6.716-15 15-15zm0 5c-5.523 0-10 4.477-10 10s4.477 10 10 10 10-4.477 10-10-4.477-10-10-10zm0 5c2.761 0 5 2.239 5 5s-2.239 5-5 5-5-2.239-5-5 2.239-5 5-5z' fill='%230c4a6e' fill-opacity='0.02' fill-rule='evenodd'/%3E%3C/svg%3E")`,
        'ridge-silhouette': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1440 120'%3E%3Cpath fill='%230c4a6e' fill-opacity='0.03' d='M0,64L48,69.3C96,75,192,85,288,80C384,75,480,53,576,48C672,43,768,53,864,58.7C960,64,1056,64,1152,58.7C1248,53,1344,43,1392,37.3L1440,32L1440,120L1392,120C1344,120,1248,120,1152,120C1056,120,960,120,864,120C768,120,672,120,576,120C480,120,384,120,288,120C192,120,96,120,48,120L0,120Z'/%3E%3C/svg%3E")`,
      },
    },
  },
  plugins: [
    require('tailwindcss-animate'),
    // Custom plugin for hiding scrollbars
    function({ addUtilities }) {
      addUtilities({
        '.scrollbar-hide': {
          '-ms-overflow-style': 'none',
          'scrollbar-width': 'none',
        },
        '.scrollbar-hide::-webkit-scrollbar': {
          'display': 'none',
        },
      });
    },
  ],
};

export default config;
