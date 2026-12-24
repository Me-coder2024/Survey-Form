import 'server-only';
import { db } from '@/lib/db';
import type { Answers } from '../questions';
export type Entry = {
  id: number;
  created_at: string;
  answers: Answers;
  synced: boolean;
  full_name?: string;
  whatsapp?: string | null;
};
export async function loadRows(privateFields = false) {
  const rows: Entry[] = [];
  const client = db();
  let last = 0;
  while (true) {
    const { data, error } = await client
      .from('gaming_survey')
      .select(
        privateFields
          ? 'id,created_at,answers,synced,full_name,whatsapp'
          : 'id,created_at,answers,synced',
      )
      .gt('id', last)
      .order('id')
      .limit(500)
      .overrideTypes<Entry[], { merge: false }>();
    if (error) throw Error('Unable to load survey responses');
    if (!data.length) return rows;
    rows.push(...data);
    last = data[data.length - 1].id;
  }
}
