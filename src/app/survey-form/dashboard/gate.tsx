'use client';
import { useState } from 'react';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import LoginHelp from '../login-help';
import { login, signInError, openBrowser } from '../login';
import { signIn } from './session';
export default function Gate() {
  const [message, set] = useState(''),
    [busy, wait] = useState(false);
  async function enter() {
    const hint = openBrowser(true);
    if (hint) return set(hint);
    wait(true);
    set('');
    try {
      const user = await login();
      if (!(await signIn(await user.getIdToken())))
        set(
          'This Google account does not have admin access. Ask the owner to add your email.',
        );
    } catch (error) {
      set(signInError(error));
    } finally {
      wait(false);
    }
  }
  return (
    <article className="adminGate">
      <div className="tag">
        <ShieldCheck /> SURVEY 2027 / ADMIN
      </div>
      <h1>Survey dashboard</h1>
      <p>
        Sign in with an authorized Google account to review gaming insights and
        manage responses.
      </p>
      <button disabled={busy} onClick={enter}>
        {busy ? 'Signing in…' : 'Sign in with Google'}{' '}
        <ArrowUpRight size={19} />
      </button>
      <LoginHelp busy={busy} message={message} admin />
      <a href="/survey-form">Return to survey</a>
    </article>
  );
}
