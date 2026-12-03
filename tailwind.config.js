/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#F4F6F2',
          100: '#E4E9E0',
          200: '#CBD4C7',
          300: '#B0BEAC',
          400: '#95A693',
          500: '#7B8C7E', // MaintainX Primary Sage Green
          600: '#68776B',
          700: '#566358',
          800: '#444E46',
          900: '#323933',
          950: '#1E242C', // MaintainX Dark Slate
        },
        maintainx: {
          primary: '#7B8C7E',
          primaryDark: '#637265',
          primaryLight: '#E4E9E0',
          scaffold: '#EDF0E6',
          surface: '#FFFFFF',
          text: '#1E242C',
          textSecondary: '#6A7785',
          textTertiary: '#A0AAB2',
          border: '#E0E5E0',
          success: '#66A571',
          successLight: '#EBF4EC',
          error: '#E65C5C',
          errorLight: '#FBEFEF',
          warning: '#F0B429',
          warningLight: '#FDF6E3',
          info: '#4A90E2',
          infoLight: '#EEF5FC',
        },
      },
    },
  },
  plugins: [],
}
