import animate from 'tailwindcss-animate';

const color = (name) => `hsl(var(--${name}))`;
const pair = (name) => ({ DEFAULT: color(name), foreground: color(`${name}-foreground`) });

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { heading: 'var(--font-heading)', body: 'var(--font-body)' },
      opacity: { 3: '0.03', 4: '0.04', 6: '0.06', 8: '0.08', 12: '0.12' },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      colors: {
        background: color('background'),
        foreground: color('foreground'),
        card: pair('card'),
        popover: pair('popover'),
        primary: pair('primary'),
        secondary: pair('secondary'),
        muted: pair('muted'),
        accent: pair('accent'),
        destructive: pair('destructive'),
        border: color('border'),
        input: color('input'),
        ring: color('ring'),
      },
    },
  },
  plugins: [animate],
};
