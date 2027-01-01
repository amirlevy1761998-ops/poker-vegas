export const trophyCategories = [
  {
    id: 'single',
    title: 'מכות של ערב אחד',
    description: 'הרווח הנקי בערב בודד. בדרגות הרווח נספרת בכל משחק רק הגבוהה ביותר; "מלך המגרש" ניתן בנוסף.',
    trophies: [
      {
        id: 'pitchking',
        name: 'מלך המגרש',
        subtitle: 'הכי מרווח בערב',
        tier: 2,
        variant: 'crown',
        repeatable: true,
      },
      {
        id: 'thief',
        name: 'שודד האלפייה',
        subtitle: 'רווח 1,000–1,999 ₪ במשחק',
        tier: 1,
        repeatable: true,
      },
      {
        id: 'shark',
        name: 'כריש של הערב',
        subtitle: 'רווח 2,000–2,999 ₪ במשחק',
        tier: 2,
        repeatable: true,
      },
      {
        id: 'heist',
        name: 'שוד הבנק',
        subtitle: 'רווח 3,000–4,999 ₪ במשחק',
        tier: 3,
        repeatable: true,
      },
      {
        id: 'vegas',
        name: 'מלך וגאס',
        subtitle: 'רווח 5,000+ ₪ במשחק',
        tier: 4,
        repeatable: true,
      },
    ],
  },
  {
    id: 'streaks',
    title: 'רצפים והישגים מיוחדים',
    description: 'מומנטום, קליעה נקייה וקאמבקים — כל רצף נספר בנפרד.',
    trophies: [
      {
        id: 'hot',
        name: 'היד החמה',
        subtitle: '5 ניצחונות ברצף',
        tier: 2,
        repeatable: true,
      },
      {
        id: 'unbeaten',
        name: 'בלתי מנוצח',
        subtitle: '10 ניצחונות ברצף',
        tier: 4,
        variant: 'crown',
        repeatable: true,
      },
      {
        id: 'sniper',
        name: 'צלף בקליע אחד',
        subtitle: 'רווח 1,000+ ₪ מקנייה אחת בלבד',
        tier: 2,
        repeatable: true,
      },
      {
        id: 'comeback',
        name: 'קאמבק מהקבר',
        subtitle: 'ניצחון מיד אחרי 5+ הפסדים ברצף',
        tier: 2,
        repeatable: true,
      },
      {
        id: 'stable',
        name: 'סוחר יציב',
        subtitle: '3 חודשים רצופים ברווח',
        tier: 3,
        repeatable: true,
      },
    ],
  },
  {
    id: 'monthly',
    title: 'שליטה חודשית',
    description: 'הישגים שנמדדים על פני חודש קלנדרי שלם.',
    trophies: [
      {
        id: 'mvp',
        name: 'MVP חודשי',
        subtitle: 'השחקן המרווח של החודש',
        tier: 2,
        repeatable: true,
      },
      {
        id: 'blockbuster',
        name: 'חודש מהסרטים',
        subtitle: 'רווח 5,000+ ₪ בחודש אחד',
        tier: 3,
        repeatable: true,
      },
      {
        id: 'techsalary',
        name: 'משכורת הייטק',
        subtitle: 'רווח 10,000+ ₪ בחודש אחד',
        tier: 4,
        variant: 'platinum',
        repeatable: true,
      },
    ],
  },
  {
    id: 'alltime',
    title: 'היכל התהילה',
    description: 'אבני דרך במאזן המצטבר — כל אחת נפתחת פעם אחת בלבד.',
    trophies: [
      {
        id: 'fivek',
        name: 'מועדון ה-5K',
        subtitle: 'רווח מצטבר של 5,000+ ₪',
        tier: 1,
        repeatable: false,
      },
      {
        id: 'tenk',
        name: 'עשירייה פותחת',
        subtitle: 'רווח מצטבר של 10,000+ ₪',
        tier: 2,
        repeatable: false,
      },
      {
        id: 'banker',
        name: 'הבנק המרכזי',
        subtitle: 'רווח מצטבר של 20,000+ ₪',
        tier: 3,
        repeatable: false,
      },
      {
        id: 'godfather',
        name: 'הסנדק של השולחן',
        subtitle: 'רווח מצטבר של 30,000+ ₪',
        tier: 4,
        repeatable: false,
      },
    ],
  },
  {
    id: 'shame',
    title: 'ארון הבושה',
    description: 'תארים אדומים. לא גאווה גדולה, אבל בהחלט הישג.',
    trophies: [
      {
        id: 'nightbanker',
        name: 'הבנקאי',
        subtitle: 'הכי מופסד בערב',
        tier: 'negative',
        repeatable: true,
      },
      {
        id: 'freefall',
        name: 'נפילה חופשית',
        subtitle: '10 הפסדים ברצף',
        tier: 'negative',
        repeatable: true,
      },
      {
        id: 'sponsor',
        name: 'הספונסר של הערב',
        subtitle: 'הפסד של 2,000+ ₪ במשחק אחד',
        tier: 'negative',
        repeatable: true,
      },
      {
        id: 'rebuy',
        name: 'מכונת רי-בייז',
        subtitle: 'קנייה של 1,500+ ₪ במשחק והפסד',
        tier: 'negative',
        repeatable: true,
      },
    ],
  },
];

export const allTrophies = trophyCategories.flatMap((e) => e.trophies);

export const trophyById = Object.fromEntries(allTrophies.map((trophy) => [trophy.id, trophy]));

function isNextMonth(previous, next) {
  const [prevYear, prevMonth] = previous.split('-').map(Number);
  const [nextYear, nextMonth] = next.split('-').map(Number);
  return nextYear * 12 + nextMonth - (prevYear * 12 + prevMonth) === 1;
}

export function buildPlayerHistory({ results = [], buyins: buyIns = [], games = [] }) {
  const gamesById = new Map(games.map((game) => [game.id, game]));
  const buyInSums = new Map();
  for (const s of buyIns) {
    const a = `${s.player_id}|${s.game_id}`;
    const u = buyInSums.get(a) || {
      amount: 0,
      count: 0,
    };
    u.amount += s.amount || 0;
    u.count += 1;
    buyInSums.set(a, u);
  }
  const history = {};
  for (const s of results) {
    const a = buyInSums.get(`${s.player_id}|${s.game_id}`);
    const u = a ? a.amount : s.total_buyin || 0;
    const f = a ? a.count : 1;
    const d = Math.round(((s.cashout_amount || 0) - u) * 100) / 100;
    const h = gamesById.get(s.game_id);
    const y = h?.date || (s.created_date ? String(s.created_date).slice(0, 10) : '');
    history[s.player_id] || (history[s.player_id] = []);
    history[s.player_id].push({
      gameId: s.game_id,
      date: y,
      month: y ? y.slice(0, 7) : null,
      net: d,
      totalBuyin: u,
      buyinCount: f,
      finished: h?.status === 'finished',
    });
  }
  for (const s of Object.values(history)) s.sort((a, u) => a.date.localeCompare(u.date));
  return history;
}

export function computeAwards(history = {}) {
  const byTrophy = {};
  const byPlayer = {};
  const award = (a, u, f = 1) => {
    if (!f) return;
    const d =
      byTrophy[a] ||
      (byTrophy[a] = {
        total: 0,
        winners: {},
      });
    d.total += f;
    d.winners[u] = (d.winners[u] || 0) + f;
    const h = byPlayer[u] || (byPlayer[u] = {});
    h[a] = (h[a] || 0) + f;
  };
  const monthlyNets = {};
  for (const [a, u] of Object.entries(history)) {
    let f = 0;
    let d = 0;
    let h = 0;
    const y = {};
    for (const b of u) {
      f += b.net;
      b.month && (y[b.month] = (y[b.month] || 0) + b.net);
      b.net >= 5e3
        ? award('vegas', a)
        : b.net >= 3e3
          ? award('heist', a)
          : b.net >= 2e3
            ? award('shark', a)
            : b.net >= 1e3 && award('thief', a);
      b.net >= 1e3 && b.buyinCount <= 1 && award('sniper', a);
      b.net <= -2e3 && award('sponsor', a);
      b.totalBuyin >= 1500 && b.net < 0 && award('rebuy', a);
      b.net > 0
        ? (h >= 5 && award('comeback', a),
          (h = 0),
          (d += 1),
          d % 5 === 0 && award('hot', a),
          d % 10 === 0 && award('unbeaten', a))
        : b.net < 0
          ? ((d = 0), (h += 1), h % 10 === 0 && award('freefall', a))
          : ((d = 0), (h = 0));
    }
    monthlyNets[a] = y;
    f >= 3e4 && award('godfather', a);
    f >= 2e4 && award('banker', a);
    f >= 1e4 && award('tenk', a);
    f >= 5e3 && award('fivek', a);
    for (const b of Object.values(y)) {
      b >= 1e4 && award('techsalary', a);
      b >= 5e3 && award('blockbuster', a);
    }
    const g = Object.keys(y)
      .filter((b) => y[b] > 0)
      .sort();
    let S = 0;
    let v = null;
    for (const b of g) {
      v && isNextMonth(v, b) ? (S += 1) : (S = 1);
      S % 3 === 0 && award('stable', a);
      v = b;
    }
  }
  const resultsByGame = {};
  for (const [a, u] of Object.entries(history))
    for (const f of u)
      f.finished &&
        (resultsByGame[f.gameId] || (resultsByGame[f.gameId] = [])).push({
          pid: a,
          net: f.net,
        });
  for (const a of Object.values(resultsByGame)) {
    const u = Math.max(...a.map((d) => d.net));
    const f = Math.min(...a.map((d) => d.net));
    for (const { pid, net } of a) {
      u > 0 && net === u && award('pitchking', pid);
      f < 0 && net === f && award('nightbanker', pid);
    }
  }
  const netsByMonth = {};
  for (const [a, u] of Object.entries(monthlyNets))
    for (const [f, d] of Object.entries(u)) {
      netsByMonth[f] || (netsByMonth[f] = {});
      netsByMonth[f][a] = Math.round(d * 100) / 100;
    }
  for (const a of Object.values(netsByMonth)) {
    const u = Object.values(a);
    if (!u.length) continue;
    const f = Math.max(...u);
    if (!(f <= 0)) for (const [d, h] of Object.entries(a)) h === f && award('mvp', d);
  }
  return {
    byTrophy,
    byPlayer,
  };
}

export function countTiers(counts = {}) {
  const tiers = {
    bronze: 0,
    silver: 0,
    gold: 0,
    elite: 0,
    shame: 0,
  };
  for (const [n, r] of Object.entries(counts)) {
    const i = trophyById[n];
    !i ||
      !r ||
      (i.tier === 'negative'
        ? (tiers.shame += r)
        : i.tier === 4
          ? (tiers.elite += r)
          : i.tier === 3
            ? (tiers.gold += r)
            : i.tier === 2
              ? (tiers.silver += r)
              : (tiers.bronze += r));
  }
  tiers.quality = tiers.bronze + tiers.silver * 2 + tiers.gold * 4 + tiers.elite * 8 - tiers.shame;
  tiers.positive = tiers.bronze + tiers.silver + tiers.gold + tiers.elite;
  tiers.total = tiers.positive - tiers.shame;
  return tiers;
}

function percentile(values, value) {
  if (!values.length) return 0;
  const below = values.filter((i) => i < value).length;
  const equal = values.filter((i) => i === value).length;
  return (below + equal * 0.5) / values.length;
}

function hash(text = '') {
  let result = 0;
  for (let n = 0; n < text.length; n++) result = (result * 31 + text.charCodeAt(n)) % 1e5;
  return result;
}

const pick = (options, seed) => options[hash(seed) % options.length];

const ranks = [
  {
    title: 'ארון בהמתנה',
    tone: 'muted',
    minTotal: 0,
    minGames: 0,
    minScore: 0,
    line: 'עוד לא נכבש תואר — הערב הראשון יפתח את האוסף.',
  },
  {
    title: 'אספן מתחיל',
    tone: 'muted',
    minTotal: 1,
    minGames: 1,
    minScore: 0,
    line: 'תואר פה ותואר שם. נחמד, אבל זה עוד לא סיפור.',
  },
  {
    title: 'שם שמתחיל להדהד',
    tone: 'primary',
    minTotal: 2,
    minGames: 4,
    minScore: 0,
    line: 'משהו מתחיל להיבנות, אבל השולחן עוד לא ממש מפחד מהשם הזה.',
  },
  {
    title: 'שחקן מבוסס',
    tone: 'primary',
    minTotal: 4,
    minGames: 10,
    minScore: 0.45,
    line: 'נוכחות קבועה עם ארון שמצטבר יפה — לא אגדה, אבל שחקן שהשולחן מכיר.',
  },
  {
    title: 'שחקן היסטורי',
    tone: 'gold',
    minTotal: 8,
    minGames: 18,
    minScore: 0.62,
    line: 'אחד מהשמות שמגדירים את השולחן הזה, ולא שחקן אורח שמזדמן לערב.',
  },
  {
    title: 'אייקון של השולחן',
    tone: 'gold',
    minTotal: 12,
    minGames: 25,
    minScore: 0.75,
    line: 'לא עוד שחקן — מוסד מהלך, והארון שלו מדבר בעד עצמו.',
  },
  {
    title: 'אגדה חיה',
    tone: 'legend',
    minTotal: 18,
    minGames: 35,
    minScore: 0.86,
    line: 'המספרים שלו הם כבר לא סטטיסטיקה, הם פולקלור של השולחן.',
  },
  {
    title: 'מיתולוגיה מהלכת',
    tone: 'legend',
    minTotal: 25,
    minGames: 50,
    minScore: 0.93,
    line: 'ארון התארים שלו הוא מוזיאון, וכל השאר רק שואלים מה עוד נשאר.',
  },
];

const negativeRank = {
  title: 'במינוס',
  tone: 'muted',
  line: 'התארים האדומים אכלו את כל מה שנצבר בארון.',
};

const mostlyRedLines = [
  'אבל בוא נגיד את האמת: עם {n} תארים אדומים הארון הזה הוא יותר חדר מיון מהיכל תהילה.',
  '{n} תארים אדומים — זו כבר לא תקופה רעה, זו שיטה.',
  'הרוב כאן אדום. זה לא ארון תארים, זה תיק פלילי.',
  'עם {n} תארים אדומים אפשר למכור את הארון כשיעור פרטי באיך לא לשחק.',
  '{n} תארים אדומים על המדף — הארון הזה צריך אזעקה, לא מנורה.',
];

const manyRedLines = [
  '{n} תארים אדומים זה כבר יותר מדי בשביל לתלות את זה על "מזל רע".',
  'האדומים בארון כבר עברו את הכמות שאפשר להסביר במקריות.',
  '{n} תארים אדומים — הארון הזה יודע גם לארח את הבושה.',
];

const someRedLines = ['ועוד {n} תארים אדומים שמזכירים שגם כאן לא תמיד הולך.'];

export function rateCabinet(counts = {}, { peers = [], gamesPlayed = 0, seed = '' } = {}) {
  const tiers = countTiers(counts);
  const activePeers = peers
    .filter((peer) => (peer.gamesPlayed || 0) > 0)
    .map((peer) => ({
      ...countTiers(peer.counts),
      games: peer.gamesPlayed || 0,
    }));
  const hasEnoughPeers = activePeers.length >= 3;
  const qualityPercentile = hasEnoughPeers
    ? percentile(
        activePeers.map((peer) => peer.quality),
        tiers.quality,
      )
    : 0;
  const gamesPercentile = hasEnoughPeers
    ? percentile(
        activePeers.map((peer) => peer.games),
        gamesPlayed,
      )
    : 0;
  const efficiencyPercentile =
    hasEnoughPeers && gamesPlayed >= 8
      ? percentile(
          activePeers.filter((peer) => peer.games >= 8).map((peer) => peer.quality / peer.games),
          tiers.quality / gamesPlayed,
        )
      : 0;
  const score = hasEnoughPeers
    ? 0.45 * qualityPercentile + 0.35 * gamesPercentile + 0.2 * efficiencyPercentile
    : 0;
  const position = activePeers.filter((peer) => peer.quality > tiers.quality).length + 1;
  const earnedRank =
    [...ranks]
      .reverse()
      .find(
        (w) =>
          tiers.total >= w.minTotal &&
          gamesPlayed >= w.minGames &&
          (w.minScore === 0 || (hasEnoughPeers && score >= w.minScore)),
      ) || ranks[0];
  const rank = tiers.shame > 0 && tiers.total <= 0 ? negativeRank : earnedRank;
  const lines = [rank.line];
  if (tiers.positive + tiers.shame === 0)
    gamesPlayed >= 5 && lines.push(`אחרי ${gamesPlayed} משחקים הארון עדיין ריק — זה כבר הישג בפני עצמו.`);
  else if (
    (lines.push(
      hasEnoughPeers
        ? `מקום ${position} מתוך ${activePeers.length} בארון התארים, לאורך ${gamesPlayed} משחקים.`
        : `לאורך ${gamesPlayed} משחקים.`,
    ),
    tiers.elite > 0)
  ) {
    const w = tiers.elite === 1 ? 'תואר יוקרה אחד' : `${tiers.elite} תארי יוקרה`;
    lines.push(`עם ${w} בארון, זה כבר לא עניין של מזל.`);
  }
  const redShare = tiers.shame / (tiers.positive + tiers.shame || 1);
  let redLine = '';
  if (tiers.shame >= 3 && redShare >= 0.25) {
    const w = redShare > 0.5 ? mostlyRedLines : redShare >= 0.35 ? manyRedLines : someRedLines;
    redLine = pick(w, seed || String(tiers.shame)).replace('{n}', tiers.shame);
  }
  return {
    ...tiers,
    quality: tiers.quality,
    gamesPlayed,
    score,
    position,
    peerCount: activePeers.length,
    title: rank.title,
    tone: rank.tone,
    description: redLine ? `${lines.join(' ')} ${redLine}` : lines.join(' '),
  };
}
