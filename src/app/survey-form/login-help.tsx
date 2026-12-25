"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, X } from "lucide-react";
import "./browser-picker.css";
import { browserIssue, instagramIPhone, instagramIOS } from "./browser-check";
export default function LoginHelp({
  busy,
  message,
  admin = false,
}: {
  busy: boolean;
  message: string;
  admin?: boolean;
}) {
  const [picker, setPicker] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [instagram, setInstagram] = useState(false);
  const [warning, setWarning] = useState(""),
    [copied, setCopied] = useState(false),
    [link, setLink] = useState(""),
    [slow, setSlow] = useState(false);
  useEffect(() => {
    setPicker(instagramIPhone(navigator.userAgent));
    setInstagram(instagramIOS(navigator.userAgent));
    setLink(
      window.location.origin +
        (admin ? "/survey-form/dashboard" : "/survey-form"),
    );
    setWarning(browserIssue(() => window.sessionStorage));
  }, [admin]);
  useEffect(() => {
    setSlow(false);
    if (!busy) return;
    const id = setTimeout(() => setSlow(true), 12000);
    return () => clearTimeout(id);
  }, [busy]);
  useEffect(() => {
    if (picker)
      document.querySelector<HTMLDialogElement>("#browser-picker")?.showModal();
  }, [picker]);
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      const input =
        document.querySelector<HTMLInputElement>(".loginHelp input");
      if (input) {
        input.hidden = false;
        input.focus();
        input.select();
      }
    }
  }
  if (picker)
    return createPortal(
      <dialog
        id="browser-picker"
        className="loginHelp"
        aria-labelledby="picker-title"
      >
        <button
          type="button"
          className="picker-close"
          aria-label="Close"
          onClick={(e) => e.currentTarget.closest("dialog")?.close()}
        >
          <X size={20} />
        </button>
        <h2 id="picker-title">Continue in your browser</h2>
        <p>Open the survey in Safari or Chrome to sign in with Google.</p>
        {(["Safari", "Chrome"] as const).map((browser) => (
          <a
            key={browser}
            href={link.replace(
              /^https:/,
              browser === "Safari" ? "x-safari-https:" : "googlechromes:",
            )}
            onClick={() => setAttempted(true)}
          >
            Open in {browser} <ArrowUpRight size={21} />
          </a>
        ))}
        {attempted && (
          <p role="status">
            Still here? Try the other browser or copy the link and paste it into
            Safari.
          </p>
        )}
        <button type="button" onClick={copyLink}>
          {copied ? "Link copied" : "Copy link"}
        </button>
        <input hidden readOnly value={link} aria-label="Survey link" />
      </dialog>,
      document.body,
    );
  if (instagram)
    return (
      <div className="loginHelp">
        <div role="status">
          {message
            ? "Still in Instagram? "
            : "Google sign-in opens in Safari. "}
          Tap Instagram’s ⋯ menu and choose Open in external browser, then sign
          in there.
        </div>
        <button type="button" onClick={copyLink}>
          {copied ? "Link copied — paste in Safari" : "Copy link for Safari"}
        </button>
        <input
          hidden
          readOnly
          value={link}
          aria-label="Copy this link into Safari"
        />
      </div>
    );
  if (!message && !warning && !slow) return null;
  return (
    <div className="loginHelp">
      <div role="alert">
        {message || warning || "Still waiting for Google sign-in."}
      </div>
      <details open={!!warning || slow}>
        <summary>Open the link manually</summary>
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
        <button type="button" onClick={copyLink}>
          {copied ? "Link copied" : "Copy link"}
        </button>
      </details>
    </div>
  );
}
