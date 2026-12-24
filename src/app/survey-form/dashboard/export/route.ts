import { authorized } from '../session';
import { loadRows } from '../data';
import { excel, pdf } from './report';
export async function GET(request: Request) {
  if (!(await authorized()))
    return new Response('Sign in to the dashboard to download this report.', {
      status: 403,
    });
  const params = new URL(request.url).searchParams,
    mode = params.get('mode'),
    format = params.get('format');
  if (
    !['responses', 'analytics'].includes(mode || '') ||
    !['PDF', 'Excel'].includes(format || '')
  )
    return new Response(null, { status: 400 });
  const personal = mode === 'responses',
    isPDF = format === 'PDF';
  const rows = await loadRows(personal);
  const body = await (isPDF ? pdf : excel)(rows, personal);
  return new Response(body, {
    headers: {
      'Cache-Control': 'private, no-store',
      'Content-Type': isPDF
        ? 'application/pdf'
        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition':
        'attachment; filename="survey-' +
        mode +
        '-' +
        new Date().toISOString().slice(0, 10) +
        (isPDF ? '.pdf' : '.xlsx') +
        '"',
    },
  });
}
