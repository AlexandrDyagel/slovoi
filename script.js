(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  let toastTimer;
  function toast(text) {
    const el = $('#toast');
    $('#toastText').textContent = text;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  const ICON_VOL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6.5 9H3v6h3.5L11 19V5z" fill="currentColor" stroke="none"/><path d="M15 9a4.2 4.2 0 0 1 0 6M17.8 6.5a8 8 0 0 1 0 11"/></svg>';
  const ICON_MUTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6.5 9H3v6h3.5L11 19V5z" fill="currentColor" stroke="none"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/></svg>';
  const Sound = {
    ctx: null, master: null,
    on: localStorage.getItem('sit-sound') !== '0',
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
    localStorage.setItem('sit-sound', Sound.on ? '1' : '0');
    Sound.ensure();
    if (Sound.master) Sound.master.gain.value = Sound.on ? .12 : 0;
    syncSound();
    if (Sound.on) Sound.tick();
    toast(Sound.on ? 'Звук включён' : 'Звук выключен');
  });
  syncSound();
  document.addEventListener('pointerdown', () => Sound.ensure(), { once: true });

  const soonText = {
    desktop: 'Скачивание для Windows скоро появится',
    android: 'Страница в RuStore скоро появится'
  };
  $$('[data-download]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      Sound.tick();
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
  let scrollTick = false;
  const onScroll = () => {
    topbar.classList.toggle('scrolled', window.scrollY > 8);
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

  /* Демо-диктовка — как в референсе */
  const PHRASES = [
    'Слово и точка — говорю, а оно пишет',
    'Точка, точка, запятая — вышла рожица кривая',
    'Напомни: завтра в десять созвон с командой',
    'Говорю вслух, а печатается красиво — магия, да и только',
    'Купи молоко, хлеб и что-нибудь вкусное к чаю',
    'Слово и точка — коротко, по делу и с нормальной пунктуацией',
    'Позвони в сервис и запишись на завтра, только не в шесть утра',
    'Идея для стартапа: диктовка вместо клавиатуры',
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
    if (demo.phase === 'idle') startDemo();
    else if (demo.phase === 'listening') toProcessing();
    else if (demo.phase === 'typing') finishDemo();
    else if (demo.phase === 'done') {
      demo.idx = (demo.idx + 1) % PHRASES.length;
      startDemo();
    }
  });
  $('#copyPhrase').addEventListener('click', async () => {
    const ok = await copyText(PHRASES[demo.idx] + '.');
    Sound.tick();
    toast(ok ? 'Текст скопирован — с точкой' : 'Буфер недоступен');
  });
  $('#nextPhrase').addEventListener('click', () => {
    demo.idx = (demo.idx + 1) % PHRASES.length;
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
