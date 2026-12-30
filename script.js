(() => {
'use strict';
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  remove(k) { try { localStorage.removeItem(k); } catch (e) {} }
};

let toastTimer;
function toast(text) {
  const el = $('#toast');
  $('#toastText').textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

const CONSENT_KEY = 'sit-analytics-consent';
let analyticsConsent = store.get(CONSENT_KEY);
if (analyticsConsent !== 'granted' && analyticsConsent !== 'denied') analyticsConsent = null;

function clearAnalyticsCookies() {
  try {
    const host = location.hostname;
    const domains = ['', host, '.' + host, '.' + host.replace(/^www\./, '')];
    const names = document.cookie.split(';')
      .map((part) => part.split('=')[0].trim())
      .filter(Boolean);
    names.forEach((name) => {
      if (!/^(_ga|_gid|_gat|_ym_|yandex|yuidss$|ymex$|yabs-sid$|i$)/i.test(name)) return;
      domains.forEach((domain) => {
        document.cookie = name + '=; Max-Age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' +
          (domain ? '; domain=' + domain : '');
      });
    });
  } catch (e) {}
}

function hideCookieBanner() {
  const banner = $('#cookieBanner');
  if (banner) banner.hidden = true;
}

function showCookieBanner() {
  const banner = $('#cookieBanner');
  if (banner) banner.hidden = false;
}

function setAnalyticsConsent(granted) {
  analyticsConsent = granted ? 'granted' : 'denied';
  store.set(CONSENT_KEY, analyticsConsent);
  if (granted) {
    if (typeof window.sitLoadAnalytics === 'function') window.sitLoadAnalytics();
    toast('Аналитика включена');
  } else {
    clearAnalyticsCookies();
    toast('Аналитика отключена');
  }
  hideCookieBanner();
}

function initAnalyticsConsent() {
  if (new URLSearchParams(location.search).get('cookie-settings') === '1') {
    analyticsConsent = null;
    store.remove(CONSENT_KEY);
    clearAnalyticsCookies();
    try {
      history.replaceState(null, '', location.pathname + location.hash);
    } catch (e) {}
  }
  if (analyticsConsent === 'granted') {
    if (typeof window.sitLoadAnalytics === 'function') window.sitLoadAnalytics();
    hideCookieBanner();
  } else if (analyticsConsent === 'denied') {
    hideCookieBanner();
  } else {
    showCookieBanner();
  }
  const accept = $('#cookieAccept');
  if (accept) accept.addEventListener('click', () => setAnalyticsConsent(true));
  const reject = $('#cookieReject');
  if (reject) reject.addEventListener('click', () => setAnalyticsConsent(false));
  $$('[data-cookie-settings]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.preventDefault();
      analyticsConsent = null;
      store.remove(CONSENT_KEY);
      clearAnalyticsCookies();
      location.reload();
    });
  });
}

initAnalyticsConsent();

const YM_ID = Number(window.YM_COUNTER_ID) || 0;
const GA_ID = window.GA_MEASUREMENT_ID || '';
const GTM_ID = window.GTM_CONTAINER_ID || '';
function trackGoal(name) {
  if (analyticsConsent !== 'granted') return;
  if (YM_ID && typeof window.ym === 'function') window.ym(YM_ID, 'reachGoal', name);
  if (!GA_ID && !GTM_ID) return;
  let gaName = name;
  const params = {};
  if (name === 'download_desktop' || name === 'download_android') {
    gaName = 'download_click';
    params.method = name === 'download_android' ? 'android' : 'desktop';
  }
  if (GA_ID && typeof window.gtag === 'function') {
    window.gtag('event', gaName, params);
  }
  if (GTM_ID && Array.isArray(window.dataLayer)) {
    window.dataLayer.push(Object.assign({ event: gaName }, params));
  }
}

const ICON_VOL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6.5 9H3v6h3.5L11 19V5z" fill="currentColor" stroke="none"/><path d="M15 9a4.2 4.2 0 0 1 0 6M17.8 6.5a8 8 0 0 1 0 11"/></svg>';
const ICON_MUTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6.5 9H3v6h3.5L11 19V5z" fill="currentColor" stroke="none"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/></svg>';

const Sound = {
  ctx: null, master: null,
  on: store.get('sit-sound') !== '0',
  ensure() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!this.ctx) {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.on ? .12 : 0;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  },
  blip(f, d, type, g) {
    if (!this.on) return;
    this.ensure();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const ga = this.ctx.createGain();
    o.type = type || 'sine'; o.frequency.value = f;
    ga.gain.setValueAtTime(0, t);
    ga.gain.linearRampToValueAtTime(g || .25, t + .008);
    ga.gain.exponentialRampToValueAtTime(.001, t + (d || .06));
    o.connect(ga); ga.connect(this.master);
    o.start(t); o.stop(t + (d || .06) + .03);
  },
  tick() { this.blip(920, .045, 'sine', .18); },
  chirp() { this.blip(520, .11, 'sine', .3); setTimeout(() => this.blip(760, .12, 'sine', .3), 90); },
  thud() { this.blip(170, .16, 'triangle', .6); },
  done() { this.blip(660, .09, 'sine', .26); setTimeout(() => this.blip(880, .13, 'sine', .26), 110); }
};

function syncSound() {
  const b = $('#soundBtn');
  b.classList.toggle('off', !Sound.on);
  b.setAttribute('aria-pressed', String(Sound.on));
  b.title = Sound.on ? 'Выключить звук интерфейса и демо' : 'Включить звук';
  $('#soundIco').innerHTML = Sound.on ? ICON_VOL : ICON_MUTE;
  $('#soundLabel').textContent = Sound.on ? 'Звук вкл' : 'Звук выкл';
}
$('#soundBtn').addEventListener('click', () => {
  Sound.on = !Sound.on;
  store.set('sit-sound', Sound.on ? '1' : '0');
  Sound.ensure();
  if (Sound.master) Sound.master.gain.value = Sound.on ? .12 : 0;
  syncSound();
  if (Sound.on) Sound.tick();
  toast(Sound.on ? 'Звук включён' : 'Звук выключен');
});
syncSound();
document.addEventListener('pointerdown', () => Sound.ensure(), { once: true });

const soonText = {
  android: 'Страница в RuStore скоро появится'
};
$$('[data-download]').forEach((a) => {
  a.addEventListener('click', (e) => {
    trackGoal(a.dataset.download === 'android' ? 'download_android' : 'download_desktop');
    Sound.tick();
    // Ссылка на установщик Windows ведёт на GitHub Releases — даём браузеру скачать файл.
    if (a.dataset.download === 'desktop') return;
    e.preventDefault();
    toast(soonText[a.dataset.download] || 'Скоро');
  });
});
$$('[data-soon]').forEach((a) => {
  a.addEventListener('click', (e) => {
    e.preventDefault();
    Sound.tick();
    toast(a.dataset.soon);
  });
});

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const topbar = $('#topbar');
const plxEls = $$('[data-plx]');

/* Подсветка текущего раздела в навигации */
const navAnchors = $$('.nav-links a[href^="#"]');
const spyPairs = [];
navAnchors.forEach((a) => {
  const sec = document.getElementById(a.getAttribute('href').slice(1));
  if (sec) spyPairs.push([sec, a]);
  a.addEventListener('click', () => Sound.tick());
});
function setActiveNav(active) {
  navAnchors.forEach((x) => {
    x.classList.toggle('active', x === active);
    if (x === active) x.setAttribute('aria-current', 'true');
    else x.removeAttribute('aria-current');
  });
}
if ('IntersectionObserver' in window && spyPairs.length) {
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const pair = spyPairs.find((p) => p[0] === en.target);
      if (pair) setActiveNav(pair[1]);
    });
  }, { rootMargin: '-35% 0px -55% 0px', threshold: 0 });
  spyPairs.forEach((p) => spy.observe(p[0]));
}

let scrollTick = false;
const onScroll = () => {
  topbar.classList.toggle('scrolled', window.scrollY > 8);
  if (window.scrollY < 140) setActiveNav(null);
  if (scrollTick) return;
  scrollTick = true;
  requestAnimationFrame(() => {
    scrollTick = false;
    if (!reducedMotion) {
      plxEls.forEach((el) => {
        el.style.translate = '0 ' + (window.scrollY * parseFloat(el.dataset.plx)).toFixed(1) + 'px';
      });
    }
  });
};
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

/* Появление блоков при скролле: плавный подъём + каскад, один раз */
const revealSingles = $$('[data-reveal]');
const revealGroups = $$('[data-reveal-group]');
revealGroups.forEach((g) => {
  const step = Number(g.dataset.stagger) || 80;
  [...g.children].forEach((child, i) => child.style.setProperty('--rd', (i * step) + 'ms'));
});
const revealTargets = [...revealSingles, ...revealGroups];
if (reducedMotion || !('IntersectionObserver' in window)) {
  revealSingles.forEach((el) => el.classList.add('revealed', 'reveal-done'));
  revealGroups.forEach((g) => {
    g.classList.add('revealed');
    [...g.children].forEach((c) => c.classList.add('reveal-done'));
  });
} else {
  revealTargets.forEach((el) => {
    el.addEventListener('animationend', (e) => {
      if (e.animationName && e.animationName.indexOf('reveal') === 0) {
        e.target.classList.add('reveal-done');
      }
    });
  });
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add('revealed');
      revealObserver.unobserve(en.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -48px 0px' });
  revealTargets.forEach((el) => revealObserver.observe(el));
  /* Страховка: у самого низа страницы показываем всё, что ещё скрыто,
     чтобы последний блок никогда не оставался невидимым */
  const revealAtBottom = () => {
    if (window.innerHeight + window.scrollY < document.documentElement.scrollHeight - 4) return;
    revealTargets.forEach((el) => {
      if (!el.classList.contains('revealed')) {
        el.classList.add('revealed');
        revealObserver.unobserve(el);
      }
    });
    window.removeEventListener('scroll', revealAtBottom);
  };
  window.addEventListener('scroll', revealAtBottom, { passive: true });
  revealAtBottom();
}

async function copyText(txt) {
  try {
    await navigator.clipboard.writeText(txt);
    return true;
  } catch (e) {
    try {
      const ta = document.createElement('textarea');
      ta.value = txt;
      ta.style.cssText = 'position:fixed;opacity:0';
      ta.setAttribute('readonly', '');
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (_) {
      return false;
    }
  }
}

/* Демо-диктовка */
const PHRASES = [
  'Говорю вслух, а печатается красиво — магия, да и только',
  'Точка, точка, запятая — вышла рожица кривая',
  'Напомни: завтра в десять созвон с командой',
  'Купи молоко, хлеб и что-нибудь вкусное к чаю',
  'Слово и точка — коротко, по делу и с нормальной пунктуацией',
  'Позвони в сервис и запишись на завтра, только не в шесть утра',
  'Идея для стартапа: диктовка вместо клавиатуры',
  'Слово и точка — говорю, а оно пишет',
  'Запиши: идея на миллион — придумать идею получше',
  'Клавиатура, прости, ты сегодня отдыхаешь',
  'Добавь в задачу комментарий: проверено, работает, не трогать',
  'Мысль улетела, а текст остался',
  'Напомни позвонить маме в семь, а то я опять увлекусь работой',
  'Создай встречу на завтра в десять, только без шуток про понедельник',
  'Диктую быстрее, чем думаю, но текст получается умнее',
  'Ни одной опечатки, потому что я просто говорю',
  'Сказал, как отрезал, — и даже запятые расставил',
  'Поставь встречу на девять, но сначала уточни, что это утро, а не вечер',
  'Напомни купить подарок, пока я не вспомнил об этом в последний момент',
  'Буду через десять минут, и не забудь извиниться',
];
const demo = { phase: 'idle', idx: 0, t0: 0, timeouts: [], typed: 0 };
const demoWave = $('#demoWave');
const demoBars = [];
(function () {
  let s = '<defs><linearGradient id="waveGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF9A78"/><stop offset=".5" stop-color="#FF7A55"/><stop offset="1" stop-color="#FF5A36"/></linearGradient></defs>';
  for (let i = 0; i < 26; i++) {
    s += '<rect x="' + (i * 10 + 2) + '" y="21" width="6" height="6" rx="3" fill="url(#waveGrad)" opacity=".32"/>';
  }
  demoWave.innerHTML = s;
  demoBars.push(...demoWave.querySelectorAll('rect'));
})();

const micBtn = $('#micBtn');
const typedText = $('#typedText');
const caret = $('#caret');
const finalDot = $('#finalDot');
const demoTimer = $('#demoTimer');
const demoActions = $('#demoActions');
const demoStatus = $('#demoStatus');
const demoStatusTxt = $('#demoStatusTxt');

function setChip(cls, txt) {
  demoStatus.className = 'chip ' + cls;
  demoStatusTxt.textContent = txt;
}
function clearDemoTimers() {
  demo.timeouts.forEach(clearTimeout);
  demo.timeouts = [];
}
function later(fn, ms) {
  demo.timeouts.push(setTimeout(fn, ms));
}
function setMicIcon() {
  micBtn.classList.toggle('rec', demo.phase === 'listening');
  micBtn.classList.toggle('busy', demo.phase === 'processing' || demo.phase === 'typing');
  micBtn.classList.toggle('is-live', demo.phase === 'listening');
  micBtn.setAttribute('aria-label', demo.phase === 'listening' ? 'Остановить запись' : 'Начать диктовку');
}
function resetDemoView() {
  clearDemoTimers();
  demo.phase = 'idle';
  demo.typed = 0;
  typedText.textContent = 'Здесь появится распознанный текст…';
  typedText.classList.add('ghost');
  caret.hidden = true;
  finalDot.textContent = '';
  finalDot.classList.remove('pop');
  demoActions.classList.remove('show');
  demoTimer.textContent = '0.0 с';
  setChip('idle', 'Готов слушать');
  setMicIcon();
  demoBars.forEach((r) => {
    r.setAttribute('height', 6);
    r.setAttribute('y', 21);
    r.setAttribute('opacity', '.32');
  });
}
function startDemo() {
  clearDemoTimers();
  demo.phase = 'listening';
  demo.t0 = performance.now();
  typedText.textContent = '';
  typedText.classList.remove('ghost');
  finalDot.textContent = '';
  caret.hidden = true;
  demoActions.classList.remove('show');
  setChip('rec', 'Слушаю…');
  setMicIcon();
  Sound.chirp();
  demoBars.forEach((r) => r.setAttribute('opacity', '.95'));
  later(toProcessing, 1500 + Math.random() * 500);
}
function toProcessing() {
  if (demo.phase !== 'listening') return;
  clearDemoTimers();
  demo.phase = 'processing';
  setChip('proc', 'Распознаю…');
  setMicIcon();
  demoBars.forEach((r) => r.setAttribute('opacity', '.65'));
  later(typePhrase, 550);
}
function typePhrase() {
  demo.phase = 'typing';
  const phrase = PHRASES[demo.idx];
  typedText.classList.remove('ghost');
  typedText.textContent = '';
  caret.hidden = false;
  demo.typed = 0;
  const step = () => {
    if (demo.phase !== 'typing') return;
    demo.typed++;
    typedText.textContent = phrase.slice(0, demo.typed);
    if (demo.typed % 3 === 0) Sound.blip(700 + (demo.typed % 5) * 45, .04, 'sine', .16);
    if (demo.typed >= phrase.length) {
      finishDemo();
      return;
    }
    const ch = phrase[demo.typed - 1];
    later(step, /[,.:—]/.test(ch) ? 170 : 26);
  };
  later(step, 60);
}
function finishDemo() {
  clearDemoTimers();
  demo.phase = 'done';
  trackGoal('demo_finish');
  const phrase = PHRASES[demo.idx];
  typedText.textContent = phrase;
  typedText.classList.remove('ghost');
  caret.hidden = true;
  finalDot.textContent = '.';
  finalDot.classList.remove('pop');
  void finalDot.offsetWidth;
  finalDot.classList.add('pop');
  Sound.thud();
  setTimeout(() => Sound.done(), 120);
  const secs = ((performance.now() - demo.t0) / 1000).toFixed(1).replace('.', ',');
  setChip('ok', 'Готово · ' + secs + ' с');
  setMicIcon();
  demoActions.classList.add('show');
  demoBars.forEach((r) => {
    r.setAttribute('height', 5);
    r.setAttribute('y', 21.5);
    r.setAttribute('opacity', '.5');
  });
}
micBtn.addEventListener('click', () => {
  if (demo.phase === 'idle') {
    trackGoal('demo_start');
    startDemo();
  } else if (demo.phase === 'listening') toProcessing();
  else if (demo.phase === 'typing') finishDemo();
  else if (demo.phase === 'done') {
    demo.idx = (demo.idx + 1) % PHRASES.length;
    trackGoal('demo_start');
    startDemo();
  }
});
$('#copyPhrase').addEventListener('click', async () => {
  const ok = await copyText(PHRASES[demo.idx] + '.');
  if (ok) trackGoal('demo_copy');
  Sound.tick();
  toast(ok ? 'Текст скопирован — с точкой' : 'Буфер недоступен');
});
$('#nextPhrase').addEventListener('click', () => {
  demo.idx = (demo.idx + 1) % PHRASES.length;
  trackGoal('demo_next');
  startDemo();
});
resetDemoView();

function demoLoop(t) {
  if (!reducedMotion) {
    if (demo.phase === 'listening') {
      for (let i = 0; i < demoBars.length; i++) {
        const h = 7 + (Math.sin(t / 95 + i * .7) + 1) / 2 * (12 + ((i * 7) % 17));
        demoBars[i].setAttribute('height', h.toFixed(1));
        demoBars[i].setAttribute('y', (24 - h / 2).toFixed(1));
      }
    } else if (demo.phase === 'processing') {
      for (let i = 0; i < demoBars.length; i++) {
        const h = 6 + 3 * (Math.sin(t / 220 + i * .5) + 1) / 2;
        demoBars[i].setAttribute('height', h.toFixed(1));
        demoBars[i].setAttribute('y', (24 - h / 2).toFixed(1));
      }
    }
  }
  if (demo.phase === 'listening') {
    demoTimer.textContent = ((performance.now() - demo.t0) / 1000).toFixed(1) + ' с';
  }
  requestAnimationFrame(demoLoop);
}
requestAnimationFrame(demoLoop);
})();