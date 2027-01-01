import { useEffect, useRef } from 'react';
import { motion, MotionConfig } from 'framer-motion';
import { ChartNoAxesColumn, ChevronRight, House, LayoutGrid, Users, Wallet } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { pick } from '@/lib/screens';
import { cn } from '@/lib/utils';

// Bottom-bar shortcuts. A section with several screens shows them as a strip under the header.
const sections = [
  { label: 'ראשי', icon: House, to: '/', owns: [], screens: [] },
  {
    label: 'משחקים',
    icon: Wallet,
    to: '/past-games',
    owns: ['/game/'],
    screens: pick('/past-games', '/control-center'),
  },
  {
    label: 'נתונים',
    icon: ChartNoAxesColumn,
    to: '/profits',
    owns: [],
    screens: pick('/profits', '/analytics', '/monthly', '/leaderboards', '/trophies'),
  },
  { label: 'שחקנים', icon: Users, to: '/players', owns: ['/player/'], screens: [] },
  { label: 'תפריט', icon: LayoutGrid, to: '/menu', owns: ['/settings'], screens: [] },
];

function sectionFor(pathname) {
  return sections.find(
    ({ to, owns, screens }) =>
      to === pathname ||
      owns.some((prefix) => pathname.startsWith(prefix)) ||
      screens.some((screen) => screen.to === pathname),
  );
}

const spring = { type: 'spring', stiffness: 420, damping: 36 };

function ScreenStrip({ screens }) {
  const strip = useRef(null);
  const { pathname } = useLocation();
  useEffect(() => {
    strip.current
      ?.querySelector('[aria-current=page]')
      ?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [pathname]);

  return (
    <nav
      ref={strip}
      aria-label="מסכים"
      className="hide-scrollbar mx-auto flex max-w-3xl gap-1 overflow-x-auto px-4 pb-2"
    >
      {screens.map(({ to, label }) => (
        <NavLink
          key={to}
          to={to}
          replace
          className={({ isActive }) =>
            cn(
              'relative flex h-11 shrink-0 items-center rounded-full px-4 text-[15px] transition-colors',
              isActive ? 'font-medium text-background' : 'text-muted-foreground',
            )
          }
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <motion.span
                  layoutId="screen"
                  transition={spring}
                  className="absolute inset-0 rounded-full bg-foreground"
                />
              )}
              <span className="relative">{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

export default function Layout() {
  const navigate = useNavigate();
  const { pathname, key } = useLocation();
  const current = sectionFor(pathname);
  const isDetail = pathname.startsWith('/game/') || pathname.startsWith('/player/');

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative isolate min-h-screen" dir="rtl">
        <div aria-hidden="true" className="aurora pointer-events-none fixed inset-0 -z-10" />
        <header className="safe-top sticky top-0 z-40 header-fade">
          <div className="mx-auto flex h-12 max-w-3xl items-center px-4">
            {isDetail ? (
              <button
                onClick={() => (key === 'default' ? navigate(current.to, { replace: true }) : navigate(-1))}
                className="-mr-2 flex h-11 items-center gap-1 rounded-xl px-2 text-[15px] font-semibold text-accent active:opacity-60"
              >
                <ChevronRight className="h-5 w-5" />
                חזרה
              </button>
            ) : (
              <Link to="/" className="flex items-center gap-2">
                <span dir="ltr" className="text-[17px] font-semibold tracking-tight">
                  Poker Vegas
                </span>
              </Link>
            )}
          </div>
          {!isDetail && current?.screens.length > 0 && <ScreenStrip screens={current.screens} />}
        </header>

        <main className="mx-auto w-full max-w-3xl px-4 pb-[calc(var(--tab-bar)+env(safe-area-inset-bottom)+2.5rem)] pt-4">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <Outlet />
          </motion.div>
        </main>

        <nav
          aria-label="ניווט ראשי"
          className="glass fixed inset-x-4 bottom-[max(0.75rem,calc(env(safe-area-inset-bottom)-0.5rem))] z-40 mx-auto max-w-md rounded-full p-1"
        >
          <div className="flex h-[calc(var(--tab-bar)-0.5rem)]">
            {sections.map((section) => {
              const active = section === current;
              return (
                <Link
                  key={section.to}
                  to={section.to}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] transition-colors active:opacity-60',
                    active ? 'font-medium text-accent' : 'text-muted-foreground',
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="tab"
                      transition={spring}
                      className="absolute inset-0 rounded-full bg-accent/10"
                    />
                  )}
                  <section.icon className="relative h-[22px] w-[22px]" strokeWidth={active ? 2.4 : 1.8} />
                  <span className="relative">{section.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </MotionConfig>
  );
}
