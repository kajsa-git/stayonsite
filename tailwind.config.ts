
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
					50: '#f7f6f2', // Warm Nordic limestone (surfaces)
					100: '#efede6', // Subtle warm border / light panel
					200: '#e2dfd6', // Card border / warm stone
					300: '#cfc9bc', // Divider / muted stone
					400: '#8d9ba5', // Subtle UI icons / placeholders
					500: '#586d7b', // Secondary caption text
					600: '#3f5666', // Muted body text (high contrast on white/50)
					700: '#082e47', // Brand maritime navy (synced with logo)
					800: '#0d3b59', // Deep maritime navy hover / surface
					900: '#10202b', // Ink charcoal heading text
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
