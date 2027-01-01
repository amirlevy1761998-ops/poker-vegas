import { Link } from 'react-router-dom';
import { pick } from '@/lib/screens';

const groups = [
  { title: 'משחקים', screens: pick('/', '/past-games', '/control-center') },
  { title: 'נתונים', screens: pick('/profits', '/analytics', '/monthly', '/leaderboards', '/trophies') },
  { title: 'כללי', screens: pick('/players', '/settings') },
];

// Every screen of the app at a glance, without scrolling.
export default function Menu() {
  return (
    <div className="space-y-5">
      <h1 className="text-[34px] font-bold leading-tight tracking-tight">תפריט</h1>
      {groups.map(({ title, screens }) => (
        <section key={title}>
          <h2 className="mb-2 px-1 text-[13px] text-muted-foreground">{title}</h2>
          <ul className="grid grid-cols-6 gap-2.5">
            {screens.map(({ to, label, icon: Icon }, index) => (
              <li
                key={to}
                className={
                  screens.length === 2 || (screens.length === 5 && index < 2) ? 'col-span-3' : 'col-span-2'
                }
              >
                <Link
                  to={to}
                  className="panel flex h-[104px] flex-col justify-between rounded-3xl p-3.5 transition active:scale-[0.96]"
                >
                  <Icon className="h-6 w-6 text-accent" strokeWidth={1.8} />
                  <span className="text-[15px] font-medium leading-tight">{label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
