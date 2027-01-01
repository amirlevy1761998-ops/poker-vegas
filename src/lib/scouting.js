import { formatSigned } from './money.js';

const ROUND_TO = 50;

const roundTo = (value, step = ROUND_TO) => Math.round(value / step) * step;

const money = (value) => `₪${Math.abs(Math.round(value)).toLocaleString()}`;

const signedMoney = (value) => formatSigned(Math.round(value));

const percent = (value) => `${Math.round(value * 100)}%`;

function hash(text) {
  let result = 0;
  for (let n = 0; n < (text || '').length; n++) result = (result * 31 + text.charCodeAt(n)) | 0;
  return Math.abs(result);
}

const pick = (options, seed, salt) => options[hash(seed + '|' + salt) % options.length];

export function buildScouting(input) {
  if (input.totalGames < 10)
    return {
      eligible: false,
    };
  const {
    playerId,
    playerName,
    totalGames,
    gameHistory,
    perGameBuyins,
    activeWinStreak,
    activeLossStreak,
    longestWin,
    longestLoss,
    lifetimeNet,
    wins,
    biggestWin,
    biggestLoss,
    profitRank,
    totalRanked,
    recentMissed,
  } = input;
  const displayName = playerName || 'השחקן';
  const totalBuyins = perGameBuyins.reduce((sum, qe) => sum + (qe || 0), 0);
  const avgBuyin = totalGames > 0 ? Math.round(totalBuyins / totalGames) : 0;
  const highRoller = avgBuyin > 1e3;
  const nets = gameHistory.map((entry) => entry.net_profit || 0);
  const mean = lifetimeNet / totalGames;
  const variance = nets.length ? nets.reduce((sum, net) => sum + (net - mean) ** 2, 0) / nets.length : 0;
  const stddev = Math.sqrt(variance);
  const buyinBase = avgBuyin || 1;
  const buyinVariance = perGameBuyins.length
    ? perGameBuyins.reduce((sum, qe) => sum + (qe - buyinBase) ** 2, 0) / perGameBuyins.length
    : 0;
  const buyinVariation = Math.sqrt(buyinVariance) / buyinBase;
  const last5 = nets.slice(0, 5);
  const last5Avg = last5.length ? last5.reduce((sum, net) => sum + net, 0) / last5.length : mean;
  const last5Wins = last5.filter((net) => net > 0).length;
  const last5Losses = last5.filter((net) => net < 0).length;
  const winRate = totalGames > 0 ? wins / totalGames : 0;
  const bestWin = Math.max(biggestWin, 0);
  const worstLoss = Math.abs(Math.min(biggestLoss, 0));
  const stable = stddev < buyinBase * 0.7;
  const swingy = stddev > buyinBase * 1.3;
  const disciplined = buyinVariation < 0.25 && !highRoller;
  const chronicRebuyer = buyinVariation > 0.6 || highRoller;
  const closer = bestWin >= worstLoss * 1.3 && bestWin > 0;
  const collapses = worstLoss >= bestWin * 1.3 && worstLoss > 0;
  const highWinRate = winRate >= 0.55;
  const lowWinRate = winRate <= 0.35;
  let momentum = 'flat';
  mean > 0 && last5Avg > mean * 1.5
    ? (momentum = 'crush')
    : mean <= 0 && last5Avg > buyinBase * 0.3 && last5Avg > 0
      ? (momentum = 'revive')
      : last5Avg < 0 && lifetimeNet < 0
        ? (momentum = 'crash')
        : last5Avg < mean * 0.5 && (momentum = 'slump');
  let projection = 0.6 * last5Avg + 0.4 * mean;
  activeWinStreak >= 2 && (projection += Math.min(activeWinStreak, 4) * 50);
  activeLossStreak >= 2 && (projection -= Math.min(activeLossStreak, 4) * 75);
  highRoller && (projection -= 150);
  recentMissed >= 3 && (projection -= 100);
  const limit = Math.max(stddev * 1.5, Math.max(bestWin, worstLoss) * 0.75, 500);
  projection = Math.max(-limit, Math.min(limit, projection));
  const projectedNet = roundTo(projection);
  let archetype = {
    text: 'שומר על הקיים',
    tone: 'neutral',
  };
  recentMissed >= 3
    ? (archetype = {
        text: recentMissed >= 5 ? 'חוזר מהקפאה' : 'מסיר חלודה',
        tone: 'ice',
      })
    : highRoller
      ? (archetype = {
          text: 'מכונת רי-בייז',
          tone: 'amber',
        })
      : activeWinStreak >= 2 || (momentum === 'crush' && lifetimeNet > 0)
        ? (archetype = {
            text: lifetimeNet > 0 && profitRank > 0 && profitRank <= 3 ? 'הבנקאי של השולחן' : 'בכושר שיא',
            tone: 'fire',
          })
        : (activeLossStreak >= 2 || momentum === 'crash') &&
          (archetype = {
            text: lifetimeNet < 0 ? 'מועמד לתרומה' : 'במצב טילט',
            tone: 'tilt',
          });
  const deservesPraise =
    lifetimeNet > 0 &&
    (highWinRate || disciplined) &&
    momentum !== 'slump' &&
    momentum !== 'crash' &&
    !highRoller;
  const deservesRoast =
    highRoller || momentum === 'crash' || (lifetimeNet < 0 && activeLossStreak >= 2) || chronicRebuyer;
  const context = {
    seedStr: `${playerId}|${displayName}|${momentum}|${last5Wins}-${last5Losses}|${Math.round(lifetimeNet / 100)}|${avgBuyin}|${Math.round(winRate * 10)}|${recentMissed}`,
    name: displayName,
    momentum,
    last5Avg,
    mean,
    lifetimeNet,
    stddev,
    stable,
    swingy,
    disciplined,
    chronicRebuyer,
    closer,
    collapses,
    highWinRate,
    lowWinRate,
    winRate,
    highRoller,
    avgBuyin,
    activeWinStreak,
    activeLossStreak,
    longestWin,
    longestLoss,
    profitRank,
    totalRanked,
    recentMissed,
    projectedNet,
    deservesPraise,
    deservesRoast,
    last5Wins,
    last5Losses,
    biggestWin: bestWin,
    biggestLoss: worstLoss,
  };
  const sentences = [
    recentFormSentence(context),
    stabilitySentence(context),
    weaknessSentence(context),
    recentMissed >= 3 ? returnSentence(context) : streakSentence(context),
    forecastSentence(context),
  ];
  return {
    eligible: true,
    avgBuyin,
    highRoller,
    projectedNet,
    archetype,
    forecastText: sentences.join(`
`),
  };
}

function recentFormSentence(context) {
  const { name, last5Wins, last5Losses, last5Avg, mean, momentum, seedStr } = context;
  const record = `${last5Wins} ניצחונות מול ${last5Losses} הפסדים`;
  const openers = [
    `ב-5 המשחקים האחרונים ${name} אסף ${record}`,
    `בחמשת הערבים האחרונים ${name} סיים עם ${record}`,
    `המאזן העדכני של ${name}: ${record} בחמישה משחקים`,
    `במחזור האחרון של חמישה משחקים ${name} רשם ${record}`,
    `אם מסתכלים רק על חמשת המשחקים האחרונים, ${name} עם ${record}`,
    `בתקופה האחרונה ${name} צבר ${record}`,
  ];
  const comparisons = {
    crush: [
      ` — ממוצע של ${signedMoney(last5Avg)} לערב, זינוק אמיתי מעל ממוצע הקריירה (${signedMoney(mean)}).`,
      ` — ${signedMoney(last5Avg)} בממוצע לערב, קפיצת מדרגה של ממש מעל ${signedMoney(mean)} בקריירה.`,
      ` — ${signedMoney(last5Avg)} לערב בממוצע, רמה גבוהה בהרבה מממוצע הקריירה (${signedMoney(mean)}).`,
    ],
    revive: [
      ` — ממוצע של ${signedMoney(last5Avg)} לערב, סימן שהספינה מתיישרת מול ${signedMoney(mean)} בקריירה.`,
      ` — ${signedMoney(last5Avg)} לערב, התאוששות ברורה לעומת ממוצע הקריירה (${signedMoney(mean)}).`,
      ` — ${signedMoney(last5Avg)} בממוצע לערב, חזרה לעצמו מול ${signedMoney(mean)} בקריירה.`,
    ],
    slump: [
      ` — ממוצע של ${signedMoney(last5Avg)} לערב, צניחה מתחת לרמת הקריירה (${signedMoney(mean)}).`,
      ` — ${signedMoney(last5Avg)} לערב בלבד, ירידה חדה מול ${signedMoney(mean)} בקריירה.`,
      ` — ${signedMoney(last5Avg)} בממוצע לערב, רחוק מהממוצע הקבוע שלו (${signedMoney(mean)}).`,
    ],
    crash: [
      ` — ממוצע של ${signedMoney(last5Avg)} לערב, המשך ישיר למגמת ההפסדים מול ${signedMoney(mean)} בקריירה.`,
      ` — ${signedMoney(last5Avg)} לערב, בור שהולך ומעמיק לעומת ${signedMoney(mean)} בקריירה.`,
      ` — ${signedMoney(last5Avg)} בממוצע לערב, סחרחורת שלילית מול ממוצע קריירה של ${signedMoney(mean)}.`,
    ],
    flat: [
      ` — ממוצע של ${signedMoney(last5Avg)} לערב, פחות או יותר באותו קו של הקריירה (${signedMoney(mean)}).`,
      ` — ${signedMoney(last5Avg)} לערב, יציב סביב ממוצע הקריירה (${signedMoney(mean)}).`,
      ` — ${signedMoney(last5Avg)} בממוצע לערב, קרוב מאוד ל-${signedMoney(mean)} בקריירה.`,
    ],
  };
  const closers = {
    crush: ['השולחן כבר מתחיל לפחד ממנו.', 'הקלפים פשוט זורמים אליו.', 'זה כבר לא מזל — זה כושר.'],
    revive: ['המגמה מתהפכת.', 'יש סימני חיים אמיתיים.', 'המזל חוזר לבקר.'],
    slump: ['משהו בקלפים לא מסתדר.', 'התקופה הזו בהחלט מאתגרת.', 'השולחן פחות סלחן אליו לאחרונה.'],
    crash: ['המצב דורש עצירה.', 'זה כבר דפוס מדאיג.', 'הבור הזה הולך וגדל.'],
    flat: ['', '', ''],
  };
  const comparison = pick(comparisons[momentum] || comparisons.flat, seedStr, 's1t');
  const closer = pick(closers[momentum] || closers.flat, seedStr, 's1f');
  return pick(openers, seedStr, 's1o') + comparison + (closer ? ' ' + closer : '');
}

function stabilitySentence(context) {
  const {
    name,
    stddev,
    winRate,
    stable,
    swingy,
    disciplined,
    highWinRate,
    closer,
    lifetimeNet,
    biggestWin,
    deservesPraise,
    deservesRoast,
    seedStr,
  } = context;
  const stabilityLabel = stable ? 'יציבות גבוהה' : swingy ? 'תנודתיות גבוהה' : 'יציבות בינונית';
  const openers = [
    `מבחינת יציבות, הסטייה הממוצעת שלו עומדת על ${money(stddev)} (${stabilityLabel}), עם ${percent(winRate)} ניצחונות`,
    `הפרופיל שלו ${stabilityLabel}: סטייה של ${money(stddev)} ואחוז ניצחונות של ${percent(winRate)}`,
    `כשמודדים יציבות, ${name} מציג סטייה של ${money(stddev)} (${stabilityLabel}) ו-${percent(winRate)} ניצחונות`,
    `היציבות שלו מדברת בעד עצמה — סטייה של ${money(stddev)} (${stabilityLabel}), לצד ${percent(winRate)} ניצחונות`,
    `המספרים על היציבות: סטייה של ${money(stddev)} (${stabilityLabel}), ו-${percent(winRate)} ניצחונות`,
    `מבחינת עקביות, ${name} על סטייה של ${money(stddev)} (${stabilityLabel}) ו-${percent(winRate)} ניצחונות`,
  ];
  let endings;
  deservesPraise
    ? (endings = highWinRate
        ? [
            ' — שחקן שמנצח רוב הערבים, יתרון אמיתי על השולחן.',
            ' — אחוז ניצחונות כזה הופך אותו לשחקן שכולם חוששים ממנו.',
            ' — הוא מנצח יותר משהוא מפסיד, וזה כל הסיפור.',
          ]
        : disciplined
          ? [
              ' — הקניות שלו מדויקות וקבועות, בלי רי-בייז מיותרים.',
              ' — משמעת קניות נדירה, וזה מה שמחזיק אותו ברווח.',
              ' — הוא לא זורק כסף על רי-בייז, וזה משתלם.',
            ]
          : closer
            ? [
                ` — ויכולת הסגירה בולטת: הזכייה הגדולה שלו הגיעה ל-${money(biggestWin)}.`,
                ` — כשהוא מתחמם, הוא סוגר בענק (שיא של ${money(biggestWin)}).`,
                ` — הוא יודע לנצח גדול — שיא של ${money(biggestWin)} בערב אחד.`,
              ]
            : [
                ` — מאזן כולל חיובי (${signedMoney(lifetimeNet)}), סימן לשחקן רווחי לאורך זמן.`,
                ` — הוא ברווח מצטבר (${signedMoney(lifetimeNet)}), וזה לא קורה במקרה.`,
                ` — המאזן הכולל חיובי (${signedMoney(lifetimeNet)}), הוכחה לעקביות.`,
              ])
    : deservesRoast
      ? (endings = swingy
          ? [
              ' — אבל התנודתיות הזו לא מתורגמת לרווח, אלא לרכבת הרים של עליות וצניחות.',
              ' — אלא שהתנודות החדות האלה נגמרות יותר מדי פעמים בצד השלילי.',
              ' — אבל היציבות חסרה: ערב גדול ואז נפילה חופשית.',
            ]
          : [
              ' — אלא שהיציבות הזו לא מלווה בתוצאות חיוביות לאורך זמן.',
              ' — אבל עקביות בלי רווח היא רק דרך ארוכה יותר להפסד.',
              ' — והבעיה: היציבות לא מתרגמת לכסף בקופה.',
            ])
      : closer
        ? (endings = [
            ` — עם נטייה לסגור חזק (זכייה שיא של ${money(biggestWin)}).`,
            ` — ויש לו רגעי שיא מרשימים, כמו ${money(biggestWin)} בערב אחד.`,
            ` — כשהוא תופס יום טוב, הוא מגיע ל-${money(biggestWin)}.`,
          ])
        : disciplined
          ? (endings = [
              ' — עם משמעת קניות סבירה.',
              ' — והוא שומר על קניות מאופקות.',
              ' — בלי יותר מדי רי-בייז מיותרים.',
            ])
          : (endings = [
              ' — פרופיל מאוזן, בלי קיצוניות לכאן או לכאן.',
              ' — שחקן שקול, בלי דגלים אדומים בולטים.',
              ' — תמונה יציבה יחסית, בלי הפתעות גדולות.',
            ]);
  return pick(openers, seedStr, 's2o') + pick(endings, seedStr, 's2t');
}

function weaknessSentence(context) {
  const {
    name,
    highRoller,
    avgBuyin,
    chronicRebuyer,
    collapses,
    activeLossStreak,
    lowWinRate,
    winRate,
    biggestWin,
    biggestLoss,
    seedStr,
  } = context;
  return highRoller
    ? pick(
        [
          `הבעיה הבולטת היא הקניות: ממוצע של ₪${avgBuyin.toLocaleString()} למשחק, מעל 1,000 שקל — סימן לרי-בייז אינטנסיבי שמממן את השולחן כולו.`,
          `והפיל שבחדר הוא ממוצע הקניות של ${name} — ₪${avgBuyin.toLocaleString()} למשחק. סכום כזה בכל ערב הוא לא אסטרטגיה, אלא דליקה כלכלית מתמשכת.`,
          `אי אפשר להתעלם מממוצע הקניות: ₪${avgBuyin.toLocaleString()} למשחק. רי-בייז בתדירות כזו פשוט מעביר את הכסף שלו לכיסים של אחרים.`,
          `החולשה המרכזית היא הכיס הפתוח — ${name} קונה בממוצע ב-₪${avgBuyin.toLocaleString()} לערב, וזה יותר מדי בשביל להישאר ברווח.`,
        ],
        seedStr,
        's3hr',
      )
    : chronicRebuyer
      ? pick(
          [
            `החולשה המרכזית היא משמעת הקניות — נפח הקניות של ${name} משתנה בצורה חריגה בין משחקים, סימן למי שמתקשה להישאר בקנייה אחת.`,
            `פה בולטת בעיית רי-בייז: כשהמזל הופך, ${name} שולח שוב יד לארנק, וזה עולה לו ביוקר לאורך זמן.`,
            'הצד החלש הוא השליטה העצמית בקניות — הוא לא מסתפק בקנייה אחת, והתוצאות מראות שזה לא משתלם.',
          ],
          seedStr,
          's3cr',
        )
      : collapses
        ? pick(
            [
              `החולשה הכואבת היא היכולת להפסיד גדול: ההפסד השיא של ${name} (${money(biggestLoss)}) גדול משמעותית מהזכייה השיא (${money(biggestWin)}).`,
              `בולטת אצל ${name} נטייה לקרוס כשהלחץ עולה — ההפסד הגרוע ביותר (${money(biggestLoss)}) מאפיל על הזכייה הגדולה (${money(biggestWin)}).`,
              `הצד השלילי הוא חוסר שליטה במורד: הפסד שיא של ${money(biggestLoss)} מול זכייה שיא של ${money(biggestWin)} בלבד.`,
            ],
            seedStr,
            's3col',
          )
        : activeLossStreak >= 2
          ? pick(
              [
                `ובכלל, ל${name} יש רצף הפסדים פעיל של ${activeLossStreak} משחקים — סימן לתקופה לא יציבה שדורשת עצירה.`,
                `מעל הכול מרחף רצף של ${activeLossStreak} הפסדים ברצף, שמוסיף לחץ ומזמין עוד טעויות.`,
                `החולשה הנוכחית היא רצף של ${activeLossStreak} הפסדים — וכל משחק רע כזה מוסיף לניסיונות החזרה היקרים.`,
              ],
              seedStr,
              's3ls',
            )
          : lowWinRate
            ? pick(
                [
                  `החולשה המובנית היא אחוז הניצחונות הנמוך — רק ${percent(winRate)} מהערבים של ${name} מסתיימים ברווח.`,
                  `המספרים חושפים בעיה: ${percent(winRate)} ניצחונות בלבד, כלומר רוב הערבים נגמרים בהפסד.`,
                  `הבעיה המרכזית היא עקביות — ${percent(winRate)} ניצחונות זה מעט מדי כדי לבנות מאזן חיובי.`,
                ],
                seedStr,
                's3lw',
              )
            : pick(
                [
                  `למרבה המזל, אין חולשה דרמטית אחת — הפרופיל של ${name} מאוזן למדי.`,
                  'אין כאן דגל אדום בולט — שחקן סביר בלי נקודת שבירה חריפה.',
                  `באופן מפתיע לטובה, לא מזדקרת אצל ${name} חולשה חמורה במיוחד.`,
                ],
                seedStr,
                's3ok',
              );
}

function returnSentence(context) {
  const { name, recentMissed, avgBuyin, seedStr } = context;
  return pick(
    [
      `אבל שימו לב: ${name} לא שיחק ${recentMissed} משחקים רצופים, וחזרה כזו לשולחן כמעט תמיד עולה בחלודה — סביר שממוצע הקניות (₪${avgBuyin.toLocaleString()}) יקפוץ בערב החזרה.`,
      `עוד גורם משמעותי: היעדרות של ${recentMissed} משחקים. אחרי הפסקה כזו ${name} חוזר עם חלודה ועודף אנרגיה, ולעיתים קרובות זה מתורגם לקניות אגרסיביות.`,
      `ואל תשכחו שהוא חזר אחרי ${recentMissed} משחקים בחוץ — חלודה בערב החזרה כמעט מובטחת, במיוחד סביב הקניות.`,
    ],
    seedStr,
    's4r',
  );
}

function streakSentence(context) {
  const {
    name,
    activeWinStreak,
    activeLossStreak,
    longestWin,
    longestLoss,
    profitRank,
    totalRanked,
    seedStr,
  } = context;
  const streakText =
    activeWinStreak >= 2
      ? `רצף ניצחונות פעיל של ${activeWinStreak} משחקים (שיא אישי: ${longestWin})`
      : activeLossStreak >= 2
        ? `רצף הפסדים פעיל של ${activeLossStreak} משחקים (מול שיא שלילי של ${longestLoss})`
        : 'אין לו כרגע רצף פעיל לכאן או לכאן';
  const rankText =
    profitRank > 0 && totalRanked > 0
      ? `, והוא מדורג במקום ${profitRank} מתוך ${totalRanked} בטבלת הרווחים`
      : '';
  return pick(
    [
      `נכון לעכשיו יש ל${name} ${streakText}${rankText}.`,
      `בתמונה הרחבה: ${streakText}${rankText}.`,
      `מבחינת מומנטום — ${streakText}${rankText}.`,
    ],
    seedStr,
    's4s',
  );
}

function forecastSentence(context) {
  const { name, projectedNet, deservesPraise, highRoller, recentMissed, seedStr } = context;
  if (projectedNet > 0) {
    const a = deservesPraise
      ? [
          `בשורה התחתונה, לאור היכולת והמשמעת שלו, התחזית למשחק הבא של ${name} היא ${signedMoney(projectedNet)} — רווח צפוי אם ימשיך באותו קו.`,
          `אם ${name} ישמור על הרמה הזו, הוא צפוי לסיים את המשחק הבא באזור ${signedMoney(projectedNet)}.`,
          `התחזית הכלכלית למשחק הבא: ${signedMoney(projectedNet)} — תוצאה הגיונית לשחקן בכושר טוב.`,
        ]
      : [
          `למרות הנתונים המעורבים, התחזית למשחק הבא של ${name} היא ${signedMoney(projectedNet)} — בתנאי שישמור על ראש קר.`,
          `התחזית למשחק הבא: ${signedMoney(projectedNet)}, תוצאה שתלויה ביכולת של ${name} להימנע מטעויות יקרות.`,
          `בשורה התחתונה, ${name} צפוי ל-${signedMoney(projectedNet)} במשחק הבא, אם יצליח להוציא ערב נקי.`,
        ];
    return pick(a, seedStr, 's5pos');
  }
  if (projectedNet < 0) {
    const a = highRoller
      ? [
          `בשורה התחתונה, לאור ממוצע הקניות המופרז, התחזית למשחק הבא של ${name} היא ${signedMoney(projectedNet)} — וכל עוד הקניות נשארות גבוהות, הכסף ימשיך לזלוג.`,
          `התחזית למשחק הבא: ${signedMoney(projectedNet)}. בלי לקצץ את הקניות, ההפסד הצפוי הזה כמעט בלתי נמנע.`,
          `המסקנה הכואבת: ${signedMoney(projectedNet)} צפוי ל${name} במשחק הבא, ישירות בגלל חוסר המשמעת בקניות.`,
        ]
      : recentMissed >= 3
        ? [
            `בהתחשב בחלודה ובהפסקה הארוכה, ${name} צפוי ל-${signedMoney(projectedNet)} במשחק הבא — מחיר צפוי של חזרה לא רגועה.`,
            `התחזית למשחק הבא: ${signedMoney(projectedNet)}, בעיקר בגלל שהחזרה אחרי היעדרות ארוכה אף פעם לא זולה.`,
            `המסקנה: ${signedMoney(projectedNet)} צפוי, וזה המחיר של לחזור לשולחן אחרי יותר מדי זמן בחוץ.`,
          ]
        : [
            `בשורה התחתונה, בהתחשב בחולשות שעלו כאן, התחזית למשחק הבא של ${name} היא ${signedMoney(projectedNet)} — כדאי שיחשוב על שינוי כיוון.`,
            `התחזית למשחק הבא: ${signedMoney(projectedNet)}. אם ${name} לא יטפל בנקודות התורפה, המגמה השלילית תימשך.`,
            `המסקנה הכלכלית: ${signedMoney(projectedNet)} צפוי ל${name}, תוצאה שמשקפת את הנתונים הפחות מחמיאים.`,
          ];
    return pick(a, seedStr, 's5neg');
  }
  return pick(
    [
      `התחזית למשחק הבא של ${name} מאוזנת — ${signedMoney(projectedNet)} בקירוב. התוצאה תיקבע בעיקר לפי ראש קר ומשמעת.`,
      `בשורה התחתונה: ${signedMoney(projectedNet)} צפוי ל${name} במשחק הבא, ערב שקול שיתרגם לפי ההחלטות בשולחן.`,
      `התחזית הכלכלית: ${signedMoney(projectedNet)} — משחק שייקבע פחות במזל ויותר בשליטה עצמית.`,
    ],
    seedStr,
    's5neu',
  );
}
