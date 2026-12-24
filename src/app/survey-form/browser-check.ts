// Only use the current tab. Storage access can throw in restricted web views.
export function browserIssue(agent: string, getStorage: () => Storage) {
  if (
    /WhatsApp|FBAN|FBAV|Instagram|GSA\/|; wv\)|Line\//i.test(agent) ||
    (/iPhone|iPad|iPod/i.test(agent) &&
      /AppleWebKit/i.test(agent) &&
      !/Safari|CriOS|FxiOS|EdgiOS|OPiOS/i.test(agent))
  ) {
    return 'Open this link in Safari or Chrome before signing in. The browser inside this app may lose the Google sign-in session.';
  }
  try {
    const store = getStorage();
    const key = 'survey-check-' + Math.random();
    store.setItem(key, 'ok');
    const ok = store.getItem(key) === 'ok';
    store.removeItem(key);
    if (ok) return '';
  } catch {}
  return 'This browser cannot save the sign-in session. Open this link in a regular Safari or Chrome tab with site storage enabled.';
}
