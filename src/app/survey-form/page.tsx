'use client';
import { signIn as startAdminSession } from './dashboard/session';
import LoginHelp from './login-help';
import { pendingLogin, login, signInError, openBrowser } from './login';
import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  ArrowUpRight,
  Gamepad2,
  CheckCircle2,
  Users,
  Monitor,
  UserRound,
} from 'lucide-react';
import {
  questionsFor,
  sections,
  section,
  required,
  multi,
  exclusive,
  other,
  validate,
  type Answers,
} from './questions';
export default function Survey() {
  const [step, go] = useState(-1),
    [user, setUser] = useState<User>(),
    [a, set] = useState<Answers>({}),
    [errors, report] = useState<Record<string, string>>({}),
    [busy, wait] = useState(false),
    [message, say] = useState('');
  function move(n: number) {
    go(n);
    report({});
    say('');
    window.scrollTo(0, 0);
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLElement>('.step-head h1')
        ?.focus({ preventScroll: true }),
    );
  }
  function change(k: string, v: string | string[]) {
    set({ ...a, [k]: v });
    report({ ...errors, [k.replace(/Other$/, '')]: '' });
  }
  useEffect(() => {
    const pending = pendingLogin();
    if (pending) void finishLogin(pending);
    const reset = (event: PageTransitionEvent) => {
      if (event.persisted) wait(false);
    };
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []);
  async function start() {
    const hint = openBrowser();
    if (hint) {
      say(hint);
      document.querySelector('.intro')?.scrollIntoView({ block: 'center' });
      return;
    }
    return finishLogin(login(step < 0));
  }
  async function finishLogin(result: ReturnType<typeof login>) {
    wait(true);
    try {
      say('');
      const account = await result;
      const token = await account.getIdToken();
      const owner = await startAdminSession(token, true);
      if (owner) {
        window.location.replace('/survey-form/dashboard');
        return;
      }
      setUser(account);
      move(step < 0 ? 0 : step);
    } catch (error) {
      say(signInError(error));
      if (step < 0)
        document.querySelector('.intro')?.scrollIntoView({ block: 'center' });
    } finally {
      wait(false);
    }
  }
  async function next() {
    const { errors } = validate(a, step);
    if (Object.keys(errors).length) {
      report(errors);
      requestAnimationFrame(() =>
        document
          .querySelector<HTMLElement>('.gs .invalid input,.gs .invalid select')
          ?.focus(),
      );
      return;
    }
    if (step < 3) return move(step + 1);
    wait(true);
    try {
      const res = await fetch('/api/survey', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + (await user!.getIdToken()),
        },
        body: JSON.stringify(validate(a).clean),
      });
      if (res.status === 401) return say('Please sign in again to submit.');
      if (!res.ok) throw Error();
      set({});
      move(4);
      setUser(undefined);
    } catch {
      say('Could not confirm submission. Please try again.');
    } finally {
      wait(false);
    }
  }
  const Icon = [UserRound, Gamepad2, Monitor, Users][step];
  function phone() {
    return (
      <input
        type="tel"
        aria-label="WhatsApp Number"
        autoComplete="tel"
        placeholder="+91 98765 43210"
        maxLength={30}
        value={a.phone || ''}
        onChange={(e) => change('phone', e.target.value)}
      />
    );
  }
  return (
    <>
      {step < 0 ? (
        <div className="landing">
          <section className="hero">
            <div className="intro">
              <svg viewBox="0 0 280 120" aria-hidden="true">
                <path
                  d="M-5 112 C99 114 62 20 31 36 S185 119 285 -8"
                  fill="none"
                  stroke="#ffaaf2"
                  strokeWidth="7"
                />
              </svg>
              <h1>Gaming Culture &amp; Esports Interest Survey 2027</h1>
              <p>
                Share your gaming preferences, competitive experiences and
                thoughts about in-person gaming.
              </p>
              <button disabled={busy} onClick={start}>
                <span>
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.23 1.05-3.72 1.05-2.86 0-5.29-1.93-6.16-4.53H2.16v2.84A11 11 0 0 0 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.1a6.61 6.61 0 0 1 0-4.2V7.06H2.16a11 11 0 0 0 0 9.88z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.37c1.62 0 3.07.56 4.21 1.65l3.15-3.15A10.58 10.58 0 0 0 12 1a11 11 0 0 0-9.84 6.06L5.84 9.9C6.71 7.3 9.14 5.37 12 5.37z"
                    />
                  </svg>
                  {busy ? 'Signing in…' : 'Continue with Google'}
                </span>
                <ArrowUpRight />
              </button>
              <LoginHelp busy={busy} message={message} />
            </div>
            <div
              className="photo"
              role="img"
              aria-label="A player wearing a headset at a gaming PC"
            />
          </section>
          <section className="base">
            <svg
              className="swirl"
              viewBox="0 0 340 510"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M350 20 C178 155 328 323 361 210 C392 90 194 46 156 256 S95 469 -8 518"
                stroke="#ff81dc"
                strokeWidth="18"
                fill="none"
              />
            </svg>
            <h2>
              Keep playing.
              <br />
              Keep growing.
            </h2>
            <div className="topics">
              <h3>Survey sections</h3>
              {['About you', 'Games', 'LAN interest', 'Community'].map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
            <div className="timing">
              <h3>2 minutes</h3>
              <Gamepad2 />
              <Monitor />
              <Users />
            </div>
            <div className="about">
              <h3>About the survey</h3>Help us understand the gaming culture and
              esports interests of students and the wider gaming community. Your
              responses will be used for research and community development
              purposes.
            </div>
            <div className="word">
              <Gamepad2 strokeWidth={2.2} />
              Survey
            </div>
            <aside>
              <ShieldCheck />
              <h2>Privacy</h2>Any Google account works. Your email is used for
              sign-in only and isn’t saved with your response.
              <button onClick={start} disabled={busy}>
                Sign in with Google <ArrowUpRight size={17} />
              </button>
            </aside>
          </section>
        </div>
      ) : step === 4 ? (
        <article>
          <CheckCircle2 color="#201c1e" />
          <h2>Thank you for sharing your gaming interests!</h2>
          <p>
            Your response has been successfully recorded. Your contribution will
            help us better understand gaming culture, competitive gaming
            preferences and the esports community.
          </p>
          <strong>Keep playing. Keep growing.</strong>
        </article>
      ) : (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy) void next();
          }}
        >
          <header className="step-head">
            <div className="tag">
              <Icon size={20} /> SURVEY 2027{' '}
              <span>Section {step + 1} of 4</span>
            </div>
            <h1 tabIndex={-1}>{sections[step]}</h1>
            <div className="track" aria-hidden="true">
              {sections.map((s, i) => (
                <i key={s} className={i <= step ? 'lit' : ''} />
              ))}
            </div>
          </header>
          {questionsFor(a).map(({ key: k, title, choices, i }, index) => {
            if (section(i) !== step) return null;
            const selected = a[k] || [],
              many = multi(i),
              error = errors[k];
            return (
              <fieldset
                disabled={busy}
                key={k}
                id={k}
                className={error ? 'invalid' : ''}
              >
                <legend>
                  <span>{String(index + 1).padStart(2, '0')}</span> {title}{' '}
                  {required(k) ? (
                    <small>Required</small>
                  ) : (
                    <small>Optional</small>
                  )}
                </legend>
                {i === 6 && (
                  <p>
                    Your number is private. Providing it does not sign you up
                    for updates. Include the country code outside India.
                  </p>
                )}
                {i === 10 && (
                  <p>
                    A LAN tournament is an in-person gaming competition where
                    players physically gather at a common venue to compete
                    against one another.
                  </p>
                )}
                {i === 7 && (
                  <p>LAN tournaments are in-person gaming competitions.</p>
                )}
                {many && <small>Select all that apply</small>}
                {i === 4 ? (
                  <select
                    required
                    aria-label={title}
                    value={a[k] || ''}
                    onChange={(e) => change(k, e.target.value)}
                  >
                    <option value="">Select year</option>
                    {choices!.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                ) : choices ? (
                  <div className={many ? 'grid' : ''}>
                    {choices.map((x) => (
                      <label key={x}>
                        <input
                          type={many ? 'checkbox' : 'radio'}
                          name={k}
                          required={!many && required(k)}
                          checked={many ? selected.includes(x) : selected === x}
                          onChange={(e) => {
                            const list = Array.isArray(selected)
                              ? selected
                              : [];
                            change(
                              k,
                              !many
                                ? x
                                : !e.target.checked
                                  ? list.filter((t) => t !== x)
                                  : exclusive.includes(x)
                                    ? [x]
                                    : [
                                        ...list.filter(
                                          (t) => !exclusive.includes(t),
                                        ),
                                        x,
                                      ],
                            );
                          }}
                        />
                        {x}
                      </label>
                    ))}
                  </div>
                ) : i === 6 ? (
                  phone()
                ) : i === 17 ? (
                  <textarea
                    aria-label={title}
                    maxLength={2000}
                    rows={5}
                    value={a[k] || ''}
                    onChange={(e) => change(k, e.target.value)}
                  />
                ) : (
                  <input
                    aria-label={title}
                    required={required(k)}
                    autoComplete={k === 'name' ? 'name' : undefined}
                    aria-invalid={!!error}
                    maxLength={120}
                    value={a[k] || ''}
                    onChange={(e) => change(k, e.target.value)}
                  />
                )}
                {many && selected.includes(other) && (
                  <input
                    aria-label="Please specify"
                    placeholder="Please specify"
                    maxLength={120}
                    value={a[k + 'Other'] || ''}
                    onChange={(e) => change(k + 'Other', e.target.value)}
                  />
                )}
                {choices && !many && !required(k) && a[k] && (
                  <button
                    type="button"
                    className="clear"
                    onClick={() => change(k, '')}
                  >
                    Clear selection
                  </button>
                )}
                {error && <div role="alert">{error}</div>}
              </fieldset>
            );
          })}
          <footer>
            {step > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => move(step - 1)}
              >
                <ArrowLeft /> Back
              </button>
            )}
            <button className="forward" disabled={busy}>
              {busy ? 'Saving…' : step === 3 ? 'Submit' : 'Next'} <ArrowRight />
            </button>
          </footer>
        </form>
      )}
      {step >= 0 && message && (
        <div role="alert">
          {message}
          {message.includes('again to submit') && (
            <button onClick={start}>Sign in</button>
          )}
        </div>
      )}
    </>
  );
}
