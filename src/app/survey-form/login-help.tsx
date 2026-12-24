'use client';
import { useEffect, useState } from 'react';
import { browserIssue } from './browser-check';
export default function LoginHelp({
  busy,
  message,
  admin = false,
}: {
  busy: boolean;
  message: string;
  admin?: boolean;
}) {
  const [warning, setWarning] = useState(''),
    [copied, setCopied] = useState(false),
    [link, setLink] = useState(''),
    [slow, setSlow] = useState(false);
  useEffect(() => {
    setLink(
      window.location.origin +
        (admin ? '/survey-form/dashboard' : '/survey-form'),
    );
    setWarning(browserIssue(navigator.userAgent, () => window.sessionStorage));
  }, [admin]);
  useEffect(() => {
    setSlow(false);
    if (!busy) return;
    const id = setTimeout(() => setSlow(true), 12000);
    return () => clearTimeout(id);
  }, [busy]);
  if (!message && !warning && !slow) return null;
  return (
    <div className="loginHelp">
      <div role="alert">
        {message || warning || 'Still waiting for Google sign-in.'}
      </div>
      <details open={!!warning || slow}>
        <summary>Stuck on “missing initial state”?</summary>
        <p>
          Close the error tab. Copy the link below and paste it into Safari or
          Chrome. Start sign-in again there and stay in that browser until it
          finishes.
        </p>
        <input
          readOnly
          value={link}
          onFocus={(e) => e.target.select()}
          aria-label="Original sign-in link"
        />
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              setCopied(true);
            } catch {
              document
                .querySelector<HTMLInputElement>('.loginHelp input')
                ?.select();
            }
          }}
        >
          {copied ? 'Link copied' : 'Copy link'}
        </button>
      </details>
    </div>
  );
}
