'use client';
import { useState } from 'react';
import { login, signInError } from '../login';
import { signIn } from './session';
export default function Gate() {
  const [message, set] = useState('');
  async function enter() {
    try {
      const user = await login();
      if (!(await signIn(await user.getIdToken())))
        set('This account does not have dashboard access.');
    } catch (error) {
      set(signInError(error));
    }
  }
  return (
    <article>
      <div className="tag">RESEARCH ADMIN</div>
      <h2>Survey dashboard</h2>
      <button onClick={enter}>Sign in with Google</button>
      {message && <p role="alert">{message}</p>}
    </article>
  );
}
