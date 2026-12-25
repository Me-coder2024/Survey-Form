export function handoff(agent: string, origin: string, admin = false) {
  const embedded =
    /WhatsApp|FBAN|FBAV|Instagram|GSA\/|; wv\)|Line\//i.test(agent) ||
    (/iPhone|iPad|iPod/i.test(agent) &&
      /AppleWebKit/i.test(agent) &&
      !/Safari|CriOS|FxiOS|EdgiOS|OPiOS/i.test(agent));
  if (!embedded) return null;
  const url = new URL(
    admin ? '/survey-form/dashboard' : '/survey-form',
    origin,
  );
  if (url.protocol !== 'https:') return null;
  const target = url.host + url.pathname;
  if (/Android/i.test(agent))
    return (
      'intent://' +
      target +
      '#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end'
    );
  if (/iPhone|iPad|iPod|Macintosh/i.test(agent))
    return 'x-safari-https://' + target;
  return null;
}

export function browserIssue(getStorage: () => Storage) {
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
