import {
  Award,
  CalendarRange,
  ChartNoAxesColumn,
  History,
  House,
  Settings,
  ShieldAlert,
  TrendingUp,
  Trophy,
  Users,
} from 'lucide-react';

// Every screen, in menu order.
export const screens = [
  { to: '/', label: 'ראשי', icon: House },
  { to: '/past-games', label: 'משחקי עבר', icon: History },
  { to: '/control-center', label: 'מרכז בקרה', icon: ShieldAlert },
  { to: '/analytics', label: 'סטטיסטיקות', icon: ChartNoAxesColumn },
  { to: '/monthly', label: 'ניתוח חודשי', icon: CalendarRange },
  { to: '/leaderboards', label: 'טבלאות ושיאים', icon: Award },
  { to: '/trophies', label: 'ארון התארים', icon: Trophy },
  { to: '/profits', label: 'רווח/הפסד', icon: TrendingUp },
  { to: '/players', label: 'שחקנים', icon: Users },
  { to: '/settings', label: 'הגדרות', icon: Settings },
];
export const pick = (...paths) => paths.map((path) => screens.find((screen) => screen.to === path));
