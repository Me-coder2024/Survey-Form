'use server';
import { revalidatePath } from 'next/cache';
import { authorized } from './session';
import { db } from '@/lib/db';
export async function manage(_: string, input: FormData) {
  const actor = await authorized();
  if (!actor?.is_owner) return 'Only the owner can change access.';
  const remove = input.has('remove');
  const email = String(input.get(remove ? 'remove' : 'email') || '')
    .trim()
    .toLowerCase();
  if (
    email.length > 254 ||
    !/^\S+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.split('@').length !== 2
  )
    return 'Enter a valid Google account email.';
  if (email === actor.email) return 'The owner always has access.';
  const table = db().from('survey_admins');
  const { error } = remove
    ? await table.delete().eq('email', email).eq('is_owner', false)
    : await table.insert({ email });
  if (error)
    return error.code === '23505'
      ? 'Already an admin.'
      : 'Unable to update access.';
  revalidatePath('/survey-form/dashboard');
  return remove
    ? 'Access removed.'
    : 'Access granted. The admin can now sign in with Google.';
}
