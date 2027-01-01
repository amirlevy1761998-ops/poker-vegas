import { useCallback, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';

const THRESHOLD = 70;

export default function PullToRefresh({ children, onRefresh }) {
  const [pulling, setPulling] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [distance, setDistance] = useState(0);
  const startY = useRef(null);
  const handleTouchStart = useCallback((y) => {
    window.scrollY === 0 && (startY.current = y.touches[0].clientY);
  }, []);
  const handleTouchMove = useCallback((y) => {
    if (startY.current === null) return;
    const g = y.touches[0].clientY - startY.current;
    g > 0 && window.scrollY === 0 && (setPulling(true), setDistance(Math.min(g * 0.5, THRESHOLD)));
  }, []);
  const handleTouchEnd = useCallback(async () => {
    distance >= THRESHOLD &&
      (setRefreshing(true), setDistance(THRESHOLD), await onRefresh(), setRefreshing(false));
    startY.current = null;
    setPulling(false);
    setDistance(0);
  }, [distance, onRefresh]);
  return (
    <div onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}>
      {(pulling || refreshing) && (
        <div
          className="flex justify-center items-center overflow-hidden transition-all"
          style={{
            height: distance,
          }}
        >
          <RefreshCw
            className={`w-5 h-5 text-primary ${refreshing ? 'animate-spin' : ''}`}
            style={{
              transform: `rotate(${(distance / THRESHOLD) * 180}deg)`,
            }}
          />
        </div>
      )}
      {children}
    </div>
  );
}
