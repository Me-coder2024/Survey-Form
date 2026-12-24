import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';
import { readJsonBody, RequestBodyError } from '@/lib/request-body';
import { validate, type Answers } from '@/app/survey-form/questions';
import { sync } from './sheet';
export async function POST(req: Request) {
  const token = req.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  if (!token || !(await verifyToken(token).catch(() => null)))
    return new Response(null, { status: 401 });
  try {
    const body = await readJsonBody(req);
    if (!body || typeof body !== 'object' || Array.isArray(body))
      return new Response(null, { status: 400 });
    const { clean, errors } = validate(body as Answers);
    if (Object.keys(errors).length)
      return Response.json(errors, { status: 422 });
    const { name, phone, ...answers } = clean;
    const { data, error } = await db()
      .from('gaming_survey')
      .insert({ full_name: name, whatsapp: phone || null, answers })
      .select('id,created_at,answers')
      .single();
    if (error) throw error;
    await sync([data]).catch(() =>
      console.warn('Survey spreadsheet sync pending'),
    );
    return new Response(null, { status: 201 });
  } catch (e) {
    return new Response(null, {
      status: e instanceof RequestBodyError ? e.status : 503,
    });
  }
}
