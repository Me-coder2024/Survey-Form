import {
  browserIssue,
  handoff,
  instagramIOS,
  instagramIPhone,
  safariAuthDomain,
} from "./browser-check";
import { initializeApp, getApps } from "firebase/app";
import {
  initializeAuth,
  inMemoryPersistence,
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
} from "firebase/auth";
// Run synchronously in the tap handler so the browser sees a user gesture.
export function openBrowser(admin = false) {
  if (instagramIPhone(navigator.userAgent)) {
    document.querySelector<HTMLDialogElement>("#browser-picker")?.showModal();
    return "Choose a browser to continue.";
  }
  const target = handoff(navigator.userAgent, location.origin, admin);
  if (!target) return "";
  try {
    if (instagramIOS(navigator.userAgent) || target.startsWith("intent:"))
      window.location.assign(target);
    else window.open(target, "_blank", "noopener,noreferrer");
  } catch {
    /* The host may reject external navigation. */
  }
  return "If the browser didn’t open, tap ⋯ at the top and choose Open in external browser. Then tap Continue with Google.";
}

function safariDomain() {
  return safariAuthDomain(
    navigator.userAgent,
    location.origin,
    process.env.NEXT_PUBLIC_SAFARI_AUTH_HOST,
  );
}
function authClient(safariHost?: string) {
  const app =
    getApps().find((a) => a.name === "survey") ||
    initializeApp(
      {
        apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
        authDomain: safariHost || process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
      },
      "survey",
    );
  return initializeAuth(app, {
    persistence: inMemoryPersistence,
    popupRedirectResolver: browserPopupRedirectResolver,
  });
}
const pendingKey = "survey-safari-return";
export function pendingLogin() {
  const host = safariDomain();
  if (
    !host ||
    browserIssue(() => sessionStorage) ||
    sessionStorage.getItem(pendingKey) !== location.pathname
  )
    return;
  sessionStorage.removeItem(pendingKey);
  return getRedirectResult(authClient(host)).then((result) => {
    if (!result)
      throw new BrowserError(
        "Sign-in did not finish. Tap the Google button to try again.",
      );
    return result.user;
  });
}
export async function login(allowRedirect = true) {
  if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY) throw Error();
  const issue = browserIssue(() => window.sessionStorage);
  if (issue) throw new BrowserError(issue);
  const host = safariDomain();
  const auth = authClient(host);
  if (host && allowRedirect) {
    sessionStorage.setItem(pendingKey, location.pathname);
    try {
      return await signInWithRedirect(auth, new GoogleAuthProvider());
    } catch (error) {
      sessionStorage.removeItem(pendingKey);
      throw error;
    }
  }
  const { user } = await signInWithPopup(auth, new GoogleAuthProvider());
  return user;
}

class BrowserError extends Error {}
export function signInError(error: unknown) {
  if (error instanceof BrowserError) return error.message;
  if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY)
    return "Google sign-in has not been configured yet.";
  const code =
    error && typeof error === "object" && "code" in error
      ? String(error.code)
      : "";
  switch (code) {
    case "auth/web-storage-unsupported":
    case "auth/missing-initial-state":
    case "auth/invalid-auth-event":
      return "Google sign-in lost its session. Restart from the original link in one browser.";
    case "auth/unauthorized-domain":
      return (
        "Firebase has not authorized " +
        window.location.hostname +
        " for Google sign-in."
      );
    case "auth/popup-blocked":
      return "Your browser blocked Google sign-in. Allow pop-ups for this site and try again.";
    case "auth/popup-closed-by-user":
      return "The Google window closed before sign-in finished. Try again in Chrome or Safari.";
    case "auth/cancelled-popup-request":
      return "Another sign-in was started. Please try again.";
    case "auth/network-request-failed":
      return "Could not reach Google. Check your connection and try again.";
    case "auth/operation-not-allowed":
      return "Google sign-in is disabled for this Firebase project.";
    default:
      return (
        "Google sign-in could not finish" +
        (/^auth\/[a-z-]+$/.test(code) ? " (" + code + ")" : "") +
        ". Try opening this page in Chrome or Safari."
      );
  }
}
