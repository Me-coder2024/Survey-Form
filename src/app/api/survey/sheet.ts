import 'server-only';
import { JWT } from 'google-auth-library';
import { db } from '@/lib/db';
import { fields, type Answers } from '@/app/survey-form/questions';
export const columns = fields
  .map(([key]) => key)
  .filter((k) => !['name', 'phone', 'notes'].includes(k));
export async function sync(
  rows: { id: number; created_at: string; answers: Answers }[],
) {
  const sheet = process.env.SURVEY_SHEET_ID;
  if (!sheet || !rows.length) return;
  const client = new JWT({
    email: process.env.FIREBASE_CLIENT_EMAIL,
    key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
  const values = (a: Answers) =>
    columns.map((k) =>
      Array.isArray(a[k])
        ? a[k]
            .map((x) => (x === 'Other (please specify)' ? a[k + 'Other'] : x))
            .join(' | ')
        : a[k] || '',
    );
  await client.request({
    url:
      'https://sheets.googleapis.com/v4/spreadsheets/' +
      encodeURIComponent(sheet) +
      '/values:batchUpdate',
    method: 'POST',
    timeout: 8000,
    data: {
      valueInputOption: 'RAW',
      data: [
        {
          range: 'Responses!A1',
          values: [['ID', 'Submitted UTC', ...columns]],
        },
        ...rows.map((row) => ({
          range: 'Responses!A' + (row.id + 1),
          values: [[row.id, row.created_at, ...values(row.answers)]],
        })),
      ],
    },
  });
  const { error } = await db()
    .from('gaming_survey')
    .update({ synced: true })
    .in(
      'id',
      rows.map((r) => r.id),
    );
  if (error) throw Error('Sync status unavailable');
}
