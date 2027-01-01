import { motion } from 'framer-motion';
import { formatShekels } from '@/lib/money';

const SIZE = 260;
const RADIUS = 116;

function arc(start, end) {
  const point = (angle) => [SIZE / 2 + RADIUS * Math.sin(angle), SIZE / 2 - RADIUS * Math.cos(angle)];
  const [x1, y1] = point(start);
  const [x2, y2] = point(end);
  return `M ${x1} ${y1} A ${RADIUS} ${RADIUS} 0 ${end - start > Math.PI ? 1 : 0} 1 ${x2} ${y2}`;
}

// The table seen from above: one segment per seat, lit once that player has cashed out.
export default function TableRing({ pot, seats, out }) {
  const step = (Math.PI * 2) / Math.max(seats, 1);
  const gap = seats > 1 ? Math.min(0.16, step * 0.3) : 0.001;
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[260px]">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id="seat" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7CF5D2" />
            <stop offset="1" stopColor="#5B8CFF" />
          </linearGradient>
        </defs>
        {Array.from({ length: seats }, (_, seat) => {
          const d = arc(seat * step + gap / 2, (seat + 1) * step - gap / 2);
          return (
            <g key={seat} fill="none" strokeLinecap="round">
              <path d={d} stroke="#fff" strokeOpacity="0.16" strokeWidth="8" />
              <motion.path
                d={d}
                stroke="url(#seat)"
                strokeWidth="8"
                initial={false}
                animate={{ opacity: seat < out ? 1 : 0 }}
                transition={{ duration: 0.45 }}
                style={{ filter: 'drop-shadow(0 0 7px rgb(110 200 255 / 0.65))' }}
              />
            </g>
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-sm text-white/70">בסיר</p>
        <motion.p
          key={pot}
          initial={{ scale: 1.1 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 18 }}
          className={`font-semibold leading-tight tracking-tight tabular-nums ${pot >= 10000 ? 'text-[42px]' : 'text-[52px]'}`}
        >
          {formatShekels(pot)}
        </motion.p>
        {seats > 0 && (
          <p className="text-sm text-white/70">
            {out} מתוך {seats} יצאו
          </p>
        )}
      </div>
    </div>
  );
}
