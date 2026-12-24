import Gate from './gate';
import { authorized, signOut } from './session';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { sync } from '@/app/api/survey/sheet';
import { options, opted, type Answers } from '../questions';
async function retry() {
  'use server';
  if (!(await authorized())) notFound();
  const { data, error } = await db()
    .from('gaming_survey')
    .select('id,created_at,answers')
    .eq('synced', false)
    .order('id')
    .limit(100);
  if (error) throw error;
  await sync(data).catch(() => console.warn('Check survey sheet settings'));
}
export default async function Dashboard() {
  if (!(await authorized())) return <Gate />;
  const rows: Answers[] = [];
  let last = 0,
    pending = 0;
  while (true) {
    const { data, error } = await db()
      .from('gaming_survey')
      .select('id,answers,synced')
      .gt('id', last)
      .order('id')
      .limit(500);
    if (error) throw error;
    if (!data.length) break;
    for (const row of data) {
      rows.push(row.answers);
      last = row.id;
      if (!row.synced) pending++;
    }
  }
  const pu = (a: Answers) => a.status === options(1)[0];
  const n = rows.length,
    count = (f: (a: Answers) => boolean) => rows.filter(f).length;
  const p = count(pu),
    percent = (x: number) => (n ? ((100 * x) / n).toFixed(1) + '%' : '—');
  function bars(title: string, entries: [string, number][]) {
    return (
      <article>
        <h2>{title}</h2>
        {entries.map(([label, num]) => (
          <div key={label} className="bar">
            {label} <strong>{num}</strong>
            <div style={{ width: (100 * num) / (n || 1) + '%' }} />
          </div>
        ))}
      </article>
    );
  }
  function distribution(key: string) {
    const groups = new Map<string, number>();
    for (const a of rows) {
      const label = String(a[key] || 'Unspecified')
        .replace(/\s+/g, ' ')
        .toLowerCase();
      groups.set(label, (groups.get(label) || 0) + 1);
    }
    return [...groups].sort((a, b) => b[1] - a[1]);
  }
  const games = options(11).slice(0, -2);
  const hasCS = (a: Answers) =>
    /\b(?:cs\s*2|counter[ -]?strike\s*2)\b/i.test(String(a.lanOther || ''));
  return (
    <>
      <div className="tag">SURVEY 2027 / ADMIN</div>
      <h1>Gaming insights</h1>
      <form action={signOut}>
        <button>Sign out</button>
      </form>
      <div className="grid">
        {[
          ['Total responses', n],
          [
            'High interest · extremely + very',
            count((a) => options(10).slice(0, 2).includes(String(a.interest))),
          ],
          ['Parul University', p + ' · ' + percent(p)],
          ['External', n - p + ' · ' + percent(n - p)],
        ].map(([k, v]) => (
          <article key={k}>
            {k}
            <h2>{v}</h2>
          </article>
        ))}
      </div>
      {bars(
        'LAN demand',
        options(10).map((x) => [x, count((a) => a.interest === x)]),
      )}
      <article>
        <h2>LAN game interest</h2>
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Game</th>
                <th>PU Players</th>
                <th>External Players</th>
                <th>Total Interested</th>
              </tr>
            </thead>
            <tbody>
              {[...games, 'Counter-Strike 2', 'Other Games'].map((g) => {
                const group = rows.filter((a) =>
                  g === 'Counter-Strike 2'
                    ? hasCS(a)
                    : g === 'Other Games'
                      ? a.lanOther && !hasCS(a)
                      : a.lan?.includes(g),
                );
                const local = group.filter(pu).length;
                return (
                  <tr key={g}>
                    <td>{g}</td>
                    <td>{local}</td>
                    <td>{group.length - local}</td>
                    <td>{group.length}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </article>
      {bars('Community', [
        ['Complete teams', count((a) => a.team === options(12)[0])],
        ['Looking for teams', count((a) => a.team === options(12)[2])],
        ['Individual competitors', count((a) => a.team === options(12)[3])],
        [
          'Potential spectators',
          count(
            (a) =>
              a.roles.includes(options(15)[1]) || a.player === options(8)[4],
          ),
        ],
        ['Coordinators', count((a) => a.roles.includes(options(15)[4]))],
        ['Volunteers', count((a) => a.roles.includes(options(15)[5]))],
        ['Commentators', count((a) => a.roles.includes(options(15)[3]))],
        [
          'Willing to travel (any yes)',
          count((a) => String(a.travel).startsWith('Yes')),
        ],
        ['WhatsApp opt-ins', count(opted)],
      ])}
      {bars('Departments', distribution('department'))}
      {bars('Cities', distribution('city'))}
      {bars('Institutions', distribution('institution'))}
      <article>
        Spreadsheet ·{' '}
        {process.env.SURVEY_SHEET_ID ? pending + ' pending' : 'Not configured'}
        {process.env.SURVEY_SHEET_ID && pending > 0 && (
          <form action={retry}>
            <button>Retry up to 100 rows</button>
          </form>
        )}
      </article>
    </>
  );
}
