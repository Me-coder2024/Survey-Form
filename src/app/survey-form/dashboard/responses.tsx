'use client';
import { useState } from 'react';
import { cells, pu } from './metrics';
import type { Entry } from './data';
import { fields } from '../questions';
export default function Responses({ rows }: { rows: Entry[] }) {
  const [search, setSearch] = useState(''),
    [source, setSource] = useState('All'),
    [page, setPage] = useState(0);
  const matches = rows.filter(
    (r) =>
      (source === 'All' || (source === 'PU') === pu(r.answers)) &&
      (!search ||
        cells(r).join(' ').toLowerCase().includes(search.trim().toLowerCase())),
  );
  return (
    <article>
      <div className="tools">
        <input
          type="search"
          aria-label="Search responses"
          placeholder="Search names, games, cities or answers"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
        />
        <select
          aria-label="Audience"
          value={source}
          onChange={(e) => {
            setSource(e.target.value);
            setPage(0);
          }}
        >
          <option>All</option>
          <option>PU</option>
          <option>External</option>
        </select>
      </div>
      <p>
        {matches.length} of {rows.length} responses · Newest first · Times in
        India
      </p>
      {matches.slice(page * 20, page * 20 + 20).map((r) => (
        <details key={r.id}>
          <summary>
            <strong>{r.full_name}</strong> · {String(r.answers.city)} ·{' '}
            {pu(r.answers) ? 'PU' : 'External'}
            <small>
              #{r.id} ·{' '}
              {new Date(r.created_at).toLocaleString('en-IN', {
                timeZone: 'Asia/Kolkata',
              })}
            </small>
          </summary>
          <dl>
            {cells(r).map((value, i) => (
              <div key={i}>
                <dt>
                  {i + 1}. {fields[i][1]}
                </dt>
                <dd>{value || '—'}</dd>
              </div>
            ))}
          </dl>
        </details>
      ))}
      {!matches.length && (
        <p>
          {rows.length
            ? 'No matches. Try another search.'
            : 'New submissions will appear here.'}
        </p>
      )}
      {matches.length > 20 && (
        <footer>
          <button disabled={!page} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          Page {page + 1} of {Math.ceil(matches.length / 20)}
          <button
            disabled={(page + 1) * 20 >= matches.length}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </footer>
      )}
    </article>
  );
}
