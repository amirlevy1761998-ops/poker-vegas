import { cn } from '@/lib/utils';

// One rendered trophy per award, named after the award's id.
const images = import.meta.glob('@/assets/trophies/*.webp', { eager: true, import: 'default' });
const imageById = Object.fromEntries(
  Object.entries(images).map(([path, url]) => [path.split('/').pop().replace('.webp', ''), url]),
);

export default function TrophyIcon({ trophy, className }) {
  return (
    <img
      src={imageById[trophy.id]}
      alt=""
      draggable={false}
      className={cn('h-32 w-32 object-contain drop-shadow-[0_12px_12px_rgb(20_30_80/0.22)]', className)}
    />
  );
}
