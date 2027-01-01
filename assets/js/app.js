'use strict';
const $ = (s, c = document) => c.querySelector(s);
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (_) {} }
};

/* الوضع الداكن / الفاتح — يحترم نظام الزائر أول مرة */
const root = document.documentElement;
const savedTheme = store.get('wanees-theme');
if (savedTheme) root.dataset.theme = savedTheme;
else if (matchMedia('(prefers-color-scheme: dark)').matches) root.dataset.theme = 'dark';
$('#themeToggle').addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  store.set('wanees-theme', root.dataset.theme);
  syncShots();
});

/* العربية أولًا + تبديل English */
const EN = {
  releaseNotes:'Release notes and signing ↗',
  skyDawn:'Sunrise', skyDay:'Day', skyNight:'Night',
  choose:'Install or go portable? Compare downloads ↓',
  verifyTitle:'Check your download', verifyBody:'Compare the file with the current release on this device. Nothing is uploaded.',
  verifyBtn:'Choose an EXE or DMG',
  skip: 'Skip to content', navDay: 'Your day with Wanees', navShots: 'Screenshots',
  navLooks: 'Try outfits', navPrivacy: 'Privacy', navFaq: 'FAQ', download: 'Get Wanees',
  eyebrow: 'A desktop focus companion · v3.3.2',
  title: 'Your day has a companion.',
  pitch: "Pick a task and start the timer. Wanees sits beside your work and reminds you when it’s time for a break or prayer.",
  dlWin: 'Download for Windows', dlMac: 'Download for Mac',
  meta: 'Free · Your data stays on your device',
  desk: 'Your desktop', focus: 'Focus session',
  chipPrayer: 'Prayer times & adhkar',
  dragHint: 'Drag Wanees or try a minute of focus',
  demoTry: 'Try 1 minute',
  arc1t: 'Fajr', arc1: 'Prayer & adhkar', arc2t: 'Start of work', arc2: 'Your schedule',
  arc3t: 'Deep focus', arc3: 'Pomodoro & sounds', arc4t: 'Break', arc4: 'Coffee & calm',
  arc5t: 'Movement & weather', arc5: 'Exercise & weather', arc6t: 'Late night', arc6: 'Evening adhkar & stats',
  arcNote: 'Keep scrolling… the day moves with you, and each feature appears right on time.',
  dayEyebrow: 'Your day with Wanees',
  dayTitle: 'From fajr to late night, each feature right on time',
  dayIntro: 'Keep scrolling and the sky moves with you. Wanees switches activity, and everything appears the moment you need it.',
  tFajr: 'Fajr', m1t: 'Prayer and adhkar, unhurried',
  m1b: 'Automatic prayer times for your city, or manual ones; a calm adhan card at prayer time; and a floating adhkar reader that remembers where you stopped. You can mute a specific prayer\'s adhan if you like.',
  tasbihWord: 'Subhan Allah', tasbihHint: 'Tap to count — a small taste of the adhkar reader',
  tMorning: 'Start of work', m2t: 'Your day, right in front of you',
  m2b: 'Tasks with a time or without one, daily, weekly and monthly, with subtasks inside, and a calm nudge for the overdue ones. Drag two tasks to swap their times, and start a focus session from any task in one tap.',
  task1: 'Review emails', task2: 'Deep work session', task3: 'Yesterday\'s report', overdue: 'Overdue',
  scheduleNote: 'Try ticking a task — in the app you can start a focus session from any task.',
  tFocus: 'Deep focus', m3t: 'Pomodoro, a Focus Room, and sounds that settle you',
  m3b: 'A timer from 1 to 180 minutes that saves your session if you close the app, and a fullscreen Focus Room that keeps distractions away. Mix your favourite sounds below.',
  sndRain: 'Gentle rain', sndCafe: 'Quiet café', sndOcean: 'Ocean waves', sndNature: 'Nature sounds', sndWhite: 'White noise',
  mixerNote: 'The same sound generator as in the app — it runs locally with no files and no internet, and stays silent until you press play.',
  tBreak: 'Break', m4t: 'A real break, not scrolling',
  m4b: 'Wanees suggests a break activity and rotates them without repeats, and he can roam your screen if you like — or stay perfectly still with reduced motion.',
  tMove: 'Movement & weather', m5t: 'Get up and move, with the weather around you',
  m5b: 'Light exercises during breaks, and optional environment and weather around Wanees: by the clock, manual, or live for your city — you choose.',
  tNight: 'Late night', m6t: 'Evening adhkar and a look at your day',
  m6b: 'A daily goal, a consistency heatmap for the last 7 days, and local history up to 90 days. Close the day knowing what you did — no accounts, no sync.',
  heatNote: 'Consistency heatmap for the last 7 days — illustrative shape; your real data is computed on your device.',
  shotsEyebrow: 'App screenshots', shotsTitle: 'See Wanees at home',
  shot1: 'Home screen', shot2: 'Focus sessions', shot3: 'Daily schedule',
  shot4: 'Prayer & adhkar', shot5: 'Adhkar reader', shot6: 'Statistics', shot7: 'Customize appearance',
  privMoreT: 'Privacy policy in short',
  privMore: 'Stored on your device: your settings, tasks, session, statistics and Wanees look profiles — all local. What may reach the internet only if you enable it: prayer times for your city from Aladhan, weather from Open-Meteo, and city detection from your IP address when you ask for it. No accounts, analytics, ads or data selling, and you can turn every connection off and use Wanees fully offline.',
  privEyebrow: 'Privacy', privTitle: 'Your data stays on your device. Period.',
  privBody: 'Your settings, tasks and stats are saved locally on your device only. Fonts, icons and focus sounds are built into the app and work without internet.',
  priv1: 'Internet is fully optional: prayer times, live weather, and city detection — only when you ask.',
  priv2: 'No account, no tracking, no ads.',
  priv3: 'You can hide Wanees from screen capture while sharing your screen.',
  dlEyebrow: 'Download', dlTitle: 'Let Wanees start tomorrow with you',
  dlIntro: 'Free for Windows and Mac, and your data stays on your device.',
  dlWinBody: 'The installer adds a desktop shortcut and needs no admin rights. The portable build runs instantly with no install — handy for trying it out or a USB stick.',
  dlMacBody: 'One file for Intel and Apple Silicon Macs on macOS 13 or later. Drag it to Applications and open it from there.',
  faqTitle: 'Frequently asked questions',
  q1: 'Windows warns me the file is unknown — is that normal?',
  a1: "Windows builds are unsigned. Check the download source and fingerprint above. Stop if the file differs or you do not trust the source.",
  q2: 'Does Wanees work without internet?',
  a2: 'Yes, everything essential is local: timer, tasks, adhkar and sounds. Internet is optional, only for prayer times, live weather and city detection.',
  q3: 'Where does my data go?',
  a3: 'On your device only. No account, no sync, no tracking.',
  q4: 'Can I change how Wanees looks?',
  a4: 'Yes — ready-made outfit sets with hoodie, trousers and shoe colors, and you can pick a custom avatar image in settings.',
  q5: 'What are the keyboard shortcuts?',
  a5: 'Three: Ctrl + Alt + W shows or hides Wanees from anywhere on the system (Cmd + Option + W on Mac), Ctrl + Space runs or pauses the timer, and Ctrl + Enter adds a new task — the last two while inside the Wanees window.',
  task4: 'Monthly review', monthly: 'Monthly',
  wardEyebrow: 'Wardrobe', wardTitle: 'Wanees, your way',
  wardBody: "Choose a look, then change the hoodie, pants and shoes. See your colors here and at the top of the page.",
  wardNote: "Select the first preset to restore the original colors.",
  q6: 'My Mac warns me or blocks Wanees from opening — what do I do?',
  a6: "Drag Wanees to Applications and eject the disk. Check the release notes for signing status. If macOS blocks launch, review Apple’s guidance before continuing.",
  osBadge: 'For your device', osBadge2: 'For your device',
  dlInstaller: 'Installer', dlPortable: 'Portable', dlAll: 'All releases on GitHub',
  shaTitle: 'SHA-256 fingerprints to verify the files',
  copyBtn: 'Copy', copyBtn2: 'Copy', copyBtn3: 'Copy', copied: 'Copied ✓',
  footer: 'Wanees · ونيس — a focus companion on your desktop',
  copyLink: 'Copy the download link for your computer', copyLink2: 'Copy the download link for your computer',
  featEyebrow: 'Under the surface', featTitle: 'Wanees goes deeper than he looks',
  f1t: 'Floats above your work', f1b: 'A transparent always-on-top window, and clicks pass through the empty areas to your work.',
  f2t: 'Do Not Disturb', f2b: 'Mutes sounds, speech bubbles and alerts when you need complete quiet.',
  f3t: 'Hidden from sharing', f3b: 'Hide him from screen capture while sharing your screen or taking a screenshot.',
  f4t: 'Roams, tray-controlled', f4b: 'He moves around your desktop at the size you pick, with timer, prayer and adhkar from the system tray.',
  f5t: 'System tray control', f5b: 'Timer, modes, prayer and adhkar from the tray icon.',
  f6t: 'Character profiles', f6b: 'More than one profile for how Wanees looks, each with its own outfit.',
  f7t: 'Full Focus Room', f7b: 'A fullscreen focus screen, and your session is restored if you close the app.',
  f8t: 'Quick shortcuts', f8b: 'Show or hide Wanees from anywhere, run the timer, add a task.',
  step1: 'Pick your preset', step2: 'Customize colors',
  vmTitle: 'How Wanees shows on your desktop', reportIssue: 'Report a problem or suggest an idea',
  gHoodie: 'Hoodie', gPants: 'Pants', gShoes: 'Shoes',
  vmFull: 'Full scene', vmMinimal: 'Photo & counter', vmAvatar: 'Character only',
  lookOriginal: 'Original', lookCoast: 'Coast', lookForest: 'Forest', lookSunset: 'Sunset', lookLilac: 'Lilac',
  wnTitle: "What's new in v3.3.2",
  /* AUTO:WN:START */
  wn1: "Five clothing presets, live previews — Try the new clothing presets and see Wanees update live before you settle on a look.",
  wn2: "Redesigned scenes, rain and clouds — Preview new rain and cloud artwork and choose your break activities.",
  wn3: "Avatar kept, wake recovery steadier — Your custom photo stays in place after you change colors or wake your computer.",
  /* AUTO:WN:END */
  signNote: 'Compare the fingerprint and check signing information before opening. Matching bytes alone do not guarantee safety.',
};
const AR = {}, AR_ARIA = {}, AR_ALT = {};
const EN_ALT = {
  shotAlt1: 'Screenshot of the Wanees app: the home screen with a 25-minute focus timer, a summary of the day, and the next prayer',
  shotAlt2: 'Screenshot of the Wanees app: the focus sessions page with session types such as focus, break, and meeting',
  shotAlt3: "Screenshot of the Wanees app: today's schedule with timed tasks and their completion state",
  shotAlt4: 'Screenshot of the Wanees app: the prayer and adhkar page with the five prayer times',
  shotAlt5: 'Screenshot of the Wanees app: the adhkar reader showing a dhikr with its repetition counter',
  shotAlt6: 'Screenshot of the Wanees app: the statistics page with goal completion and a weekly activity chart',
  shotAlt7: "Screenshot of the Wanees app: the appearance page for customizing Wanees' outfit colors",
};
document.querySelectorAll('[data-i18n]').forEach(el => AR[el.dataset.i18n] = el.textContent);
document.querySelectorAll('[data-i18n-aria]').forEach(el => AR_ARIA[el.dataset.i18nAria] = el.getAttribute('aria-label'));
document.querySelectorAll('[data-i18n-alt]').forEach(el => AR_ALT[el.dataset.i18nAlt] = el.getAttribute('alt'));
const EN_ARIA = {
  brandAria: 'Wanees — home', navAria: 'Page sections',
  themeAria: 'Toggle dark and light mode',
  waneesAria: 'Wanees working on his laptop. Drag him or move him with the arrow keys, and press Enter to return him to his place.',
  demoAria: 'Try a one-minute timer', arcAria: 'Your day with Wanees, from fajr to night',
  shotZoom1: 'Enlarge screenshot: Home screen', shotZoom2: 'Enlarge screenshot: Focus sessions',
  shotZoom3: 'Enlarge screenshot: Daily schedule', shotZoom4: 'Enlarge screenshot: Prayer & adhkar',
  shotZoom5: 'Enlarge screenshot: Adhkar reader', shotZoom6: 'Enlarge screenshot: Statistics',
  shotZoom7: 'Enlarge screenshot: Customize appearance',
  lbLabel: 'Enlarged screenshot view', menuAria: 'Page sections menu', lbClose: 'Close', lbPrev: 'Previous screenshot', lbNext: 'Next screenshot'
};
const TITLES = { ar: document.title, en: 'Wanees · ونيس — A focus companion on your desktop' };
function applyLang(lang) {
  root.lang = lang; root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = TITLES[lang];
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const t = (lang === 'en' ? EN : AR)[el.dataset.i18n];
    if (t) el.textContent = t;
  });
  document.querySelectorAll('[data-i18n-aria]').forEach(el => {
    const t = (lang === 'en' ? EN_ARIA : AR_ARIA)[el.dataset.i18nAria];
    if (t) el.setAttribute('aria-label', t);
  });
  document.querySelectorAll('[data-i18n-alt]').forEach(el => {
    const t = (lang === 'en' ? EN_ALT : AR_ALT)[el.dataset.i18nAlt];
    if (t) el.setAttribute('alt', t);
  });
  const toggle = $('#langToggle');
  toggle.textContent = lang === 'ar' ? 'EN' : 'عربي';
  toggle.setAttribute('aria-label', lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية');
  store.set('wanees-lang', lang);
  if (labelsReady) { updateDemoLabel(); updateMixerLabel(); }
}
let labelsReady = false;
let lang = store.get('wanees-lang') === 'en' ? 'en' : 'ar';
applyLang(lang);
$('#langToggle').addEventListener('click', () => { lang = lang === 'ar' ? 'en' : 'ar'; applyLang(lang); });

/* سحب ونيس داخل المسرح (+ أسهم لوحة المفاتيح — إزاحة فيزيائية، لا تنعكس مع RTL) */
const stage = $('#stage'), wanees = $('#wanees');
let pos = { x: 0, y: 0 };
const clampPos = () => {
  pos.x = Math.max(-wanees.offsetLeft + 4,
    Math.min(stage.clientWidth - wanees.offsetLeft - wanees.offsetWidth - 4, pos.x));
  pos.y = Math.max(-wanees.offsetTop + 4,
    Math.min(stage.clientHeight - wanees.offsetTop - wanees.offsetHeight - 4, pos.y));
};
const applyPos = () => { clampPos(); wanees.style.translate = `${pos.x}px ${pos.y}px`; };
wanees.addEventListener('pointerdown', e => {
  wanees.setPointerCapture(e.pointerId);
  const start = { x: e.clientX - pos.x, y: e.clientY - pos.y };
  const move = ev => { pos.x = ev.clientX - start.x; pos.y = ev.clientY - start.y; applyPos(); };
  const up = () => {
    wanees.removeEventListener('pointermove', move);
    wanees.removeEventListener('pointerup', up);
    wanees.removeEventListener('pointercancel', up);
  };
  wanees.addEventListener('pointermove', move);
  wanees.addEventListener('pointerup', up);
  wanees.addEventListener('pointercancel', up);
});
wanees.addEventListener('keydown', e => {
  const step = 18;
  if (e.key === 'ArrowLeft') pos.x -= step;
  else if (e.key === 'ArrowRight') pos.x += step;
  else if (e.key === 'ArrowUp') pos.y -= step;
  else if (e.key === 'ArrowDown') pos.y += step;
  else if (e.key === 'Enter' || e.key === ' ') { pos.x = 0; pos.y = 0; }
  else return;
  e.preventDefault(); applyPos();
});

/* مؤقّت تجريبي: دقيقة واحدة بحلقة حيّة */
const DEMO = 60;
let left = DEMO, ticking = null;
const timerText = $('#timerText'), ring = $('#ring'), demoBtn = $('#demoBtn');
const fmt = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const drawTimer = () => {
  timerText.textContent = ticking || left < DEMO ? fmt(left) : '25:00';
  ring.style.setProperty('--p', left < DEMO ? 1 - left / DEMO : 0);
};
demoBtn.addEventListener('click', () => {
  if (ticking) {
    clearInterval(ticking); ticking = null;
    demoBtn.classList.remove('playing');
  } else {
    if (left === 0) left = DEMO;
    demoBtn.classList.add('playing');
    ticking = setInterval(() => {
      left--; drawTimer();
      if (left <= 0) {
        clearInterval(ticking); ticking = null; left = DEMO;
        demoBtn.classList.remove('playing');
        setTimeout(drawTimer, 1600);
        document.dispatchEvent(new Event('wanees:demo-done'));
      }
    }, 1000);
  }
  drawTimer();
});
drawTimer();

/* زرار المؤقت: «جرّب دقيقة» ← «إيقاف» وهو شغال ← «استئناف» */
const demoLabel = $('#demoLabel');
const DEMO_LABELS = {
  ar: { idle: 'جرّب دقيقة', running: 'إيقاف', paused: 'استئناف',
        idleAria: 'جرّب مؤقّت دقيقة واحدة', runningAria: 'إيقاف المؤقّت التجريبي', pausedAria: 'استئناف المؤقّت التجريبي' },
  en: { idle: 'Try 1 minute', running: 'Stop', paused: 'Resume',
        idleAria: 'Try a one-minute timer', runningAria: 'Stop the demo timer', pausedAria: 'Resume the demo timer' }
};
function demoState() { return ticking ? 'running' : (left < DEMO ? 'paused' : 'idle'); }
function updateDemoLabel() {
  const L = DEMO_LABELS[lang], s = demoState();
  demoLabel.textContent = L[s];
  demoBtn.setAttribute('aria-label', L[s + 'Aria']);
}
demoBtn.addEventListener('click', updateDemoLabel);
updateDemoLabel();
labelsReady = true;

/* ظهور الأقسام تحت الهيرو عند التمرير + بارالاكس خفيف للشمس */
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const revealEls = [...document.querySelectorAll('.reveal')];
const showReveal = el => el.classList.add('in');
if (reducedMotion || !('IntersectionObserver' in window)) revealEls.forEach(showReveal);
else {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { showReveal(e.target); io.unobserve(e.target); }
  }), { threshold: .01, rootMargin: '0px 0px -6% 0px' });
  revealEls.forEach(el => io.observe(el));
  /* شبكة أمان: لو المراقب ماشتغلش (قفزة سريعة/لقطة) المحتوى يظهر برضه */
  let revealTick = false;
  const revealFallback = () => {
    if (revealTick) return; revealTick = true;
    requestAnimationFrame(() => {
      revealTick = false;
      revealEls.forEach(el => {
        if (!el.classList.contains('in') && el.getBoundingClientRect().top < innerHeight * .94) showReveal(el);
      });
    });
  };
  addEventListener('scroll', revealFallback, { passive: true });
  addEventListener('resize', revealFallback);
  revealFallback();
}
if (!reducedMotion) {
  const sun = $('.sun');
  addEventListener('scroll', () => {
    if (sun) sun.style.translate = `0 ${Math.min(scrollY * .18, 90)}px`;
  }, { passive: true });
}

/* عدّاد أذكار تجريبي */
let tasbih = 0;
const tasbihBtn = $('#tasbihBtn');
if (tasbihBtn) tasbihBtn.addEventListener('click', () => {
  tasbih = tasbih >= 33 ? 0 : tasbih + 1;
  $('#tasbihCount').textContent = tasbih;
  $('#tasbihFill').style.width = (tasbih / 33 * 100) + '%';
});

/* ميكسر الأصوات — محرك التطبيق نفسه (audio-v3.js)، صامت لحد ما الزائر يضغط */
const mixerToggle = $('#mixerToggle'), mixerLabel = $('#mixerLabel');
let mixerOn = false;
function updateMixerLabel() {
  if (!mixerLabel) return;
  mixerLabel.textContent = mixerOn
    ? (lang === 'ar' ? 'أوقف الأصوات' : 'Stop sounds')
    : (lang === 'ar' ? 'شغّل الأصوات' : 'Play sounds');
  mixerToggle.setAttribute('aria-pressed', String(mixerOn));
}
function applyMixer() {
  if (!window.AudioV3) return;
  const sounds = {};
  document.querySelectorAll('[data-sound]').forEach(inp => sounds[inp.dataset.sound] = inp.value / 100);
  window.AudioV3.setAmbient({ enabled: mixerOn, masterVolume: .8, sounds });
}
if (mixerToggle) {
  mixerToggle.addEventListener('click', () => { mixerOn = !mixerOn; updateMixerLabel(); applyMixer(); });
  document.querySelectorAll('[data-sound]').forEach(inp =>
    inp.addEventListener('input', () => { if (mixerOn) applyMixer(); }));
  updateMixerLabel();
}

/* سما اليوم: الألوان بتتحرك تدريجيًا مع النزول (من غير خطف للتمرير) */
const daySection = $('.day');
if (daySection && !reducedMotion) {
  const skyTick = () => {
    const r = daySection.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight - r.top) / (r.height + innerHeight)));
    daySection.style.setProperty('--sky-pos', (p * 100) + '%');
  };
  addEventListener('scroll', skyTick, { passive: true });
  skyTick();
}

/* تمييز نسخة نظام الزائر + نسخ بصمات SHA-256 */
const ua = navigator.userAgent || '';
const visitorOS = /Android|iPhone|iPad|Mobile/i.test(ua) || (/Mac/i.test(ua) && navigator.maxTouchPoints>1) ? null : /Mac/i.test(ua) ? 'mac' : /Win/i.test(ua) ? 'windows' : null;
if(visitorOS==='mac'){
  const mac=$('.hero [data-dl="mac"]'), win=$('.hero [data-dl="installer"]');
  mac.classList.replace('btn-glass','btn-primary');
  win.classList.replace('btn-primary','btn-glass');
  win.before(mac);
}
if (visitorOS) document.querySelectorAll(`[data-os="${visitorOS}"] .os-badge`)
  .forEach(b => b.hidden = false);
document.querySelectorAll('.copy-btn').forEach(btn => btn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(btn.dataset.copy);
    const old = btn.textContent;
    btn.textContent = lang === 'ar' ? 'اتنسخت ✓' : 'Copied ✓';
    setTimeout(() => btn.textContent = old, 1600);
  } catch (_) {
    const range = document.createRange();
    range.selectNodeContents(btn.parentElement.querySelector('code'));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }
}));

/* جولة لقطات التطبيق: لقطة كبيرة بتبويبات + تكبير */
const SHOTS = [
  { light: 'assets/preview/6b1aee1a29f086.webp', dark: 'assets/preview/f30fc7c9f9015d.webp', cap: 'shot1', alt: 'shotAlt1' },
  { light: 'assets/preview/711eb0f19107ab.webp', dark: 'assets/preview/be70336f5c4ca4.webp', cap: 'shot2', alt: 'shotAlt2' },
  { light: 'assets/preview/aacb10d1f63e9d.webp', dark: 'assets/preview/1328e0e727b827.webp', cap: 'shot3', alt: 'shotAlt3' },
  { light: 'assets/preview/22613e0e411b28.webp', dark: 'assets/preview/ef29d650745181.webp', cap: 'shot4', alt: 'shotAlt4' },
  { light: 'assets/preview/48c6bff46e6ebc.webp', dark: 'assets/preview/ec21305ab6007f.webp', cap: 'shot5', alt: 'shotAlt5' },
  { light: 'assets/preview/72b9a80ccbe18b.webp', dark: 'assets/preview/4abff39ea9c9d9.webp', cap: 'shot6', alt: 'shotAlt6' },
  { light: 'assets/preview/5231eac3fbc794.webp', dark: 'assets/preview/e2f29da0524008.webp', cap: 'shot7', alt: 'shotAlt7' },
];
const BENEFIT = {
  ar: ['يومك كله في نظرة: المؤقّت والصلاة القادمة وملخص مهامك.','جلسات جاهزة للتركيز والاستراحة والاجتماعات.','مهامك بأوقاتها، والمتأخر منها بيبان فورًا.','مواقيت الصلوات الخمس وتنبيه قبل كل صلاة.','اقرأ أذكارك بعدّاد تكرار وحفظ لمكانك.','شوف استمراريتك وهدفك اليومي بيكبر.','شكّل ونيس وملابسه على ذوقك.'],
  en: ['Your whole day at a glance: timer, next prayer, task summary.','Ready sessions for focus, breaks and meetings.','Your tasks with their times, overdue ones stand out.','The five prayer times with a reminder before each.','Read your adhkar with a counter that remembers your place.','Watch your consistency and daily goal grow.','Style Wanees, his clothes your way.'] };
const AR_CAP = { shot1:'الشاشة الرئيسية', shot2:'جلسات التركيز', shot3:'جدول اليوم', shot4:'الصلاة والأذكار', shot5:'قارئ الأذكار', shot6:'الإحصائيات', shot7:'تخصيص المظهر' };
const AR_ALT_TOUR = {
  shotAlt1:'لقطة من تطبيق ونيس: الشاشة الرئيسية فيها مؤقت تركيز 25 دقيقة وملخص اليوم والصلاة القادمة',
  shotAlt2:'لقطة من تطبيق ونيس: صفحة جلسات التركيز بأنواع الجلسات مثل التركيز والاستراحة والاجتماع',
  shotAlt3:'لقطة من تطبيق ونيس: جدول اليوم بمهام مجدولة بأوقاتها وحالة إنجازها',
  shotAlt4:'لقطة من تطبيق ونيس: صفحة الصلاة والأذكار بمواقيت الصلوات الخمس',
  shotAlt5:'لقطة من تطبيق ونيس: قارئ الأذكار يعرض ذكرًا مع عدّاد التكرار',
  shotAlt6:'لقطة من تطبيق ونيس: صفحة الإحصائيات فيها نسبة إنجاز الهدف ورسم نشاط الأسبوع',
  shotAlt7:'لقطة من تطبيق ونيس: صفحة تخصيص مظهر ونيس واختيار ألوان الملابس' };
let tourIndex = 0;
const tourTabs = $('.tour-tabs'), tourImg = $('#tourImg'), tourCap = $('#tourCap'), tourBtn = $('#tourBtn');
const shotSrc = s => root.dataset.theme === 'dark' ? s.dark : s.light;
function renderTour() {
  const en = lang === 'en';
  tourTabs.innerHTML = '';
  SHOTS.forEach((s, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(i === tourIndex));
    b.tabIndex = i === tourIndex ? 0 : -1;
    b.textContent = en ? EN[s.cap] : AR_CAP[s.cap];
    b.addEventListener('click', () => { tourIndex = i; renderTour(); tourTabs.children[i].focus({preventScroll:true}); });
    b.addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home' && e.key !== 'End') return;
      e.preventDefault();
      const rtl = document.documentElement.dir === 'rtl';
      let n = tourIndex;
      if (e.key === 'Home') n = 0; else if (e.key === 'End') n = SHOTS.length - 1;
      else n = (tourIndex + ((e.key === 'ArrowRight') !== rtl ? 1 : -1) + SHOTS.length) % SHOTS.length;
      tourIndex = n; renderTour();
      tourTabs.children[n].focus();
    });
    tourTabs.appendChild(b);
  });
  const s = SHOTS[tourIndex];
  tourImg.src = shotSrc(s);
  tourImg.alt = en ? EN_ALT[s.alt] : AR_ALT_TOUR[s.alt];
  tourCap.textContent = en ? EN[s.cap] : AR_CAP[s.cap];
  document.getElementById('tourBenefit').textContent = BENEFIT[en ? 'en' : 'ar'][tourIndex];
  tourBtn.setAttribute('aria-label', (en ? 'Enlarge screenshot: ' : 'تكبير لقطة: ') + tourCap.textContent);
}
function syncShots() {
  renderTour();
  const bg = $('.desk-bg');
  if (bg) bg.src = root.dataset.theme === 'dark' ? bg.dataset.dark : bg.dataset.light;
  if (lb.open) showShot(lbIndex, false);
}
const lb = $('#lightbox'), lbImg = $('#lbImg'), lbCap = $('#lbCap');
let lbIndex = 0;
function showShot(i, focusClose = true) {
  lbIndex = (i + SHOTS.length) % SHOTS.length;
  tourIndex = lbIndex; renderTour();
  lbImg.src = tourImg.src; lbImg.alt = tourImg.alt;
  lbCap.textContent = tourCap.textContent;
  if (!lb.open) lb.showModal();
  if (focusClose) $('#lbClose').focus();
}
tourBtn.addEventListener('click', () => showShot(tourIndex));
$('#lbClose').addEventListener('click', () => lb.close());
$('#lbPrev').addEventListener('click', () => showShot(lbIndex - 1, false));
$('#lbNext').addEventListener('click', () => showShot(lbIndex + 1, false));
lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
lb.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') showShot(lbIndex - 1, false);
  if (e.key === 'ArrowRight') showShot(lbIndex + 1, false);
});
new MutationObserver(renderTour).observe(document.documentElement, { attributeFilter: ['lang'] });
renderTour();

/* ونيس العائم */
(()=>{
const q=s=>document.querySelector(s),pal=q('#pal'),btn=q('#palBtn'),img=q('#palImg'),say=q('#palSay'),time=q('#palTime');
const reducedPal=matchMedia('(prefers-reduced-motion: reduce)').matches;
const moments=[...document.querySelectorAll('#journey .moment-scene')].map(e=>{const im=e.querySelector('img');
  return {el:e.parentElement,src:reducedPal?(im.dataset.posterSrc||im.src):im.src}});
if(moments.length<6)return;
const H=[5,9,11,14,17,22];
const stops=[...moments,...['#wardrobe','#privacy','#download'].map((s,i)=>({el:q(s),src:moments[[1,5,3][i]].src}))];
const T={ar:{s:['صباح الخير. ابدأ على مهلك، والأذكار معاك.','يلا نرتّب اليوم. علّم على مهمة وأنا أشوف.','وقت التركيز. تحب تشغّل صوت مطر؟','قوم هات قهوتك، وأنا معاك.','كفاية قعدة، نتحرك شوية!','اليوم قرّب يخلص. بص على اللي عملته.','اختارلي لبس!','اللي بينّا يفضل على جهازك.','خلّيني أبدأ يومك معاك بكرة.'],task:'عاش! واحدة خلصت ✔',count:'تقبّل الله 🤍',sound:'أيوه كده، الجو بقى أهدى.',now:'الساعة عندك {t}. دوس عليّا أوديك لوقتها.',btn:'روح للحظة اللي بعدها',x:'إخفاء ونيس'},
en:{s:['Good morning. Take it slow, your adhkar are here.','Let’s plan the day. Tick a task.','Focus time. Some rain sounds?','Go get your coffee. I’m with you.','Enough sitting, let’s move!','Almost done. Look at what you did.','Pick me an outfit!','What’s ours stays on your device.','Let me start tomorrow with you.'],task:'Nice! One done ✔',count:'May it be accepted 🤍',sound:'That’s calmer.',now:'It’s {t} for you. Tap me to go to that moment.',btn:'Go to the next moment',x:'Hide Wanees'}};
const t=()=>T[document.documentElement.lang==='en'?'en':'ar'];
let cur=-1,hide,greet=true,gone=false,dragged=false;
const talk=m=>{say.textContent=m;say.classList.remove('off');clearTimeout(hide);hide=setTimeout(()=>say.classList.add('off'),innerWidth<600?3200:6000)};
const go=i=>stops[i].el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
const labels=()=>{btn.setAttribute('aria-label',t().btn);q('#palX').setAttribute('aria-label',t().x)};
let now=new Date();const mineIdx=()=>{const hr=now.getHours();return hr<5?5:Math.max(0,H.filter(h=>h<=hr).length-1)};let mine=mineIdx();
function update(){
  const mid=innerHeight*.55,tops=stops.map(s=>s.el.getBoundingClientRect().top);
  let i=0;tops.forEach((y,k)=>{if(y<mid)i=k});
  const dl=q('#download'),dlRect=dl?dl.getBoundingClientRect():null;
  const atDownload=dlRect&&dlRect.top<innerHeight*.75&&dlRect.bottom>0;
  const show=!gone&&!atDownload&&q('#stage').getBoundingClientRect().bottom<80;
  pal.classList.toggle('on',show);
  let h=H[Math.min(i,5)];
  if(i<5&&tops[0]<mid)h+=(H[i+1]-H[i])*Math.min(1,Math.max(0,(mid-tops[i])/(tops[i+1]-tops[i])));
  if(i>5)h=23;
  const running=q('#demoBtn').classList.contains('playing');
  const NAMES={ar:['الفجر','أول الشغل','تركيز عميق','استراحة','حركة وجو','آخر الليل','الملابس','الخصوصية','التحميل'],
  en:['Fajr','Start of work','Deep focus','Break','Movement','Late night','Wardrobe','Privacy','Download']};
  time.textContent=running?q('#timerText').textContent:NAMES[document.documentElement.lang==='en'?'en':'ar'][i];
  btn.style.setProperty('--d',running?q('#ring').style.getPropertyValue('--p'):(h-5)/18);
  if(!show)return;
  if(i!==cur){cur=i;img.src=stops[i].src;
    if(greet){greet=false;talk(t().now.replace('{t}',now.toLocaleTimeString(document.documentElement.lang==='en'?'en-GB':'ar-EG',{hour:'numeric',minute:'2-digit'})))}
    else talk(t().s[i])}
}
let raf;const tick=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(update)};
setInterval(()=>{now=new Date();mine=mineIdx()},30000);
addEventListener('scroll',tick,{passive:true});addEventListener('resize',tick);setInterval(tick,1000);
let first=true;
btn.addEventListener('click',()=>{if(dragged)return;if(first){first=false;go(mine)}else go((cur+1)%stops.length)});
let x=0,y=0;
btn.addEventListener('pointerdown',e=>{const sx=e.clientX-x,sy=e.clientY-y,r=pal.getBoundingClientRect(),ox=r.left-x,oy=r.top-y;dragged=false;btn.setPointerCapture(e.pointerId);
  const mv=v=>{const nx=Math.min(innerWidth-ox-r.width,Math.max(-ox,v.clientX-sx)),ny=Math.min(innerHeight-oy-r.height,Math.max(80-oy,v.clientY-sy));if(Math.hypot(nx-x,ny-y)>4)dragged=true;if(dragged){x=nx;y=ny;pal.style.translate=x+'px '+y+'px';say.classList.add('off')}};
  const up=()=>{btn.removeEventListener('pointermove',mv);btn.removeEventListener('pointerup',up);btn.removeEventListener('pointercancel',up)};
  btn.addEventListener('pointermove',mv);btn.addEventListener('pointerup',up);btn.addEventListener('pointercancel',up)});
const recall=document.createElement('button');recall.type='button';recall.className='pal-recall';
recall.innerHTML='<img alt="">';recall.querySelector('img').src=moments[0].src;
document.body.appendChild(recall);
const recallLabels=()=>recall.setAttribute('aria-label',document.documentElement.lang==='en'?'Bring Wanees back':'رجّع ونيس');
recallLabels();
q('#palX').addEventListener('click',()=>{gone=true;pal.classList.remove('on');recall.classList.add('on')});
recall.addEventListener('click',()=>{gone=false;recall.classList.remove('on');cur=-1;update()});
document.addEventListener('change',e=>{if(e.target.matches('#journey input[type=checkbox]')&&e.target.checked)talk(t().task)});
document.addEventListener('click',e=>{if(e.target.closest('#journey .moment-copy')){const m=e.target.closest('button,[role=button]');if(m)talk(m.closest('#mixer')?t().sound:t().count)}});
new MutationObserver(()=>{labels();recallLabels();cur=-1;tick()}).observe(document.documentElement,{attributeFilter:['lang']});
labels();update();
window.WaneesPal={talk};
document.addEventListener('wanees:demo-done',()=>{
  talk(document.documentElement.lang==='en'?'Minute done! That’s how a session ends with me. 🎉':'خلصت الدقيقة! كده الجلسة بتخلص معايا 🎉');
  pal.classList.add('on','celebrate');setTimeout(()=>pal.classList.remove('celebrate'),1800);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const colors=['#c84a14','#d97706','#f2c14e','#7a9e43','#8a6bb8'];
  for(let k=0;k<22;k++){const c=document.createElement('i');c.className='confetti';
    c.style.background=colors[k%colors.length];pal.appendChild(c);
    const a=Math.random()*Math.PI*2,d=70+Math.random()*90;
    c.animate([{transform:'translate(0,0) rotate(0)',opacity:1},
      {transform:`translate(${Math.cos(a)*d}px,${Math.sin(a)*d-50}px) rotate(${Math.random()*540}deg)`,opacity:0}],
      {duration:1100+Math.random()*500,easing:'cubic-bezier(.2,.8,.4,1)'}).onfinish=()=>c.remove();}
});
})();

/* لحظة الزائر الحقيقية: تحية + علامة «دلوقتي» على قوس اليوم + شمس القوس */
(function(){
  const H=[5,9,11,14,17,22], ids=['moment-fajr','moment-morning','moment-focus','moment-break','moment-move','moment-night'];
  const names={ar:['الفجر والأذكار','أول الشغل','التركيز العميق','الاستراحة','الحركة والجو','آخر الليل'],
               en:['fajr & adhkar','start of work','deep focus','break time','movement & weather','late night']};
  const greet={ar:['صباح الخير','نهارك سعيد','مساء الخير','ليلة هادية'],en:['Good morning','Good day','Good evening','Calm night']};
  let now=new Date(), hr=now.getHours()+now.getMinutes()/60;
  let idx=hr<5?5:Math.max(0,H.filter(x=>x<=hr).length-1);
  const chip=$('#nowChip');
  const render=()=>{
    const en=document.documentElement.lang==='en';
    const g=hr<5?greet[en?'en':'ar'][3]:hr<12?greet[en?'en':'ar'][0]:hr<17?greet[en?'en':'ar'][1]:hr<22?greet[en?'en':'ar'][2]:greet[en?'en':'ar'][3];
    const t=now.toLocaleTimeString(en?'en-GB':'ar-EG',{hour:'numeric',minute:'2-digit'});
    chip.innerHTML='<span class="pulse" aria-hidden="true"></span>'+g+(en?' — it’s ':' — الساعة عندك ')+t+
      (en?', your moment now is <a href="#'+ids[idx]+'">'+names.en[idx]+'</a>':'، ولحظتك دلوقتي <a href="#'+ids[idx]+'">'+names.ar[idx]+'</a>');
    chip.hidden=false;
    document.querySelectorAll('.arc-stops li').forEach((li,i)=>{
      li.classList.toggle('now',i===idx);
      let b=li.querySelector('.now-badge');
      if(i===idx){ if(!b){b=document.createElement('span');b.className='now-badge';li.querySelector('a').appendChild(b);}
        b.textContent=en?'Now':'دلوقتي'; }
      else if(b) b.remove();
    });
    const sun=document.querySelector('.arc-sun');
    if(sun){const p=Math.min(1,Math.max(0,(hr-5)/18));sun.style.insetInlineStart=(p*100)+'%';}
  };
  render();
  setInterval(()=>{now=new Date();hr=now.getHours()+now.getMinutes()/60;
    idx=hr<5?5:Math.max(0,H.filter(x=>x<=hr).length-1);render()},60000);
  new MutationObserver(render).observe(document.documentElement,{attributeFilter:['lang']});
})();

/* مؤشر صوت حي جنب زرار الخلطات */
(function(){
  const t=$('#mixerToggle'); if(!t)return;
  const eq=document.createElement('span');eq.className='eq';eq.setAttribute('aria-hidden','true');
  eq.innerHTML='<i></i><i></i><i></i><i></i><i></i>';t.after(eq);
  t.addEventListener('click',()=>setTimeout(()=>eq.classList.toggle('on',mixerOn),0));
})();

/* قائمة الموبايل + نسخ رابط التحميل */
(function(){
  const menuBtn=$('#menuBtn'), navLinks=$('#navLinks');
  if(menuBtn&&navLinks){
    menuBtn.addEventListener('click',()=>{
      const open=navLinks.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded',String(open));
    });
    navLinks.addEventListener('click',e=>{
      if(e.target.closest('a')){navLinks.classList.remove('open');menuBtn.setAttribute('aria-expanded','false');}
    });
    document.addEventListener('click',e=>{
      if(!e.target.closest('.nav')){navLinks.classList.remove('open');menuBtn.setAttribute('aria-expanded','false');}
    });
  }
  document.querySelectorAll('.copy-link').forEach(btn=>btn.addEventListener('click',async()=>{
    const url='https://salehmahmoud594.github.io/Wanees-Releases/#download';
    try{
      await navigator.clipboard.writeText(url);
      const old=btn.textContent;
      btn.textContent=lang==='en'?'Link copied ✓ — open it on your computer':'اتنسخ الرابط ✓ — افتحه على الكمبيوتر';
      setTimeout(()=>btn.textContent=old,2600);
    }catch(_){ location.href=url; }
  }));
})();

/* تشكيلات الملابس الخمسة — نفس بيانات وكود تلوين التطبيق */
(function(){
  const LOOKS={
    original:{hoodieColor:'red',pantsColor:'default',shoeColor:'default'},
    coast:{hoodieColor:'navy',pantsColor:'khaki',shoeColor:'white'},
    forest:{hoodieColor:'emerald',pantsColor:'charcoal',shoeColor:'brown'},
    sunset:{hoodieColor:'amber',pantsColor:'navy',shoeColor:'black'},
    lilac:{hoodieColor:'purple',pantsColor:'navy',shoeColor:'white'},
  };
  let profile={...LOOKS.original};
  function syncSelections(){
    document.querySelectorAll('[data-look],[data-garment] button').forEach(b =>
      b.setAttribute('aria-pressed',String(b.classList.contains('active'))));
  }
  syncSelections();
  const applyProfile=()=>{
    syncSelections();
    if(!window.AvatarRig)return;
    const stage=$('#wardrobeStage'); if(stage)window.AvatarRig.applyAppearance(stage,profile);
    const hero=$('#wanees'); if(hero)window.AvatarRig.applyAppearance(hero,profile);
    const palSpan=document.querySelector('#palBtn span');
    if(palSpan){const img=palSpan.querySelector('img');if(img){img.classList.add('scene-img');img.dataset.pose='work';}
      window.AvatarRig.applyAppearance(palSpan,profile);}
  };
  document.querySelectorAll('[data-look]').forEach(btn=>btn.addEventListener('click',()=>{
    document.querySelectorAll('[data-look]').forEach(b=>b.classList.toggle('active',b===btn));
    profile={...LOOKS[btn.dataset.look]};
    document.querySelectorAll('[data-garment]').forEach(g=>{
      g.querySelectorAll('button').forEach(b=>b.classList.toggle('active',profile[g.dataset.garment]===b.dataset.value));
    });
    applyProfile();
  }));
  document.querySelectorAll('[data-garment]').forEach(g=>{
    g.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{
      g.querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===b));
      document.querySelectorAll('[data-look]').forEach(x=>x.classList.remove('active'));
      profile={...profile,[g.dataset.garment]:b.dataset.value};
      applyProfile();
    }));
  });
})();

/* إيقاف حركات المشاهد البعيدة عن الشاشة + احترام تقليل الحركة */
(function(){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const imgs=[...document.querySelectorAll('img.anim-scene')];
  imgs.forEach(img=>{img.dataset.anim=img.getAttribute('src');
    img.dataset.poster=img.dataset.posterSrc||img.dataset.anim.replace('.webp','-poster.webp');});
  if(reduced){imgs.forEach(img=>img.src=img.dataset.poster);return;}
  if(!('IntersectionObserver' in window))return;
  const io=new IntersectionObserver(es=>es.forEach(e=>{
    const img=e.target, want=e.isIntersecting?img.dataset.anim:img.dataset.poster;
    if(img.getAttribute('src')!==want)img.src=want;
  }),{rootMargin:'240px'});
  imgs.forEach(img=>io.observe(img));
})();

/* أسماء قارئ الشاشة حسب اللغة */
(function(){
  const SOUND={rain:['مطر هادئ','Soft rain'],cafe:['مقهى هادئ','Cozy café'],ocean:['أمواج البحر','Ocean waves'],
    nature:['أصوات الطبيعة','Nature sounds'],whiteNoise:['ضوضاء بيضاء','White noise']};
  const GROUPS=[['.look-btns','تشكيلات ملابس جاهزة','Ready-made clothing presets'],

    ['.tour-tabs','شاشات التطبيق','App screens']];
  const GARMENT={hoodieColor:['هودي','Hoodie'],pantsColor:['بنطلون','Pants'],shoeColor:['حذاء','Shoes']};
  function apply(){
    const en=document.documentElement.lang==='en';
    document.querySelectorAll('[data-sound]').forEach(i=>{
      const n=SOUND[i.dataset.sound]; if(n)i.setAttribute('aria-label',n[en?1:0]);
    });
    GROUPS.forEach(([sel,ar,enT])=>{const el=document.querySelector(sel);
      if(el)el.setAttribute('aria-label',en?enT:ar);});
    document.querySelectorAll('[data-garment]').forEach(g=>{
      const name=GARMENT[g.dataset.garment];
      g.querySelectorAll('button').forEach(b=>{
        if(!b.dataset.arLabel)b.dataset.arLabel=b.getAttribute('aria-label');
        b.setAttribute('aria-label',en?`${name[1]} ${b.dataset.value}`:b.dataset.arLabel);
      });
    });
  }
  apply();
  new MutationObserver(apply).observe(document.documentElement,{attributeFilter:['lang']});
})();

// Keep the visitor's choice independent of the site theme.
const skies = [...document.querySelectorAll('[data-sky]')];
function setSky(mode) {
  $('#stage').dataset.view = mode;
  skies.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sky === mode)));
}
skies.forEach(b => b.addEventListener('click', () => setSky(b.dataset.sky)));
if (root.dataset.theme === 'dark') setSky('night');

const verifyFile = $('#verifyFile'), verdict = $('#verdict');
const checkCopy = {
  busy:['جاري مقارنة البصمة…','Comparing fingerprints…'],
  match:['✓ مطابق للإصدار الحالي','✓ Matches the current release'],
  miss:['البصمة مختلفة عن الإصدار الحالي. راجع الإصدار ومصدر التحميل قبل فتح الملف.','No match for this release. Check the version and download source before opening.'],
  error:['تعذّر فحص الملف هنا. قارن البصمة بالقائمة أدناه.','Could not check this file. Compare its SHA-256 with the list below.']
};
function showCheck(state, name = '') {
  verdict.dataset.result = state;
  verdict.dataset.name = name;
  verdict.textContent = checkCopy[state][root.lang === 'en' ? 1 : 0] + (name ? ' · ' + name : '');
}
new MutationObserver(() => {
  if (verdict.dataset.result) showCheck(verdict.dataset.result, verdict.dataset.name);
}).observe(root,{attributeFilter:['lang']});
verifyFile.addEventListener('change', async () => {
  const file = verifyFile.files[0];
  if (!file) return;
  verifyFile.value = '';
  if (!file.size || file.size > 350 * 1024 * 1024 || !/\.(exe|dmg)$/i.test(file.name)) return showCheck('error');
  verifyFile.disabled = true;
  showCheck('busy');
  try {
    const data = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
    const hash = Array.from(new Uint8Array(data), b => b.toString(16).padStart(2,'0')).join('');
    const row = [...document.querySelectorAll('.sha-row')].find(el => el.querySelector('code').textContent.trim() === hash);
    if (row) showCheck('match', row.querySelector('.sha-name').textContent);
    else showCheck('miss');
  } catch { showCheck('error'); }
  finally { verifyFile.disabled = false; }
});
