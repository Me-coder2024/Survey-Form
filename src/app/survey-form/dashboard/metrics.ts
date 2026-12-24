import {
  fields,
  questionsFor,
  options,
  opted,
  other,
  type Answers,
} from '../questions';
import type { Entry } from './data';
export const pu = (a: Answers) => a.status === options(1)[0];
export function cells(row: Entry) {
  const a: Answers = {
    ...row.answers,
    name: row.full_name || '',
    phone: row.whatsapp || '',
  };
  return fields.map(([k]) =>
    Array.isArray(a[k])
      ? a[k]
          .map((x) => (x === other ? String(a[k + 'Other'] || x) : x))
          .join(', ')
      : String(a[k] || ''),
  );
}
export function detailRows(row: Entry) {
  const values = cells(row);
  if (
    'consent' in row.answers ||
    'history' in row.answers ||
    'lan' in row.answers
  ) {
    return fields.map(([, title], i) => ({
      label:
        i + 1 + '. ' + (i === 7 ? 'Which games do you currently play?' : title),
      value: values[i],
    }));
  }
  return questionsFor(row.answers).map(({ title, i }, index) => ({
    label: index + 1 + '. ' + title,
    value: values[i],
  }));
}
export function metrics(entries: Entry[]) {
  const rows = entries.map((r) => r.answers);
  const n = rows.length,
    count = (test: (a: Answers) => boolean) => rows.filter(test).length;
  const p = count(pu);
  const stats: [string, number][] = [
    ['Total responses', n],
    ['Parul University', p],
    ['External', n - p],
    [
      'High LAN interest',
      count((a) => options(10).slice(0, 2).includes(String(a.interest))),
    ],
  ];
  const hasCS = (a: Answers) =>
    /\b(?:cs\s*2|counter[ -]?strike\s*2)\b/i.test(
      [a.gamesOther, a.lanOther].filter(Boolean).join(' '),
    );
  const games = [
    ...options(7).slice(0, -2),
    'Counter-Strike 2',
    'Other Games',
  ].map((g) => {
    const group = rows.filter((a) =>
      g === 'Counter-Strike 2'
        ? hasCS(a)
        : g === 'Other Games'
          ? (a.gamesOther || a.lanOther) && !hasCS(a)
          : a.games?.includes(g) || a.lan?.includes(g),
    );
    const local = group.filter(pu).length;
    return [g, local, group.length - local, group.length] as const;
  });
  function distribution(k: string) {
    const groups = new Map<string, number>();
    for (const a of rows) {
      const label = String(a[k] || 'Unspecified')
        .replace(/\s+/g, ' ')
        .toLowerCase();
      groups.set(label, (groups.get(label) || 0) + 1);
    }
    return [...groups].sort((a, b) => b[1] - a[1]);
  }
  function choices(i: number): [string, number][] {
    const k = fields[i][0];
    return options(i).map((x) => [
      x,
      count((a) => (Array.isArray(a[k]) ? a[k].includes(x) : a[k] === x)),
    ]);
  }
  const groups: Record<string, [string, number][]> = {
    'LAN demand': choices(10),
    'Community insights': [
      ['Complete teams', count((a) => a.team === options(12)[0])],
      ['Looking for teams', count((a) => a.team === options(12)[2])],
      ['Individual competitors', count((a) => a.team === options(12)[3])],
      [
        'Potential spectators',
        count(
          (a) =>
            a.roles?.includes(options(15)[1]) || a.player === options(8)[4],
        ),
      ],
      ['Coordinators', count((a) => a.roles?.includes(options(15)[4]))],
      ['Volunteers', count((a) => a.roles?.includes(options(15)[5]))],
      ['Commentators', count((a) => a.roles?.includes(options(15)[3]))],
      ['Willing to travel', count((a) => String(a.travel).startsWith('Yes'))],
      ...(rows.some((a) => 'consent' in a)
        ? [['Legacy WhatsApp opt-ins', count(opted)] as [string, number]]
        : []),
    ],
    'Game selections': choices(7),
    'Gamer profiles': choices(8),
    ...(rows.some((a) => 'history' in a)
      ? { 'Past tournament history': choices(9) }
      : {}),
    'Team status': choices(12),
    'Travel preferences': choices(13),
    Motivations: choices(14),
    'Community roles': choices(15),
    'Respondent types': choices(1),
    'Year of study': choices(4),
    Departments: distribution('department'),
    Cities: distribution('city'),
    Institutions: distribution('institution'),
  };
  return { stats, groups, games, n, p };
}
