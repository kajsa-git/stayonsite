
import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";
import typography from "@tailwindcss/typography";

export default {
	darkMode: ["class"],
	content: [
		"./pages/**/*.{ts,tsx}",
		"./components/**/*.{ts,tsx}",
		"./app/**/*.{ts,tsx}",
		"./src/**/*.{ts,tsx}",
	],
	prefix: "",
	theme: {
		container: {
			center: true,
			padding: '2rem',
			screens: {
				'2xl': '1400px'
			}
		},
		extend: {
			colors: {
				border: 'hsl(var(--border))',
				input: 'hsl(var(--input))',
				ring: 'hsl(var(--ring))',
				background: 'hsl(var(--background))',
				foreground: 'hsl(var(--foreground))',
				primary: {
					DEFAULT: 'hsl(var(--primary))',
					foreground: 'hsl(var(--primary-foreground))',
					50: '#f0f7fa',
					100: '#e0eff5',
					200: '#bddbe8',
					300: '#8ec1d5',
					400: '#5ea5c0',
					500: '#3d8cab',
					600: '#30708e',
					700: '#295d76',
					800: '#254d62',
					900: '#214153',
				},
				secondary: {
					DEFAULT: 'hsl(var(--secondary))',
					foreground: 'hsl(var(--secondary-foreground))',
					50: '#f8f9f6',
					100: '#eff0eb',
					200: '#e2e5dc',
					300: '#c4c9b9',
					400: '#a7ae95',
					500: '#8b9375',
					600: '#72795f',
					700: '#5d634e',
					800: '#4d5241',
					900: '#414538',
				},
				nordic: {
					100: '#f7f7f5', // Off white
					200: '#ebeae3', // Warm beige
					300: '#dbd8cf', // Taupe
					400: '#a8b6a8', // Sage
					500: '#587282', // Reverted back to previous color
					600: '#46606f', // Blågrå mellanton (mellan 500 och 700; 6,6:1 mot vitt). Var ljus terrakotta (1,8:1) men användes som brödtext.
					700: '#053c5e', // Dark blue
					800: '#5b6a6b', // Deep teal
					900: '#424343', // Charcoal
				},
				destructive: {
					DEFAULT: 'hsl(var(--destructive))',
					foreground: 'hsl(var(--destructive-foreground))'
				},
				muted: {
					DEFAULT: 'hsl(var(--muted))',
					foreground: 'hsl(var(--muted-foreground))'
				},
				accent: {
					DEFAULT: 'hsl(var(--accent))',
					foreground: 'hsl(var(--accent-foreground))'
				},
				popover: {
					DEFAULT: 'hsl(var(--popover))',
					foreground: 'hsl(var(--popover-foreground))'
				},
				card: {
					DEFAULT: 'hsl(var(--card))',
					foreground: 'hsl(var(--card-foreground))'
				},
			},
			fontFamily: {
				sans: ['Inter', 'sans-serif'],
				heading: ['Montserrat', 'sans-serif'],
				// Samma rubriktypsnitt överallt (Montserrat). Playfair blandades förr in via font-display
				// och gav två olika rubrikstilar på sajten; dokumentvyerna (prospekt/erbjudande) har egen stil.
				display: ['var(--font-montserrat)', 'Montserrat', 'sans-serif'],
			},
			borderRadius: {
				lg: 'var(--radius)',
				md: 'calc(var(--radius) - 2px)',
				sm: 'calc(var(--radius) - 4px)'
			},
			keyframes: {
				'accordion-down': {
					from: {
						height: '0'
					},
					to: {
						height: 'var(--radix-accordion-content-height)'
					}
				},
				'accordion-up': {
					from: {
						height: 'var(--radix-accordion-content-height)'
					},
					to: {
						height: '0'
					}
				},
				'float': {
					'0%, 100%': { transform: 'translateY(0)' },
					'50%': { transform: 'translateY(-10px)' },
				},
				'glow': {
					'0%, 100%': { opacity: '0.5' },
					'50%': { opacity: '1' },
				}
			},
			animation: {
				'accordion-down': 'accordion-down 0.3s ease-out',
				'accordion-up': 'accordion-up 0.3s ease-out',
				'float': 'float 6s ease-in-out infinite',
				'glow': 'glow 3s ease-in-out infinite',
			}
		}
	},
	plugins: [tailwindcssAnimate, typography],
} satisfies Config;
