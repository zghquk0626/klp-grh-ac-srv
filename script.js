// ── LENIS + GSAP (single driver, delayed init, reduced-motion aware) ──
const REDUCE_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── META PIXEL (ViewContent in <head>; Contact/Schedule fired here) ──
let fbContactFired = false;
let fbLastSchedule = 0;
function fireFb(event, params) {
  try { if (typeof window.fbq === 'function') window.fbq('track', event, params); } catch (e) {}
}
document.addEventListener('click', function (e) {
  const el = e.target && e.target.closest
    ? e.target.closest('a[href*="wa.me"], a[href*="api.whatsapp.com"]')
    : null;
  if (!el) return;
  const now = Date.now();
  if (now - fbLastSchedule < 5000) return;
  fbLastSchedule = now;
  fireFb('Schedule');
});

// ── (Lenis smooth-scroll + scroll fade-in removed: native scroll, content always visible) ──

// ── 3D CAROUSEL LOGIC ──
const cards3D = Array.from(document.querySelectorAll('.t-card-3d'));
const total = cards3D.length;
let currentIndex = 0;

const carouselStates = {
  active: { x: 0, scale: 1, rotateY: 0, opacity: 1, zIndex: 3, z: 0 },
  next: { x: 300, scale: 0.85, rotateY: -12, opacity: 0.6, zIndex: 2, z: -150 },
  prev: { x: -300, scale: 0.85, rotateY: 12, opacity: 0.6, zIndex: 2, z: -150 },
  'hidden-right': { x: 540, scale: 0.7, rotateY: -20, opacity: 0, zIndex: 1, z: -250 },
  'hidden-left': { x: -540, scale: 0.7, rotateY: 20, opacity: 0, zIndex: 1, z: -250 }
};

function updateCarousel() {
  cards3D.forEach((card, i) => {
    const dist = (i - currentIndex + total) % total;
    let stateName = 'hidden-left';
    if (dist === 0) stateName = 'active';
    else if (dist === 1) stateName = 'next';
    else if (dist === total - 1) stateName = 'prev';
    else if (dist <= Math.floor(total / 2)) stateName = 'hidden-right';

    const target = carouselStates[stateName];
    card.classList.remove('active', 'next', 'prev', 'hidden-left', 'hidden-right');
    card.classList.add(stateName);
    card.style.zIndex = target.zIndex;
    card.style.pointerEvents = stateName === 'hidden-left' || stateName === 'hidden-right' ? 'none' : 'auto';

    gsap.killTweensOf(card);
    gsap.to(card, {
      '--card-x': `${target.x}px`,
      '--card-scale': target.scale,
      '--card-rotateY': `${target.rotateY}deg`,
      '--card-z': `${target.z}px`,
      opacity: target.opacity,
      duration: 0.55,
      ease: 'power3.out',
      overwrite: 'auto'
    });
  });
}

let carouselTimer = null;
function pauseCarouselAuto() { if (carouselTimer) { clearInterval(carouselTimer); carouselTimer = null; } }
function restartCarouselAuto() {
  pauseCarouselAuto();
  if (!cards3D.length || REDUCE_MOTION) return;
  carouselTimer = setInterval(function() { currentIndex = (currentIndex + 1) % total; updateCarousel(); }, 4500);
}

function moveCarousel(index) { currentIndex = index; updateCarousel(); restartCarouselAuto(); }
function prevCarousel() { currentIndex = (currentIndex - 1 + total) % total; updateCarousel(); restartCarouselAuto(); }
function nextCarousel() { currentIndex = (currentIndex + 1) % total; updateCarousel(); restartCarouselAuto(); }
function animateCarouselTo(index) {
  currentIndex = index;
  updateCarousel();
  restartCarouselAuto();
}
function handleTreatmentCardClick(index, event) {
  if (event && event.target && event.target.closest && event.target.closest('.t-card-read')) {
    return; // let the "Baca Selengkapnya" link navigate on its own
  }
  if (event) {
    event.preventDefault();
    event.stopPropagation();
  }

  if (window.innerWidth > 768) {
    moveCarousel(index);
    return;
  }

  window.location.href = ['skin-rejuvenation','clarity-texture','lifting-contouring','targeted-solutions','facial-experience'][index] + '.html';
}
if (typeof gsap !== 'undefined') { try { updateCarousel(); } catch (e) { console.warn('3D carousel init skipped:', e); } }

// Touch swipe for 3D carousel
(function() {
  const wrap = document.getElementById('carousel3D');
  if (!wrap) return;
  let startX = 0;
  let startY = 0;
  let isDragging = false;
  let isHorizontalSwipe = false;

  wrap.addEventListener('touchstart', e => {
    const touch = e.touches[0];
    startX = touch.clientX;
    startY = touch.clientY;
    isDragging = true;
    isHorizontalSwipe = false;
  }, { passive: true });

  wrap.addEventListener('touchmove', e => {
    if (!isDragging) return;
    const touch = e.touches[0];
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;

    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 10) {
      isHorizontalSwipe = true;
      e.preventDefault();
    }
  }, { passive: false });

  wrap.addEventListener('touchend', e => {
    if (!isDragging) return;
    isDragging = false;

    if (!isHorizontalSwipe) return;

    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 70) {
      dx < 0 ? animateCarouselTo((currentIndex + 1) % total) : animateCarouselTo((currentIndex - 1 + total) % total);
    }
  }, { passive: true });
})();

// ── 3D CAROUSEL AUTOPLAY (4.5s, pauses on hover/touch) ──
(function() {
  const wrap = document.getElementById('carousel3D');
  if (!wrap) return;
  wrap.addEventListener('mouseenter', pauseCarouselAuto);
  wrap.addEventListener('mouseleave', restartCarouselAuto);
  wrap.addEventListener('touchstart', pauseCarouselAuto, { passive: true });
  restartCarouselAuto();
})();

// ── FLICKITY TESTIMONIALS (INFINITE, lazily initialized + stylesheet injected near viewport) ──
(function() {
  const sliderEl = document.getElementById('tSlider');
  if (!sliderEl) return;
  const CSS_HREF = 'https://cdn.jsdelivr.net/npm/flickity@2/dist/flickity.min.css';
  let done = false;
  function injectFlickityCSS() {
    if (document.querySelector('link[data-flickity-css]')) return;
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = CSS_HREF;
    l.setAttribute('data-flickity-css', '');
    document.head.appendChild(l);
  }
  function initFlickity() {
    if (done) return;
    done = true;
    injectFlickityCSS();
    if (typeof Flickity !== 'undefined') {
      const flkty = new Flickity('#tSlider', {
        cellAlign: 'center',
        contain: true,
        wrapAround: true,
        autoPlay: 4500,
        prevNextButtons: false,
        pageDots: false
      });
      // Equalize card heights so shorter slides don't leave a ragged bottom edge
      function equalizeTestiHeights() {
        const cards = sliderEl.querySelectorAll('.t-slide-card');
        cards.forEach(c => { c.style.minHeight = ''; });
        let max = 0;
        cards.forEach(c => { max = Math.max(max, c.offsetHeight); });
        cards.forEach(c => { c.style.minHeight = max + 'px'; });
        flkty.resize();
      }
      // run after layout settles
      setTimeout(equalizeTestiHeights, 50);
      window.addEventListener('resize', equalizeTestiHeights);
    }
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { initFlickity(); io.disconnect(); }
    }, { rootMargin: '800px' });
    io.observe(sliderEl);
  } else {
    initFlickity();
  }
})();

// ── QUIZ LOGIC ──
const quizState = { q1: null, q2: null };

function pick(q, v) {
  if (q === 1) {
    quizState.q1 = v;
    goTo(2);
    return;
  }
  if (q === 2) {
    quizState.q2 = v;
    showResult();
    return;
  }
}

function goBack(fromQ){
  quizState.q2 = null;
  const prev = fromQ - 1;
  document.querySelectorAll('.qscreen').forEach(s => s.classList.remove('on'));
  document.querySelectorAll('.qdot').forEach((d,i) => d.classList.toggle('on', i < prev));
  document.getElementById('q' + prev).classList.add('on');
}

function goTo(n){
  document.querySelectorAll('.qscreen').forEach(s => s.classList.remove('on'));
  document.querySelectorAll('.qdot').forEach((d,i) => d.classList.toggle('on', i < n));
  document.getElementById('q'+n).classList.add('on');
}

function showResult(){
  const result = getQuizRecommendation(quizState.q1, quizState.q2);
  document.querySelectorAll('.qscreen').forEach(s => s.classList.remove('on'));
  document.querySelectorAll('.qdot').forEach(d => d.classList.add('on'));
  document.getElementById('resName').textContent = result.n;
  document.getElementById('resDesc').textContent = result.d;
  const msg = `Halo Revolushine, saya baru selesai Treatment Quiz di website revolushine.id [WEB-QUIZ] dengan rekomendasi: ${result.n}. Saya ingin konsultasi gratis dengan dr. Yoanita.`;
  document.getElementById('resWA').href = `https://wa.me/6287736386388?text=${encodeURIComponent(msg)}`;
  quizPromo.treatment = result.n;
  quizPromo.problems = getQuizProblemLabels();
  const promoBox = document.getElementById('qpromo');
  if (promoBox) promoBox.classList.remove('is-claiming', 'is-done');
  const promoWa = document.getElementById('qpromoOpenWa');
  if (promoWa) promoWa.removeAttribute('href');
  document.getElementById('qresult').classList.add('on');
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: 'quiz_complete', treatment: result.n });
}

function resetQuiz(){
  quizState.q1 = null;
  quizState.q2 = null;
  document.getElementById('qresult').classList.remove('on');
  document.querySelectorAll('.qscreen').forEach(s => s.classList.remove('on'));
  document.getElementById('q1').classList.add('on');
  document.querySelectorAll('.qdot').forEach((d,i) => d.classList.toggle('on', i===0));
}
function openQuiz(){ window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event: 'quiz_start' }); document.getElementById('quizOverlay').classList.add('open'); document.documentElement.classList.add('modal-lock'); }
function closeQuiz(){ document.getElementById('quizOverlay').classList.remove('open'); document.documentElement.classList.remove('modal-lock'); setTimeout(resetQuiz, 450); }

// ── MIDWAY QUIZ POPUP ──
function openQuizMidPopup(){ const el = document.getElementById('quizMidPopup'); if (el) el.hidden = false; }
function closeQuizMidPopup(){ const el = document.getElementById('quizMidPopup'); if (el) el.hidden = true; try { sessionStorage.setItem('quizMidShown','1'); } catch(e){} }
(function(){
  if (!document.getElementById('quizMidPopup')) return;
  if (sessionStorage.getItem('quizMidShown')) return;
  let shown = false;
  window.addEventListener('scroll', function(){
    if (shown) return;
    if (sessionStorage.getItem('quizMidShown')) return;
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    if (max > 0 && window.scrollY / max >= 0.45) {
      shown = true;
      openQuizMidPopup();
    }
  }, { passive: true });
})();

// ── EXIT INTENT POPUP ──
function openExitIntent(){ const el = document.getElementById('exitIntentPopup'); if (el) el.hidden = false; }
function closeExitIntent(){ const el = document.getElementById('exitIntentPopup'); if (el) el.hidden = true; try { sessionStorage.setItem('exitIntentShown','1'); } catch(e){} }
window.closeExitIntent = closeExitIntent;
(function(){
  if (!document.getElementById('exitIntentPopup')) return;
  if (sessionStorage.getItem('exitIntentShown')) return;
  let shown = false;
  function show(){ if (shown) return; if (sessionStorage.getItem('exitIntentShown')) return; shown = true; openExitIntent(); }
  document.addEventListener('mouseleave', function(e){ if (e.clientY <= 0) show(); });
  // mobile fallback: trigger near bottom
  window.addEventListener('scroll', function(){
    if (shown) return;
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    if (max > 0 && window.scrollY / max >= 0.8) show();
  }, { passive: true });
})();

// ── END-OF-QUIZ PROMO (free first consultation) ──
const quizPromo = { treatment: '', problems: '' };

function getQuizProblemLabels() {
  const labelKeys = { lines: 'q1a_main', volume: 'q1b_main', texture: 'q1c_main', glow: 'q1d_main', chubby: 'q1e_main', none: 'q2a_main', downtime: 'q2b_main' };
  const t = translations[currentLang] || translations.id;
  return [quizState.q1, quizState.q2]
    .filter(v => v && labelKeys[v])
    .map(v => t[labelKeys[v]])
    .join(', ');
}

function openFreeConsultWa(name) {
  const t = translations[currentLang] || translations.id;
  const msg = t.quiz_promo_wa
    .replace('{name}', name)
    .replace('{treatment}', quizPromo.treatment)
    .replace('{list}', quizPromo.problems);
  const url = 'https://wa.me/6287736386388?text=' + encodeURIComponent(msg);
  setChatCookie(CHAT_COOKIE.name, name);
  fireFb('Schedule');
  window.open(url, '_blank', 'noopener');
  const box = document.getElementById('qpromo');
  const openWa = document.getElementById('qpromoOpenWa');
  if (box) box.classList.add('is-done');
  if (openWa) openWa.href = url;
}

function claimFreeConsult() {
  const known = getChatCookie(CHAT_COOKIE.name);
  if (known) { openFreeConsultWa(known); return; }
  const box = document.getElementById('qpromo');
  const input = document.getElementById('qpromoNameInput');
  if (!box || !input) return;
  box.classList.add('is-claiming');
  setTimeout(() => input.focus(), 60);
}

function submitFreeConsultName() {
  const input = document.getElementById('qpromoNameInput');
  if (!input) return;
  const name = input.value.trim();
  if (!name) { input.focus(); return; }
  openFreeConsultWa(name);
}

// ── BURGER MENU ──
function toggleMobileMenu(){
  const btn = document.getElementById('burgerBtn');
  const menu = document.getElementById('mobileMenu');
  const isOpen = menu.classList.toggle('open');
  btn.classList.toggle('open', isOpen);
  isOpen ? document.documentElement.classList.add('modal-lock') : document.documentElement.classList.remove('modal-lock');
}

// Treatment data and modal functions loaded from js/treatment-data.js

// ── BEFORE / AFTER RESULTS ──
const resultsCases = [
  {
    before: 'img/revolushine-beforeafter/revolushine-beforefillerbibir.webp', after: 'img/revolushine-beforeafter/revolushine-afterfillerbibir.webp',
    en: { tagline: 'Lip Filler', title: 'Fuller Lips,<br>Naturally Defined.', copy: 'Lip filler is an injectable treatment that adds volume to the lips for a more balanced, proportionate look. Results are visible immediately once the procedure is complete.' },
    id: { tagline: 'Filler Bibir', title: 'Bibir Lebih Bervolume,<br>Terlihat Natural.', copy: 'Filler bibir adalah treatment injeksi pada area bibir yang bertujuan untuk menambah volume bibir sehingga terlihat lebih proporsional. Hasil filler bibir terlihat langsung ketika tindakan selesai dilakukan.' }
  },
  {
    before: 'img/revolushine-beforeafter/revolushine-beforescaracne.webp', after: 'img/revolushine-beforeafter/revolushine-afterscaracne.webp',
    en: { tagline: 'Scar & Acne Treatment', title: 'Smoother Skin,<br>Scars Minimized.', copy: 'Treatment designed to improve skin texture, minimize acne scars, and stimulate collagen production to enhance overall skin quality. Results typically appear gradually over several months. Repeated sessions are recommended for optimal results as advised by the doctor.' },
    id: { tagline: 'Scar Acne Treatment', title: 'Kulit Lebih Halus,<br>Bekas Minimal.', copy: 'Treatment yang bertujuan untuk memperbaiki tekstur kulit, menyamarkan berkas jerawat, merangsang produksi kolagen untuk membantu meningkatkan dan memperbaiki kualitas kulit. Hasil biasanya terlihat secara bertahap dalam beberapa bulan. Untuk hasil maksimal diperlukan pengulangan secara berkala sesuai saran dari dokter.' }
  },
  {
    before: 'img/revolushine-beforeafter/revolushine-beforefillerdagu.webp', after: 'img/revolushine-beforeafter/revolushine-afterfillerdagu.webp',
    en: { tagline: 'Chin Filler', title: 'Defined Contour,<br>No Surgery.', copy: 'Chin filler is an injectable treatment that adds volume and improves facial contour for a more proportionate appearance. Results are visible immediately once the procedure is complete.' },
    id: { tagline: 'Filler Dagu', title: 'Kontur Wajah Lebih Tegas,<br>Tanpa Operasi.', copy: 'Filler dagu adalah treatment injeksi pada area dagu yang bertujuan untuk menambah volume dan memperbaiki kontur wajah sehingga wajah terlihat lebih proporsional. Hasil filler dagu terlihat langsung ketika tindakan selesai dilakukan.' }
  },
  {
    before: 'img/revolushine-beforeafter/revolushine-beforeskinbooster.webp', after: 'img/revolushine-beforeafter/revolushine-afterskinbooster.webp',
    en: { tagline: 'Skinbooster', title: 'Glowing Skin,<br>From Within.', copy: 'Injectable treatment that improves skin quality — fading dark spots, brightening dull skin, and boosting elasticity — leaving skin healthier, more hydrated, and with longer-lasting makeup. Results are typically visible within 1–3 days after the procedure.' },
    id: { tagline: 'Skinbooster', title: 'Kulit Glowing,<br>Dari Dalam.', copy: 'Treatment injeksi yang bertujuan untuk membantu meningkatkan dan memperbaiki kualitas kulit, seperti menyamarkan noda hitam, mencerahkan kulit kusam, dan membuat kulit lebih kenyal, sehingga kulit tampak lebih sehat, lembap, dan makeup lebih tahan lama. Hasil biasanya terlihat dalam 1–3 hari setelah tindakan.' }
  },
  {
    before: 'img/revolushine-beforeafter/revolushine-beforehairplasma.webp', after: 'img/revolushine-beforeafter/revolushine-afterhairplasma.webp',
    en: { tagline: 'Hair Plasma', title: 'Fuller Hair,<br>Less Shedding.', copy: 'Hair Plasma treatment helps reduce hair loss, stimulate hair growth, and improve hair thickness and density. Results vary per individual and typically require multiple sessions before becoming visible after a few months.' },
    id: { tagline: 'Hair Plasma', title: 'Rambut Lebih Lebat,<br>Kerontokan Berkurang.', copy: 'Hair plasma adalah treatment yang bertujuan untuk membantu mengurangi kerontokan rambut, merangsang pertumbuhan rambut, dan meningkatkan ketebalan maupun kepadatan rambut. Hasil treatment bervariasi pada setiap individu dan biasanya memerlukan beberapa sesi agar hasilnya mulai terlihat setelah beberapa bulan.' }
  },
  {
    before: 'img/revolushine-beforeafter/revolushine-beforemelasma.webp', after: 'img/revolushine-beforeafter/revolushine-aftermelasma.webp',
    en: { tagline: 'Melasma Treatment', title: 'Pigmentation Faded,<br>Brighter Skin.', copy: 'Melasma injection treatment targets and reduces dark pigmentation on the face. Results vary between individuals and may require repeat sessions for optimal outcomes.' },
    id: { tagline: 'Melasma', title: 'Pigmen Teratasi,<br>Wajah Lebih Cerah.', copy: 'Melasma adalah treatment injeksi yang bertujuan untuk menyamarkan pigmen hitam di wajah. Hasil treatment dapat bervariasi pada setiap individu, dan butuh pengulangan treatment untuk hasil yang maksimal.' }
  },
  {
    before: 'img/revolushine-beforeafter/revolushine-beforelifu.webp', after: 'img/revolushine-beforeafter/revolushine-afterlifu.webp',
    en: { tagline: 'LIFU', title: 'Defined Contour,<br>No Needles.', copy: 'LIFU targets fat, tightens skin, stimulates collagen production, and provides a lifting effect — all without needles, minimal discomfort, and zero downtime. Results typically appear gradually over weeks to months as the body builds new collagen. For optimal results, periodic sessions are recommended as advised by the doctor.' },
    id: { tagline: 'LIFU', title: 'Wajah Lebih Tegas,<br>Tanpa Jarum.', copy: 'Lifu adalah treatment yang bertujuan untuk membakar lemak, mengencangkan kulit, merangsang produksi kolagen, mempertegas kontur wajah, dan memberikan efek lifting pada wajah. Tanpa jarum, minim rasa sakit, dan tanpa downtime. Hasil lifu biasanya terlihat secara bertahap dalam beberapa minggu hingga bulan, karena tubuh memerlukan waktu untuk membentuk kolagen baru. Untuk hasil maksimal diperlukan pengulangan secara berkala sesuai saran dari dokter.' }
  }
];

let activeCase = 0;

// Ensure the initial Before/After copy follows the active language on first load
// (resultsCases is defined after i18n.js runs its initial setLang()).
(function initBaCopy() {
  try {
    const c = resultsCases[activeCase];
    if (!c) return;
    const lang = (typeof currentLang !== 'undefined') ? currentLang : 'id';
    const d = c[lang] || c.en;
    const tagEl = document.getElementById('baTagline');
    const titleEl = document.getElementById('baTitle');
    const copyEl = document.getElementById('baCopy');
    if (tagEl) tagEl.textContent = d.tagline;
    if (titleEl) titleEl.innerHTML = d.title;
    if (copyEl) copyEl.textContent = d.copy;
  } catch (e) {}
})();

function preloadImage(src) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = src;
  });
}


function switchCase(i) {
  if (i === activeCase) return;
  activeCase = i;
  const c = resultsCases[i];
  const beforeImg = document.getElementById('baBeforeImg');
  const afterImg = document.getElementById('baAfterImg');
  const info = document.getElementById('baInfo');
  if (!beforeImg || !afterImg) return;
  beforeImg.closest('.ba-main').style.opacity = '0.5';
  if (info) info.style.opacity = '0.5';
  setTimeout(() => {
    const lang = typeof currentLang !== 'undefined' ? currentLang : 'id';
    const d = c[lang] || c.en;
    Promise.all([preloadImage(c.before), preloadImage(c.after)]).then(() => {
      beforeImg.src = c.before;
      afterImg.src = c.after;
      const beforeWebp = document.getElementById('baBeforeWebp');
      const afterWebp = document.getElementById('baAfterWebp');
      if (beforeWebp) beforeWebp.srcset = c.before.replace(/\.\w+$/, '.webp');
      if (afterWebp) afterWebp.srcset = c.after.replace(/\.\w+$/, '.webp');
      document.getElementById('baTagline').textContent = d.tagline;
      document.getElementById('baTitle').innerHTML = d.title;
      document.getElementById('baCopy').textContent = d.copy;
      document.querySelectorAll('.ba-thumb').forEach((t, idx) => t.classList.toggle('active', idx === i));
      beforeImg.closest('.ba-main').style.opacity = '1';
      if (info) info.style.opacity = '1';
      setSliderPos(50);
    });
  }, 220);
}


// ── DRAG COMPARISON SLIDER ──
(function() {
  const slider = document.getElementById('baSlider');
  if (!slider) return;
  const afterImg = document.getElementById('baAfterImg');
  const handle = document.getElementById('baHandle');
  const handleIcon = slider.querySelector('.ba-handle-icon');
  const hint = slider.querySelector('.ba-slide-hint');
  let dragging = false;
  let currentPct = 50;

  function setSliderPos(pct) {
    currentPct = Math.max(2, Math.min(98, pct));
    // Both images are identical absolute layers; only clip-path changes — no scale, no position shift
    afterImg.style.clipPath = 'inset(0 0 0 ' + currentPct + '%)';
    handle.style.left = currentPct + '%';
    if (handleIcon) { handleIcon.style.left = currentPct + '%'; }
    if (hint) hint.style.left = currentPct + '%';
  }

  function getPct(clientX) {
    const rect = slider.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * 100;
  }

  setSliderPos(50);

  slider.addEventListener('mousedown', e => { dragging = true; setSliderPos(getPct(e.clientX)); e.preventDefault(); });
  window.addEventListener('mousemove', e => { if (dragging) setSliderPos(getPct(e.clientX)); });
  window.addEventListener('mouseup', () => { dragging = false; });

  slider.addEventListener('touchstart', e => { dragging = true; setSliderPos(getPct(e.touches[0].clientX)); e.stopPropagation(); }, { passive: false });
  slider.addEventListener('touchmove', e => { if (dragging) { e.preventDefault(); e.stopPropagation(); setSliderPos(getPct(e.touches[0].clientX)); } }, { passive: false });
  slider.addEventListener('touchend', e => { dragging = false; e.stopPropagation(); }, { passive: true });

  window.setSliderPos = setSliderPos;
})();

// ── FAQ ACCORDION ──
function toggleFaq(btn) {
  const item = btn.closest('.faq-item');
  const isOpen = item.classList.contains('open');
  document.querySelectorAll('.faq-item.open').forEach(el => el.classList.remove('open'));
  if (!isOpen) item.classList.add('open');
}

// ── PROMO SLIDER ──
let promoIdx = 0;
const promoTotal = 4;
let promoTimer;

function goPromo(idx) {
  promoIdx = (idx + promoTotal) % promoTotal;
  const outer = document.querySelector('.promo-track-outer');
  const track = document.getElementById('promoTrack');
  if (track && outer) track.style.transform = 'translateX(-' + (promoIdx * outer.offsetWidth) + 'px)';
  document.querySelectorAll('.promo-dot').forEach((d, i) => d.classList.toggle('active', i === promoIdx));
}

function prevPromo() { clearInterval(promoTimer); goPromo(promoIdx - 1); startPromoAuto(); }
function nextPromo() { clearInterval(promoTimer); goPromo(promoIdx + 1); startPromoAuto(); }

function startPromoAuto() {
  promoTimer = setInterval(() => goPromo(promoIdx + 1), 4500);
}
if (document.getElementById('promoTrack')) {
  startPromoAuto();
  window.addEventListener('resize', () => { goPromo(promoIdx); });
}

(function() {
  const track = document.getElementById('promoTrack');
  if (!track) return;
  let sx = 0, sy = 0;
  track.addEventListener('touchstart', e => {
    sx = e.touches[0].clientX;
    sy = e.touches[0].clientY;
    clearInterval(promoTimer);
  }, { passive: true });
  track.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - sx;
    const dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 40) {
      dx < 0 ? nextPromo() : prevPromo();
    } else {
      startPromoAuto();
    }
  }, { passive: true });
})();

// ── PROMO LIGHTBOX ──
const promoImages = [
  'img/revolushine-promo/20260924_hyaluronicpromo.jpeg',
  'img/revolushine-promo/20260924_hyaluronicpromo2.jpeg',
  'img/revolushine-promo/rvl-promo-filler.jpg',
  'img/revolushine-promo/rvl-promo-prfl.jpg'
];
let plbIdx = 0;

function _plbRender() {
  const img = document.getElementById('plbImg');
  img.src = promoImages[plbIdx];
  document.querySelectorAll('.plb-dot').forEach((d, i) => d.classList.toggle('active', i === plbIdx));
  const wrap = document.querySelector('.plb-img-wrap');
  if (wrap) wrap.scrollTop = 0;
}

function openPromoModal(idx) {
  plbIdx = idx;
  _plbRender();
  document.getElementById('promoLightbox').classList.add('open');
  document.documentElement.classList.add('modal-lock');
}

function closePromoModal() {
  document.getElementById('promoLightbox').classList.remove('open');
  document.documentElement.classList.remove('modal-lock');
}

function promoModalPrev() { plbIdx = (plbIdx - 1 + promoImages.length) % promoImages.length; _plbRender(); }
function promoModalNext() { plbIdx = (plbIdx + 1) % promoImages.length; _plbRender(); }

const promoLightboxEl = document.getElementById('promoLightbox');
if (promoLightboxEl) {
  promoLightboxEl.addEventListener('click', function(e) {
    if (e.target === this) closePromoModal();
  });

  document.addEventListener('keydown', function(e) {
    if (!promoLightboxEl.classList.contains('open')) return;
    if (e.key === 'Escape') closePromoModal();
    if (e.key === 'ArrowLeft') promoModalPrev();
    if (e.key === 'ArrowRight') promoModalNext();
  });
}

(function() {
  if (!promoLightboxEl) return;
  let plbSx, plbSy;
  promoLightboxEl.addEventListener('touchstart', e => { plbSx = e.touches[0].clientX; plbSy = e.touches[0].clientY; }, { passive: true });
  promoLightboxEl.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - plbSx;
    const dy = e.changedTouches[0].clientY - plbSy;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 40) {
      dx < 0 ? promoModalNext() : promoModalPrev();
    }
  }, { passive: true });
})();

// Language switcher loaded from js/i18n.js

// Shared cookie helpers (used by the chat widget + end-of-quiz promo)
const CHAT_COOKIE = { name: 'rvChatName', loc: 'rvChatLoc', age: 31536000 };
function setChatCookie(key, value) {
  document.cookie = key + '=' + encodeURIComponent(value) + ';max-age=' + CHAT_COOKIE.age + ';path=/;SameSite=Lax' + (location.protocol === 'https:' ? ';Secure' : '');
}
function getChatCookie(key) {
  const match = document.cookie.split('; ').filter(p => p.indexOf(key + '=') === 0)[0];
  return match ? decodeURIComponent(match.slice(key.length + 1)) : '';
}

// ── AI CHAT WIDGET (v2.0 · replaces the free-consultation popup) ──
(function(){
  const bubbleEl = document.getElementById('chatBubble');
  if (!bubbleEl) return; // treatment pages: keep the WhatsApp float as-is

  const windowEl = document.getElementById('chatWindow');
  const msgsEl = document.getElementById('chatMessages');
  const inputEl = document.getElementById('chatInput');
  const floatWrap = document.querySelector('.whatsapp-float-wrap');
  const capsuleEl = document.getElementById('chatCapsule');
  const WA_NUMBER = '6287736386388';
  const TRIGGER = { timer: 60000, scroll: 0.3 };

  let started = false;
  let bubbleShown = false;
  let actionsEl = null;
  let capture = null; // { freetext, step: 'name'|'location', name, location }

  const waLink = t => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(t)}`;
  const cd = () => chatData[currentLang] || chatData.id;

  const timePeriod = () => {
    const h = new Date().getHours();
    if (h >= 5 && h < 11) return 'morning';
    if (h >= 11 && h < 15) return 'afternoon';
    if (h >= 15 && h < 18) return 'evening';
    return 'night';
  };
  const greeting = () => cd().greet[timePeriod()];

  // Trigger: swap the WhatsApp float for the pulsing chat bubble
  function showBubble() {
    if (bubbleShown) return;
    bubbleShown = true;
    bubbleEl.classList.add('show');
    if (floatWrap) floatWrap.classList.add('hide');
    setTimeout(() => {
      if (started || windowEl.classList.contains('open')) return;
      if (window.matchMedia('(max-width: 640px)').matches) showCapsule();
      else openChat();
    }, 650);
  }
  setTimeout(showBubble, TRIGGER.timer);
  window.addEventListener('scroll', function onScroll() {
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    if (max > 0 && window.scrollY / max >= TRIGGER.scroll) {
      showBubble();
      window.removeEventListener('scroll', onScroll);
    }
  }, { passive: true });

  // Narrow screens: a soft semitransparent capsule hints instead of auto-opening
  let capsuleTimer = null;
  function showCapsule() {
    if (!capsuleEl || capsuleEl.classList.contains('show') || windowEl.classList.contains('open')) return;
    capsuleEl.querySelector('.chat-capsule-text').textContent = cd().capsule;
    capsuleEl.classList.add('show');
    clearTimeout(capsuleTimer);
    capsuleTimer = setTimeout(hideCapsule, 9000);
  }
  function hideCapsule() {
    if (!capsuleEl) return;
    capsuleEl.classList.remove('show');
    clearTimeout(capsuleTimer);
  }
  function openCapsuleChat() {
    hideCapsule();
    bubbleEl.classList.add('show');
    openChat();
  }
  window.openCapsuleChat = openCapsuleChat;
  window.openChatFromFloat = function() {
    if (floatWrap) floatWrap.classList.add('hide');
    bubbleEl.classList.add('show');
    openChat();
  };
  if (capsuleEl) {
    capsuleEl.addEventListener('click', openCapsuleChat);
    capsuleEl.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCapsuleChat(); }
    });
  }

  // Rendering helpers
  function scrollDown() { msgsEl.scrollTop = msgsEl.scrollHeight; }

  function addMsg(text, user) {
    const div = document.createElement('div');
    div.className = 'chat-msg ' + (user ? 'chat-msg-user' : 'chat-msg-bot');
    div.textContent = text;
    msgsEl.appendChild(div);
    scrollDown();
  }

  function addTyping() {
    const div = document.createElement('div');
    div.className = 'chat-msg chat-msg-bot chat-typing';
    div.innerHTML = '<span class="c-dot"></span><span class="c-dot"></span><span class="c-dot"></span>';
    msgsEl.appendChild(div);
    scrollDown();
    return div;
  }

  function addCtaLink(url, label, intro) {
    const box = document.createElement('div');
    box.className = 'chat-msg chat-msg-bot chat-msg-link';
    if (intro) {
      const p = document.createElement('p');
      p.textContent = intro;
      box.appendChild(p);
    }
    const type = url.includes('instagram.com') ? 'ig' : (label.toLowerCase().includes('map') ? 'maps' : 'wa');
    const a = document.createElement('a');
    a.href = url;
    a.className = 'chat-cta';
    a.setAttribute('data-cta', type);
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = label;
    box.appendChild(a);
    msgsEl.appendChild(box);
    scrollDown();
  }

  function botSay(text, then) {
    const typing = addTyping();
    setTimeout(() => {
      typing.remove();
      if (text) addMsg(text);
      if (then) then();
    }, 650);
  }

  // Greeting + quick-reply buttons + free-text button
  function renderActions() {
    const d = cd();
    actionsEl = document.createElement('div');
    actionsEl.className = 'chat-actions';
    d.chips.forEach((c, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chat-chip';
      btn.textContent = c.label;
      btn._idx = i;
      btn.addEventListener('click', () => handleChip(btn, c));
      actionsEl.appendChild(btn);
    });
    const ft = document.createElement('button');
    ft.type = 'button';
    ft.className = 'chat-freetext';
    ft.textContent = d.freeTextBtn;
    ft.addEventListener('click', handleFreeText);
    actionsEl.appendChild(ft);
    msgsEl.appendChild(actionsEl);
    scrollDown();
  }

  function handleChip(btn, c) {
    started = true;
    capture = null; // abandon a pending name/location capture
    if (btn) { btn.disabled = true; btn.classList.add('done'); }
    pruneActions();
    const d = cd();
    if (c.wa) {
      botSay(c.reply, () => addCtaLink('https://wa.me/6287736386388', c.cta || d.waCta, c.handoff || d.handoffText));
    } else if (c.waMessage) {
      botSay(c.reply, () => addCtaLink(waLink(c.waMessage), c.cta || d.waCta, c.handoff || d.handoffText));
    } else {
      botSay(c.info, () => { if (c.url) addCtaLink(c.url, c.cta); });
    }
  }

  function pruneActions() {
    if (!actionsEl || !actionsEl.isConnected) return;
    if (actionsEl.querySelectorAll('.chat-chip:not(.done)').length === 0) actionsEl.remove();
  }

  function handleFreeText() {
    started = true;
    const d = cd();
    botSay(d.freeTextReply, () => inputEl.focus());
  }

  function matchAutoReply(text) {
    const t = text.toLowerCase().replace(/[^a-z0-9\s]/gi, ' ').replace(/\s+/g, ' ').trim();
    for (const r of cd().autoReplies) {
      if (r.keys.some(k => t.includes(k))) return r;
    }
    return null;
  }

  function composeWa(text, name, location) {
    return cd().compose.replace('{name}', name).replace('{location}', location).replace('{freetext}', text);
  }

  function handleTyped(text) {
    started = true;
    if (!fbContactFired) { fbContactFired = true; fireFb('Contact'); }
    addMsg(text, true);
    const d = cd();

    // Answering an in-progress name/location capture
    if (capture) {
      if (capture.step === 'name') {
        capture.name = text;
        setChatCookie(CHAT_COOKIE.name, text);
        capture.step = 'location';
        botSay(d.askLocation.replace('{name}', capture.name), () => inputEl.focus());
      } else {
        capture.location = text;
        setChatCookie(CHAT_COOKIE.loc, text);
        const url = waLink(composeWa(capture.freetext, capture.name, capture.location));
        capture = null;
        fireFb('Schedule');
        window.open(url, '_blank', 'noopener');
        botSay(null, () => addCtaLink(url, d.waCta, d.handoffText));
      }
      return;
    }

    // Known informational question → answer inline
    const hit = matchAutoReply(text);
    if (hit) {
      botSay(hit.info, () => { if (hit.url) addCtaLink(hit.url, hit.cta); });
      return;
    }

    // Unmatched free text → route to the team, asking only for what the cookie doesn't know
    const knownName = getChatCookie(CHAT_COOKIE.name);
    const knownLoc = getChatCookie(CHAT_COOKIE.loc);
    if (knownName && knownLoc) {
      const url = waLink(composeWa(text, knownName, knownLoc));
      fireFb('Schedule');
      window.open(url, '_blank', 'noopener');
      botSay(null, () => addCtaLink(url, d.waCta, d.handoffText));
      return;
    }
    capture = { freetext: text, name: knownName, location: knownLoc, step: knownName ? 'location' : 'name' };
    if (capture.step === 'name') {
      botSay(d.askName, () => inputEl.focus());
    } else {
      botSay(d.askLocation.replace('{name}', capture.name), () => inputEl.focus());
    }
  }

  // Open / close / toggle
  function openChat() {
    hideCapsule();
    windowEl.classList.add('open');
    bubbleEl.setAttribute('aria-expanded', 'true');
    bubbleEl.setAttribute('aria-label', 'Tutup chat');
    if (msgsEl.children.length === 0) {
      started = false;
      addMsg(greeting());
      renderActions();
    }
    setTimeout(() => inputEl.focus(), 250);
  }

  function closeChat() {
    windowEl.classList.remove('open');
    bubbleEl.setAttribute('aria-expanded', 'false');
    bubbleEl.setAttribute('aria-label', 'Chat dengan tim Aesthetic Clinic Revolushine');
  }

  window.toggleChat = () => windowEl.classList.contains('open') ? closeChat() : openChat();
  window.closeChat = closeChat;

  window.sendChat = function(e) {
    if (e) e.preventDefault();
    const msg = inputEl.value.trim();
    if (!msg) return false;
    inputEl.value = '';
    handleTyped(msg);
    return false;
  };

  // Keep placeholder/aria in sync with the active language
  inputEl.placeholder = cd().placeholder;
  if (capsuleEl) capsuleEl.querySelector('.chat-capsule-text').textContent = cd().capsule;
  document.addEventListener('langchange', () => {
    inputEl.placeholder = cd().placeholder;
    if (capsuleEl && capsuleEl.classList.contains('show')) capsuleEl.querySelector('.chat-capsule-text').textContent = cd().capsule;
    if (!started) {
      msgsEl.innerHTML = '';
      started = false;
      addMsg(greeting());
      renderActions();
    } else if (actionsEl && actionsEl.isConnected) {
      const d = cd();
      actionsEl.querySelectorAll('.chat-chip:not(.done)').forEach(btn => {
        const chip = d.chips[btn._idx];
        if (chip) btn.textContent = chip.label;
      });
      const ft = actionsEl.querySelector('.chat-freetext');
      if (ft) ft.textContent = d.freeTextBtn;
    }
  });
})();

// ── ACCESSIBILITY: MODAL FOCUS TRAP ──
(function() {
  function trapFocus(overlay) {
    if (!overlay) return null;
    const selector = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"]), input, textarea, select';
    const items = Array.prototype.filter.call(overlay.querySelectorAll(selector), el => el.getClientRects().length > 0);
    if (!items.length) return null;
    const first = items[0];
    const last = items[items.length - 1];
    const onKey = e => {
      if (e.key !== 'Tab') return;
      if (e.shiftKey) {
        if (document.activeElement === first || document.activeElement === overlay) { e.preventDefault(); last.focus(); }
      } else if (document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    };
    overlay.addEventListener('keydown', onKey);
    return () => overlay.removeEventListener('keydown', onKey);
  }

  let release = null;
  let lastFocus = null;

  const baseOpenQuiz = window.openQuiz, baseCloseQuiz = window.closeQuiz;
  const baseOpenPromo = window.openPromoModal, baseClosePromo = window.closePromoModal;

  window.openQuiz = function() {
    lastFocus = document.activeElement;
    if (baseOpenQuiz) baseOpenQuiz();
    const overlay = document.getElementById('quizOverlay');
    const closeBtn = overlay && overlay.querySelector('.qclose');
    if (closeBtn) closeBtn.focus();
    release = trapFocus(overlay);
  };
  window.closeQuiz = function() {
    if (baseCloseQuiz) baseCloseQuiz();
    if (release) { release(); release = null; }
    if (lastFocus) lastFocus.focus();
  };

  window.openPromoModal = function(index) {
    lastFocus = document.activeElement;
    if (baseOpenPromo) baseOpenPromo(index);
    const overlay = document.getElementById('promoLightbox');
    const closeBtn = overlay && overlay.querySelector('.plb-close');
    if (closeBtn) closeBtn.focus();
    release = trapFocus(overlay);
  };
  window.closePromoModal = function() {
    if (baseClosePromo) baseClosePromo();
    if (release) { release(); release = null; }
    if (lastFocus) lastFocus.focus();
  };
})();

// ── GTM CONVERSION EVENT: WhatsApp clicks ──
(function() {
  window.dataLayer = window.dataLayer || [];
  document.addEventListener('click', function(e) {
    const el = e.target && e.target.closest ? e.target.closest('a[href*="wa.me"], a[href*="api.whatsapp.com"]') : null;
    if (!el) return;
    const section = el.closest('section, header, footer, nav, .quiz-overlay, .whatsapp-float-wrap, .mobile-menu');
    const cta_location = section ? (section.id || section.className || 'page') : 'page';
    window.dataLayer.push({ event: 'whatsapp_click', cta_location: cta_location, item_name: (el.textContent || '').trim() });
  }, true);
})();
