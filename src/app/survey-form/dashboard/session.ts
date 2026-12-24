'use server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { db } from '@/lib/db';
const key = 'survey-admin';
async function allowed(token: string) {
  if (!token || typeof token !== 'string') return null;
  const identity = await verifyToken(token).catch(() => null);
  if (!identity?.email) return null;
  const { data, error } = await db()
    .from('survey_admins')
    .select('email,is_owner')
    .eq('email', identity.email.toLowerCase())
    .maybeSingle();
  if (error) throw Error('Could not verify admin access');
  return data as { email: string; is_owner: boolean } | null;
}
export async function authorized() {
  return allowed((await cookies()).get(key)?.value || '');
}
export async function signIn(token: string, ownerOnly = false) {
  const actor = await allowed(token);
  if (!actor || (ownerOnly && !actor.is_owner)) {
    await signOut();
    return false;
  }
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
