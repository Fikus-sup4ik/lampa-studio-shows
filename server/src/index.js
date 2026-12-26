/* Рейтинг коміків для плагіна «Студії гумору».
 * GET  /ratings                         → { ratings: { id: { avg, count } } }
 * POST /rate { comic, device, score }   → { avg, count }   (score 1–5; повторна оцінка замінює попередню)
 * POST /rate { comic, device, score: 0 } → прибрати свою оцінку
 * Зберігаються лише комік, оцінка, випадковий код пристрою та час. IP не зберігається.
 */

// Мають збігатися з полем id у масиві COMICS плагіна
const COMICS = new Set([
  'mandziuk', 'shumko', 'koshovyi', 'kravets', 'tkach', 'bulitko', 'baidak', 'tymoshenko', 'prytula', 'danylko',
  'krutoholov', 'pikalov', 'soponaru', 'hevko', 'stadnytskyi', 'ivanytsia', 'hlushchenko', 'zadniprovskyi', 'zhohlo',
  'velykyi', 'kazanin', 'smoryhin', 'berezhok', 'hashenko', 'poplavska', 'zelenskyi',
  'zhydkov', 'lastochkin', 'astafieva', 'shchehel', 'kuran', 'damnytskyi', 'venedchuk',
  'berezhko', 'martyniuk', 'pinchuk', 'hunchenko', 'safarov', 'bohachenko', 'boiaryn', 'yaremii', 'kropyva', 'vyshynskyi',
  'zukhvala', 'redka', 'lipko', 'zahaikevych', 'shatailo', 'chyrkov', 'nikitiuk', 'pedan', 'yanovych', 'volkova',
  'pilat', 'kutsevalov', 'mishcheriakov', 'shcherban', 'korotkov', 'tiutiun', 'riznychok', 'senin', 'trandafilov', 'kochehura',
  'kachura', 'zhypetskyi', 'yanhulov', 'ozarkiv', 'stepanysko', 'kolomiiets', 'petrov', 'nemonezhyna', 'steniuk', 'yevchuk',
  'dziunko', 'fedorkova', 'danil', 'luzanov', 'vakhnych', 'nosov', 'pysmenko', 'zakharchenko', 'leshchenko', 'slavabu',
  'hil', 'pyevchuk', 'morozov', 'hatun', 'tsvilovskyi', 'tankovych', 'motruk', 'vikobroda', 'trembovetskyi', 'mashliatina',
  'myhal', 'bircha', 'liulenov', 'orudzhova', 'luzan', 'kukharchuk', 'hanin', 'shevchenko', 'fima', 'lykhovyda',
  'masliuk', 'melashenko', 'andriienko', 'krapov', 'pesyk', 'tunkevych', 'kravchuk', 'rozovyi', 'molochnyi', 'nelipa',
  'syvokho', 'andriienkov', 'deliiev', 'barskyi', 'buzko', 'postolenko', 'nabokov',
  'hres', 'khomenko', 'hromovyi', 'reva', 'hryshchuk', 'tylnyi', 'vladzio', 'serhiichuk',
  'polupan', 'marchenko', 'kravtsm', 'tkachenko', 'kolesnyk', 'zhornoklei', 'chubakha', 'svyrydiuk',
  'bilous', 'nerivnyi', 'maslov', 'kapishon', 'lopushanskyi', 'perunskyi', 'tymkiv', 'korolko',
  'shabalina', 'skoryk', 'terenchuk', 'holubiev', 'mikhiienko', 'borysov', 'svyshch', 'sereda',
  'stankevych', 'stepanenko', 'rybak', 'hordiienko', 'kubik', 'netremba', 'lebiha', 'bampersus',
  'antipov', 'levkun', 'tovstoles', 'nikitina', 'zhukovtsova', 'yevtushenko', 'korotka', 'martynets',
  'fatalov', 'koriavchenkov', 'kozak', 'klym',
]);

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400'
};

const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS, ...extra } });

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

    try {
      if (request.method === 'GET' && pathname === '/ratings') {
        const { results } = await env.DB.prepare('SELECT comic, AVG(score) AS avg, COUNT(*) AS count FROM votes GROUP BY comic').all();
        const ratings = {};
        for (const r of results) ratings[r.comic] = { avg: Math.round(r.avg * 100) / 100, count: r.count };
        return json({ ratings });
      }

      if (request.method === 'POST' && pathname === '/rate') {
        const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
        const { success } = await env.LIMIT.limit({ key: ip });
        if (!success) return json({ error: 'too_many' }, 429);

        const text = await request.text();
        if (text.length > 500) return json({ error: 'bad_request' }, 400);
        let body;
        try { body = JSON.parse(text); } catch { return json({ error: 'bad_request' }, 400); }
        const { comic, device, score } = body || {};
        if (!COMICS.has(comic) || typeof device !== 'string' || !/^[a-z0-9]{16,40}$/.test(device) || !Number.isInteger(score) || score < 0 || score > 5) {
          return json({ error: 'bad_request' }, 400);
        }

        const change = score
          ? env.DB.prepare('INSERT INTO votes (comic, device, score, updated) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (comic, device) DO UPDATE SET score = ?3, updated = ?4').bind(comic, device, score, Date.now())
          : env.DB.prepare('DELETE FROM votes WHERE comic = ?1 AND device = ?2').bind(comic, device);
        const res = await env.DB.batch([change, env.DB.prepare('SELECT AVG(score) AS avg, COUNT(*) AS count FROM votes WHERE comic = ?1').bind(comic)]);
        const r = res[1].results[0];
        return json({ avg: r.count ? Math.round(r.avg * 100) / 100 : 0, count: r.count });
      }

      return json({ error: 'not_found' }, 404);
    } catch (e) {
      console.error(e);
      return json({ error: 'server' }, 500);
    }
  }
};
