/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: ["class"],
    future: {
      hoverOnlyWhenSupported: true,
    },
    content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
  	extend: {
  		borderRadius: {
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)'
  		},
  		boxShadow: {
  			soft: 'var(--shadow-soft)',
  			lift: 'var(--shadow-lift)',
  			inset: 'var(--shadow-inset)',
  			pressed: 'var(--shadow-pressed)'
  		},
  		transitionTimingFunction: {
  			apple: 'cubic-bezier(0.25, 1, 0.5, 1)'
  		},
  		transitionDuration: {
  			apple: '300ms'
  		},
  		colors: {
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))'
  			},
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			success: {
  				DEFAULT: 'hsl(var(--success))',
  				foreground: 'hsl(var(--success-foreground))',
  				soft: 'hsl(var(--success-soft))'
  			},
  			warning: {
  				DEFAULT: 'hsl(var(--warning))',
  				foreground: 'hsl(var(--warning-foreground))',
  				soft: 'hsl(var(--warning-soft))'
  			},
  			error: {
  				DEFAULT: 'hsl(var(--error))',
  				foreground: 'hsl(var(--error-foreground))',
  				soft: 'hsl(var(--error-soft))'
  			},
  			info: {
  				DEFAULT: 'hsl(var(--info))',
  				foreground: 'hsl(var(--info-foreground))',
  				soft: 'hsl(var(--info-soft))'
  			},
  			chart: {
  				'1': 'hsl(var(--chart-1))',
  				'2': 'hsl(var(--chart-2))',
  				'3': 'hsl(var(--chart-3))',
  				'4': 'hsl(var(--chart-4))',
  				'5': 'hsl(var(--chart-5))'
  			},
  			sidebar: {
  				DEFAULT: 'hsl(var(--sidebar-background))',
  				foreground: 'hsl(var(--sidebar-foreground))',
  				primary: 'hsl(var(--sidebar-primary))',
  				'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
  				accent: 'hsl(var(--sidebar-accent))',
  				'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
  				border: 'hsl(var(--sidebar-border))',
  				ring: 'hsl(var(--sidebar-ring))'
  			},
  			brand: {
  				blue: {
  					DEFAULT: 'hsl(var(--brand-blue))',
  					light: 'hsl(var(--brand-blue-light))',
  					lighter: 'hsl(var(--brand-blue-lighter))',
  					dark: 'hsl(var(--brand-blue-dark))',
  					'50': 'hsl(var(--brand-blue-50))',
  					'100': 'hsl(var(--brand-blue-100))',
  					'200': 'hsl(var(--brand-blue-200))'
  				},
  				orange: {
  					DEFAULT: 'hsl(var(--brand-orange))',
  					light: 'hsl(var(--brand-orange-light))',
  					dark: 'hsl(var(--brand-orange-dark))',
  					'50': 'hsl(var(--brand-orange-50))'
  				},
  				teal: {
  					DEFAULT: 'hsl(var(--brand-teal))'
  				},
  				shatou: {
  					DEFAULT: 'hsl(var(--brand-shatou))',
  					soft: 'hsl(var(--brand-shatou-soft))'
  				},
  				aiser: {
  					DEFAULT: 'hsl(var(--brand-aiser))',
  					soft: 'hsl(var(--brand-aiser-soft))'
  				},
  				ossteo: {
  					DEFAULT: 'hsl(var(--brand-ossteo))',
  					soft: 'hsl(var(--brand-ossteo-soft))'
  				},
  				flotecno: {
  					DEFAULT: 'hsl(var(--brand-flotecno))',
  					soft: 'hsl(var(--brand-flotecno-soft))'
  				}
  			}
  		},
  		fontFamily: {
  			sans: ['var(--font-body)'],
  			heading: ['var(--font-heading)'],
  			body: ['var(--font-body)'],
  			display: ['var(--font-display)'],
  			mono: ['var(--font-mono)']
  		},
  		keyframes: {
  			'accordion-down': {
  				from: { height: '0' },
  				to: { height: 'var(--radix-accordion-content-height)' }
  			},
  			'accordion-up': {
  				from: { height: 'var(--radix-accordion-content-height)' },
  				to: { height: '0' }
  			}
  		},
  		animation: {
  			'accordion-down': 'accordion-down 0.2s ease-out',
  			'accordion-up': 'accordion-up 0.2s ease-out'
  		}
  	}
  },
  plugins: [require("tailwindcss-animate")],
}
