import { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from '@/components/Layout';
import { AdminProvider } from '@/lib/AdminContext';
import { onClubChange, onDataChange, onWriteError } from '@/lib/cloud';
import Analytics from '@/pages/Analytics';
import ControlCenter from '@/pages/ControlCenter';
import Game from '@/pages/Game';
import Home from '@/pages/Home';
import Leaderboards from '@/pages/Leaderboards';
import Menu from '@/pages/Menu';
import Monthly from '@/pages/Monthly';
import PastGames from '@/pages/PastGames';
import PlayerProfile from '@/pages/PlayerProfile';
import Players from '@/pages/Players';
import Profits from '@/pages/Profits';
import Settings from '@/pages/Settings';
import Trophies from '@/pages/Trophies';

const queryClient = new QueryClient({
  defaultOptions: {
    // Data lives on the device, so it must load with no network connection.
    queries: { refetchOnWindowFocus: false, retry: 1, networkMode: 'always' },
    mutations: {
      networkMode: 'always',
      onError: () => window.alert('הפעולה לא נשמרה. נסה שוב.'),
    },
  },
});

const pages = [
  ['/', Home],
  ['/game/:id', Game],
  ['/players', Players],
  ['/player/:id', PlayerProfile],
  ['/analytics', Analytics],
  ['/past-games', PastGames],
  ['/profits', Profits],
  ['/leaderboards', Leaderboards],
  ['/settings', Settings],
  ['/menu', Menu],
  ['/control-center', ControlCenter],
  ['/monthly', Monthly],
  ['/trophies', Trophies],
];

// Redraw when the manager updates the shared club from another phone.
function useLiveUpdates() {
  useEffect(() => {
    let timer;
    const stops = [
      onDataChange(() => {
        clearTimeout(timer);
        timer = setTimeout(() => queryClient.invalidateQueries(), 150);
      }),
      onClubChange(() => queryClient.resetQueries()),
      onWriteError(() => window.alert('עדכון אחד לא נשמר בשרת. בדוק את הנתונים ונסה שוב.')),
    ];
    return () => {
      clearTimeout(timer);
      stops.forEach((stop) => stop());
    };
  }, []);
}

export default function App() {
  useLiveUpdates();
  return (
    <AdminProvider>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <MotionConfig reducedMotion="user">
            <Routes>
              <Route element={<Layout />}>
                {pages.map(([path, Page]) => (
                  <Route key={path} path={path} element={<Page />} />
                ))}
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </MotionConfig>
        </BrowserRouter>
      </QueryClientProvider>
    </AdminProvider>
  );
}
