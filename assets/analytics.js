/* Basic consent mode: no Google script or measurement request before opt-in. */
(() => {
  'use strict';
  const ID = 'G-2D1XMYHG8D';
  const KEY = 'jhi-analytics-consent-v1';
  const TTL = 180 * 24 * 60 * 60 * 1000;
  const en = document.documentElement.lang === 'en';
  let started = false;
  let choice = null;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && Date.now() - saved.at < TTL && ['granted', 'denied'].includes(saved.value)) choice = saved.value;
  } catch (_) { /* Storage may be disabled. Ask on each page in that case. */ }
  function start() {
    if (started || choice !== 'granted') return;
    if (!['balatonjohelyindex.hu', 'www.balatonjohelyindex.hu'].includes(location.hostname)) return;
    started = true;
    window['ga-disable-' + ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
    window.gtag('consent', 'update', {analytics_storage:'granted'});
    window.gtag('js', new Date());
    window.gtag('config', ID, {allow_google_signals:false, allow_ad_personalization_signals:false, cookie_expires:15552000, cookie_update:false});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(script);
  }
  function clearCookies() {
    for (const item of document.cookie.split(';')) {
      const name = item.split('=')[0].trim();
      if (!/^_ga(?:_|$)/.test(name)) continue;
      for (const domain of ['', location.hostname, '.' + location.hostname, '.balatonjohelyindex.hu']) {
        document.cookie = name + '=; Max-Age=0; Path=/; SameSite=Lax' + (domain ? '; Domain=' + domain : '');
      }
    }
  }
  function init() {
    const panel = document.createElement('section');
    panel.className = 'analytics-consent';
    panel.setAttribute('aria-label', en ? 'Analytics preferences' : 'Analitikai beállítások');
    panel.innerHTML = en
      ? '<strong>Help us understand what is useful</strong><p>With your permission, Google Analytics measures visits and PDF download clicks. You can use the entire site without analytics.</p><a href="/en/privacy/#analytics">Privacy details</a><div><button type="button" data-choice="denied">Decline analytics</button><button type="button" data-choice="granted">Allow analytics</button></div>'
      : '<strong>Segíts megérteni, mi hasznos az oldalon!</strong><p>Hozzájárulásoddal a Google Analytics méri a látogatásokat és a PDF-letöltési kattintásokat. Az oldal mérés nélkül is teljesen használható.</p><a href="/adatkezeles/#analytics">Adatkezelési részletek</a><div><button type="button" data-choice="denied">Analitika elutasítása</button><button type="button" data-choice="granted">Analitika engedélyezése</button></div>';
    panel.hidden = choice !== null;
    const settings = document.createElement('button');
    settings.type = 'button';
    settings.className = 'analytics-settings';
    settings.textContent = en ? 'Cookie settings' : 'Sütibeállítások';
    settings.addEventListener('click', () => { panel.hidden = false; panel.querySelector('button').focus(); });
    panel.addEventListener('click', event => {
      const button = event.target.closest('button[data-choice]');
      if (!button) return;
      choice = button.dataset.choice;
      try { localStorage.setItem(KEY, JSON.stringify({value:choice, at:Date.now()})); } catch (_) {}
      panel.hidden = true;
      settings.focus();
      if (choice === 'granted') start();
      else {
        window['ga-disable-' + ID] = true;
        clearCookies();
        if (started) location.reload();
      }
    });
    document.body.appendChild(panel);
    (document.querySelector('footer') || document.body).appendChild(settings);
    start();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
