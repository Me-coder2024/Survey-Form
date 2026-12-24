'use server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
const key = 'survey-admin';
async function allowed(token: string) {
  if (!token) return false;
  const identity = await verifyToken(token).catch(() => null);
  return (
    !!identity &&
    !!process.env.SURVEY_ADMIN_UIDS?.split(',').some(
      (uid) => uid.trim() === identity.uid,
    )
  );
}
export async function authorized() {
  return allowed((await cookies()).get(key)?.value || '');
}
export async function signIn(token: string) {
  if (!(await allowed(token))) return false;
  (await cookies()).set(key, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/survey-form/dashboard',
    maxAge: 3300,
  });
  return true;
}
export async function signOut() {
  (await cookies()).set(key, '', { path: '/survey-form/dashboard', maxAge: 0 });
}
