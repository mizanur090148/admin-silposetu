import defaultTheme from 'tailwindcss/defaultTheme';
import forms from '@tailwindcss/forms';

/** @type {import('tailwindcss').Config} */
export default {
    darkMode: 'class',
    content: [
        './vendor/laravel/framework/src/Illuminate/Pagination/resources/views/*.blade.php',
        './storage/framework/views/*.php',
        './resources/views/**/*.blade.php',
        './resources/js/**/*.tsx',
    ],

    theme: {
        extend: {
            fontFamily: {
                sans: ['"Hind Siliguri"', '"Noto Sans Bengali"', ...defaultTheme.fontFamily.sans],
                display: ['"Tiro Bangla"', '"Hind Siliguri"', 'serif'],
                mono: ['"IBM Plex Mono"', ...defaultTheme.fontFamily.mono],
            },
            // The KnitKhata control panel palette. Existing pages use the slate and blue
            // classes, so remapping them restyles every page without touching its markup.
            colors: {
                slate: {
                    50: '#F4F6FA',
                    100: '#F1F4F9',
                    200: '#E2E7EF',
                    300: '#CBD5E1',
                    400: '#94A3B8',
                    500: '#5B6B82',
                    600: '#475569',
                    700: '#26354F',
                    800: '#1A2539',
                    900: '#121B2E',
                    950: '#0B1220',
                },
                blue: {
                    50: '#F1F4FF',
                    100: '#E7EDFF',
                    200: '#C9D6FF',
                    300: '#A5B9FD',
                    400: '#7090FB',
                    500: '#4A70F0',
                    600: '#2F5BEA',
                    700: '#2549C4',
                    800: '#1F3B9C',
                    900: '#1B327D',
                    950: '#111E4D',
                },
                yarn: {
                    DEFAULT: '#D97706',
                    soft: '#FEF3C7',
                },
            },
            backgroundImage: {
                brand: 'linear-gradient(135deg, #2563EB 0%, #4F46E5 100%)',
            },
            boxShadow: {
                card: '0 1px 2px rgba(15, 23, 42, 0.05), 0 6px 18px rgba(15, 23, 42, 0.06)',
                accent: '0 4px 12px rgba(47, 91, 234, 0.3)',
            },
        },
    },

    plugins: [forms],
};
