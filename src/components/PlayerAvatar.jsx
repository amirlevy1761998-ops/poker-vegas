import { cn } from '@/lib/utils';

const sizes = {
  sm: 'w-9 h-9 text-sm',
  md: 'w-11 h-11 text-base',
  lg: 'w-12 h-12 text-lg',
  xl: 'w-20 h-20 text-3xl',
};

// The same name always gets the same colour, on every screen.
function playerGradient(name) {
  let hash = 2166136261;
  for (const char of name) hash = Math.imul(hash ^ char.codePointAt(0), 16777619) >>> 0;
  const hue = (hash ^ (hash >>> 15)) % 360;
  return `linear-gradient(145deg, oklch(0.61 0.17 ${hue}), oklch(0.47 0.17 ${hue + 28}))`;
}

export default function PlayerAvatar({ name, size = 'md', className }) {
  return (
    <div
      aria-hidden="true"
      style={{ backgroundImage: playerGradient(name || '?') }}
      className={cn(
        'flex shrink-0 items-center justify-center rounded-[36%] font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.35)]',
        sizes[size],
        className,
      )}
    >
      {(name || '?')[0].toUpperCase()}
    </div>
  );
}
