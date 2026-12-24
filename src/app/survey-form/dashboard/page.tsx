import Gate from './gate';
import { authorized, signOut } from './session';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { sync } from '@/app/api/survey/sheet';
import { loadRows } from './data';
import { metrics } from './metrics';
import Responses from './responses';
import Access from './access';
import {
  ChartColumn,
  Users,
  KeyRound,
  LogOut,
  Download,
  Gamepad2,
} from 'lucide-react';
import './admin.css';
export const metadata = {
  title: 'Survey administration',
  robots: { index: false, follow: false },
};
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
export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const actor = await authorized();
  if (!actor) return <Gate />;
  const { tab } = await searchParams;
  const access = tab === 'access' && actor.is_owner,
    privateView = tab === 'responses';
  const rows = access ? [] : await loadRows(privateView);
  const { stats, groups, games, n, p } = metrics(rows);
  const percent = (v: number) => (n ? ((100 * v) / n).toFixed(1) + '%' : '—');
  const pending = rows.filter((r) => !r.synced).length;
  const admins = access
    ? await db()
        .from('survey_admins')
        .select('email')
        .eq('is_owner', false)
        .order('email')
    : null;
  const mode = privateView ? 'responses' : 'analytics';
  return (
    <div className="portal">
      <header>
        <div className="tag">
          <Gamepad2 /> SURVEY 2027
        </div>
        <div className="account">
          {actor.email} · {actor.is_owner ? 'Owner' : 'Admin'}
        </div>
        <form action={signOut}>
          <button>
            <LogOut size={16} /> Sign out
          </button>
        </form>
      </header>
      <nav>
        <a aria-current={!access && !privateView} href="?tab=analytics">
          <ChartColumn />
          Analytics
        </a>
        <a aria-current={privateView} href="?tab=responses">
          <Users />
          Responses
        </a>
        {actor.is_owner && (
          <a aria-current={access} href="?tab=access">
            <KeyRound />
            Admins
          </a>
        )}
      </nav>
      {access ? (
        admins?.error ? (
          <article>Could not load admins.</article>
        ) : (
          <Access emails={admins?.data?.map((r) => r.email) || []} />
        )
      ) : (
        <>
          <div className="toolrow">
            <h1>{privateView ? 'Responses' : 'Gaming insights'}</h1>
            <div className="downloads">
              {['PDF', 'Excel'].map((format) => (
                <a
                  key={format}
                  href={
                    '/survey-form/dashboard/export?mode=' +
                    mode +
                    '&format=' +
                    format
                  }
                  download
                >
                  <Download size={17} />
                  {format}
                </a>
              ))}
            </div>
          </div>
          {privateView ? (
            <>
              <p>
                Private · Exports include all responses and consented contact
                details, regardless of filters.
              </p>
              <Responses rows={rows.reverse()} />
            </>
          ) : (
            <>
              <p>
                Summary exports exclude names, phone numbers and individual
                responses.
              </p>
              <div className="tiles">
                {stats.map(([label, num], i) => (
                  <article key={label}>
                    {label}
                    <strong>{num}</strong>
                    <small>
                      {i === 0
                        ? 'All submissions'
                        : i === 3
                          ? 'Extremely + very interested'
                          : percent(num) + ' of responses'}
                    </small>
                  </article>
                ))}
              </div>
              <div className="panels">
                <article>
                  <h2>Audience</h2>
                  <div className="audience">
                    <div
                      className="ring"
                      style={{
                        background: n
                          ? 'conic-gradient(#201c1e ' +
                            percent(p) +
                            ', #ff9be9 0)'
                          : '#eee',
                      }}
                    >
                      <b>{n}</b>
                    </div>
                    <div>
                      ● Parul University · {percent(p)}
                      <br />
                      <span style={{ color: '#ce258e' }}>●</span> External ·{' '}
                      {percent(n - p)}
                    </div>
                  </div>
                </article>
                <article>
                  <h2>LAN game interest</h2>
                  <div style={{ overflowX: 'auto' }}>
                    <table>
                      <thead>
                        <tr>
                          <th>Game</th>
                          <th>PU</th>
                          <th>External</th>
                          <th>Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {games.map(([g, a, b, c]) => (
                          <tr key={g}>
                            <td>{g}</td>
                            <td>{a}</td>
                            <td>{b}</td>
                            <td>
                              <b>{c}</b>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </article>
                {Object.entries(groups).map(([title, items]) => (
                  <article key={title}>
                    <h2>{title}</h2>
                    {!items.length && <small>No responses yet</small>}
                    {items.map(([label, num]) => (
                      <div className="metric" key={label}>
                        <div>
                          {label}
                          <b>{num}</b>
                        </div>
                        <div>
                          <i style={{ width: percent(num) }} />
                        </div>
                      </div>
                    ))}
                  </article>
                ))}
              </div>
              <article>
                Google Sheets ·{' '}
                {process.env.SURVEY_SHEET_ID
                  ? pending + ' pending'
                  : 'Not configured'}
                {process.env.SURVEY_SHEET_ID && pending > 0 && (
                  <form action={retry}>
                    <button>Retry up to 100 rows</button>
                  </form>
                )}
              </article>
            </>
          )}
        </>
      )}
    </div>
  );
}
