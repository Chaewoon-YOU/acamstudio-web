/* ==========================================================================
   ACAM STUDIO — main.js (2026.12 cinematic renewal)
   Data-driven portfolio / 3D ring showcase / shutter FX / fields / form
   ========================================================================== */
(() => {
  'use strict';

  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  /* 세분화 카테고리 (portfolio.json items[].field 값과 1:1) */
  const FIELD = {
    tvc:       { label: 'TVC·브랜드필름',    en: 'BRAND FILM' },
    corporate: { label: '기업·병원 홍보',     en: 'CORPORATE' },
    campaign:  { label: 'NGO·공익캠페인',     en: 'CAMPAIGN' },
    shortform: { label: '매장·숏폼광고',      en: 'SHORTFORM' },
    event:     { label: '행사·스포츠',        en: 'EVENT' },
    live:      { label: '라이브·공연',        en: 'LIVE' },
    music:     { label: '뮤직비디오·프로필',   en: 'MUSIC & PROFILE' },
    motion:    { label: '3D·모션그래픽',       en: '3D & MOTION' },
    vr:        { label: '유튜브·VR 콘텐츠',    en: 'YOUTUBE & VR' },
    web:       { label: '웹·브랜드디자인',     en: 'WEB & DESIGN' }
  };
  const FIELD_ORDER = Object.keys(FIELD);
  const PAGE_SIZE = 12;
  const MAIL = 'acamstudio@naver.com';
  /* FormSubmit 활성화 후 발급된 주소 (이메일 주소를 페이지에 노출하지 않기 위한 값) */
  const FORM_ENDPOINT = 'https://formsubmit.co/ajax/680751af6ea3160509465e9b4cdff8a8';
  /* SELECTED WORKS 3D 링에 세울 작품 (portfolio.json의 실제 작업 id) */
  const SHOWCASE_IDS = ['w74', 'w39', 'w44', 'w13', 'w08', 'w04', 'w120', 'w86', 'w229', 'w33', 'w206', 'w23'];

  /* =====================================================================
     마케팅 설정 — data/marketing.json 에 ID를 넣으면 자동 활성화
     ===================================================================== */
  const MARKETING = { ga4: '', googleAds: '', metaPixel: '', naverAnalytics: '', naverAdscript: '', debug: false };
  const hasId = (v) => typeof v === 'string' && v.trim().length > 3;

  function track(name, params = {}) {
    try {
      if (window.gtag) window.gtag('event', name, params);
      if (window.fbq) window.fbq('trackCustom', name, params);
      if (window.wcs) { window.wcs_add && (window.wcs.inflow ? window.wcs_do() : null); }
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: name, ...params });
      if (MARKETING.debug) console.info('[acam:track]', name, params);
    } catch (e) { /* 추적 실패가 사이트 동작을 막지 않게 */ }
  }
  window.acamTrack = track;

  function initMarketing() {
    const { ga4, googleAds, metaPixel, naverAnalytics, naverAdscript } = MARKETING;

    if (hasId(ga4) || hasId(googleAds)) {
      const gid = hasId(ga4) ? ga4.trim() : googleAds.trim();
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      if (hasId(ga4)) window.gtag('config', ga4.trim(), { anonymize_ip: true });
      if (hasId(googleAds)) window.gtag('config', googleAds.trim());
      const s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(gid);
      document.head.appendChild(s);
    }

    if (hasId(metaPixel)) {
      !function (f, b, e, v, n, t, s) {
        if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
        if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
        t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
      }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', metaPixel.trim());
      window.fbq('track', 'PageView');
    }

    if (hasId(naverAnalytics)) {
      window.wcs_add = { wa: naverAnalytics.trim() };
      const s = document.createElement('script');
      s.src = '//wcs.naver.net/wcslog.js';
      s.async = true;
      s.onload = () => { if (window.wcs_do) window.wcs_do(); };
      document.head.appendChild(s);
    }
    if (hasId(naverAdscript)) {
      const s = document.createElement('script');
      s.src = '//script.mkt.naver.net/js/naver_ad_script.js?id=' + encodeURIComponent(naverAdscript.trim());
      s.async = true;
      document.head.appendChild(s);
    }
  }

  fetch('data/marketing.json', { cache: 'no-cache' })
    .then(r => (r.ok ? r.json() : {}))
    .then(cfg => { Object.assign(MARKETING, cfg || {}); })
    .catch(() => {})
    .finally(() => initMarketing());

  /* =====================================================================
     SHUTTER & FX
     ===================================================================== */
  const shutterEl = $('#shutter');
  let shutterBusy = false;

  function bootShutter() {
    const start = () => {
      document.body.classList.add('is-ready');
      document.body.classList.remove('is-loading');
      shutterEl && shutterEl.classList.add('is-open');
    };
    if (reduceMotion) { shutterEl && shutterEl.classList.add('is-open'); document.body.classList.add('is-ready'); document.body.classList.remove('is-loading'); return; }
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(start, 150)));
  }

  /* 셔터 닫힘 → mid() → 열림 (모달 전환 등) */
  function shutterSwap(mid, { quick = false, hold = 60 } = {}) {
    if (reduceMotion) { mid(); return; }
    if (!shutterEl) { mid(); return; }
    if (shutterBusy) return;
    shutterBusy = true;
    shutterEl.classList.toggle('is-quick', quick);
    shutterEl.classList.remove('is-open', 'is-snap');
    const closeMs = quick ? 260 : 500;
    setTimeout(() => {
      try { mid(); } catch (err) { console.error(err); }
      requestAnimationFrame(() => {
        shutterEl.classList.add('is-open');
        setTimeout(() => {
          shutterBusy = false;
          shutterEl.classList.remove('is-quick');
        }, quick ? 260 : 500);
      });
    }, closeMs + hold);
  }

  /* 짧은 카메라 셔터 블링크(덮지 않고 플래시+조리개 링만) */
  function shutterSnap() {
    if (reduceMotion || !shutterEl) return;
    shutterEl.classList.remove('is-snap');
    void shutterEl.offsetWidth;
    shutterEl.classList.add('is-snap');
    setTimeout(() => shutterEl.classList.remove('is-snap'), 640);
  }

  /* 필름 그레인 + 라이트리크 + 클릭 포커스 브래킷 + 커서 */
  function initFx() {
    if (reduceMotion) return;
    const w = document.createElement('div');
    w.className = 'fx';
    w.setAttribute('aria-hidden', 'true');
    w.innerHTML = '<div class="fx__leak a"></div><div class="fx__leak b"></div><canvas class="fx__grain"></canvas><div class="fx__glow"></div>';
    document.body.appendChild(w);

    const cv = w.querySelector('canvas');
    const ctx = cv.getContext('2d', { alpha: true });
    const SC = window.innerWidth > 900 ? 3 : 2;
    let GW = 0, GH = 0, img = null, buf = null, E = null;
    let seed = (Math.random() * 4294967295) >>> 0 || 1;

    function rs() {
      GW = Math.max(1, Math.ceil(window.innerWidth / SC));
      GH = Math.max(1, Math.ceil(window.innerHeight / SC));
      cv.width = GW; cv.height = GH;
      img = ctx.createImageData(GW, GH);
      buf = new Uint32Array(img.data.buffer);
      E = new Float32Array(GW * GH);
    }
    rs();
    window.addEventListener('resize', rs);

    function stamp(cx, cy, rad, amt) {
      const x0 = Math.max(0, Math.floor(cx - rad)), x1 = Math.min(GW - 1, Math.ceil(cx + rad));
      const y0 = Math.max(0, Math.floor(cy - rad)), y1 = Math.min(GH - 1, Math.ceil(cy + rad));
      const r2 = rad * rad;
      for (let y = y0; y <= y1; y++) {
        const dy = y - cy, row = y * GW;
        for (let x = x0; x <= x1; x++) {
          const dx = x - cx, d2 = dx * dx + dy * dy;
          if (d2 < r2) { const k = 1 - d2 / r2, i = row + x; let nv = E[i] + amt * k * k; E[i] = nv > 1 ? 1 : nv; }
        }
      }
    }

    function draw() {
      const n = GW * GH;
      let s = seed;
      for (let i = 0; i < n; i++) {
        s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
        let rv = ((s & 255) + ((s >>> 8) & 255) + ((s >>> 16) & 255)) / 3 | 0;
        let en = E[i], al = 7;
        if (en > 0.004) { al = 7 + en * 26; rv += (en * 46) | 0; if (rv > 255) rv = 255; E[i] = en * 0.84; }
        else if (en !== 0) { E[i] = 0; }
        buf[i] = (al << 24) | (rv << 16) | (rv << 8) | rv;
      }
      seed = s >>> 0 || 1;
      ctx.putImageData(img, 0, 0);
    }
    draw();

    let lastT = 0;
    (function tick(t) {
      if (!document.hidden && t - lastT > 84) { lastT = t; draw(); }
      requestAnimationFrame(tick);
    })(0);

    let px = -1, py = -1;
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const x = e.clientX / SC, y = e.clientY / SC;
      if (px >= 0) {
        const dx = x - px, dy = y - py, sp = Math.sqrt(dx * dx + dy * dy);
        if (sp > 0.4) {
          const st = Math.min(5, Math.ceil(sp * SC / 22));
          const am = Math.min(0.3, 0.05 + sp * SC * 0.006);
          for (let k = 1; k <= st; k++) stamp(px + dx * k / st, py + dy * k / st, 40 / SC, am / st * 1.3);
        }
      }
      px = x; py = y;
    }, { passive: true });
    window.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') stamp(e.clientX / SC, e.clientY / SC, 34 / SC, 0.26); }, { passive: true });
    window.addEventListener('pointerleave', () => { px = -1; });

    /* 클릭·터치 포커스 브래킷 + 블링크 */
    let lastShot = 0;
    window.addEventListener('click', (e) => {
      const now = performance.now();
      if (now - lastShot < 90) return;
      lastShot = now;
      const s = document.createElement('div');
      s.className = 'fx-shot';
      s.style.left = (e.clientX || window.innerWidth / 2) + 'px';
      s.style.top = (e.clientY || window.innerHeight / 2) + 'px';
      s.innerHTML = '<i></i><i></i><i></i><i></i>';
      const k = document.createElement('div');
      k.className = 'fx-blink';
      w.appendChild(k); w.appendChild(s);
      setTimeout(() => { if (s.parentNode) w.removeChild(s); if (k.parentNode) w.removeChild(k); }, 480);
    }, true);

    /* 데스크톱: 마우스 글로우 + 커스텀 커서 */
    if (isFine) {
      const cur = document.createElement('div');
      cur.className = 'fx-cursor';
      document.body.appendChild(cur);
      const glow = w.querySelector('.fx__glow');
      let tx = window.innerWidth / 2, ty = window.innerHeight / 2, cx = tx, cy = ty, live = false;
      window.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        tx = e.clientX; ty = e.clientY;
        if (!live) { live = true; cx = tx; cy = ty; cur.classList.add('on'); glow.style.opacity = '1'; }
      }, { passive: true });
      document.addEventListener('mouseleave', () => { cur.classList.remove('on'); glow.style.opacity = '0'; });
      (function loop() {
        cx += (tx - cx) * 0.16; cy += (ty - cy) * 0.16;
        cur.style.transform = 'translate(' + cx + 'px,' + cy + 'px)';
        glow.style.transform = 'translate(' + cx + 'px,' + cy + 'px)';
        requestAnimationFrame(loop);
      })();
      document.addEventListener('mouseover', (e) => {
        const t = e.target.closest && e.target.closest('.js-video, .ring-card, .card, .feat__media, .js-gallery');
        if (t) { cur.classList.add('big'); cur.textContent = (t.classList.contains('js-video') || t.classList.contains('ring-card')) ? 'PLAY' : 'VIEW'; }
        else { cur.classList.remove('big'); cur.textContent = ''; }
      });
    }
  }

  /* =====================================================================
     HEADER / PROGRESS / DRAWER
     ===================================================================== */
  const head = $('#siteHead');
  const bar = $('#progressBar');
  let scrollTick = false;
  const onScroll = () => {
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(() => {
      scrollTick = false;
      const y = window.scrollY || 0;
      head && head.classList.toggle('is-scrolled', y > 24);
      if (bar) {
        const h = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.width = (h > 0 ? Math.min(100, (y / h) * 100) : 0) + '%';
      }
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const burger = $('#burger');
  const drawer = $('#drawer');
  const setDrawer = (open) => {
    drawer.hidden = !open;
    burger.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    document.body.classList.toggle('is-locked', open);
  };
  burger && burger.addEventListener('click', () => { const opening = drawer.hidden; setDrawer(opening); if (opening) shutterSnap(); });
  $('#drawerClose') && $('#drawerClose').addEventListener('click', () => setDrawer(false));

  /* =====================================================================
     REVEAL / COUNTERS / HERO SLIDES
     ===================================================================== */
  const reveal = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-visible'); reveal.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -2% 0px', threshold: 0.01 }) : null;
  const observeReveal = (el) => {
    if (!el) return;
    if (reduceMotion || !reveal) { el.classList.add('is-visible'); return; }
    reveal.observe(el);
  };
  $$('[data-reveal], .reveal').forEach(observeReveal);
  window.addEventListener('load', () => setTimeout(() => {
    $$('.reveal').forEach(el => {
      if (!el.classList.contains('is-visible') && el.getBoundingClientRect().top < window.innerHeight) el.classList.add('is-visible');
    });
  }, 700));

  const counters = $$('[data-count]');
  if (counters.length && 'IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((es) => {
      es.forEach(e => {
        if (!e.isIntersecting) return;
        const el = e.target, target = Number(el.dataset.count || 0);
        const t0 = performance.now(), dur = 1300;
        const step = (t) => {
          const p = Math.min(1, (t - t0) / dur);
          el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
        io.unobserve(el);
      });
    }, { threshold: 0.55 });
    counters.forEach(el => io.observe(el));
  } else {
    counters.forEach(el => { el.textContent = el.dataset.count || el.textContent; });
  }

  const slides = $$('.hero__slide');
  if (slides.length > 1 && !reduceMotion) {
    let si = 0;
    setInterval(() => {
      slides[si].classList.remove('is-active');
      si = (si + 1) % slides.length;
      slides[si].classList.add('is-active');
    }, 6000);
  }

  /* =====================================================================
     MODALS / GALLERY / VIDEO
     ===================================================================== */
  const videoModal = $('#videoModal');
  const galleryModal = $('#galleryModal');
  const privacyModal = $('#privacyModal');
  const videoHolder = $('#videoHolder');

  function openModal(el) { el.hidden = false; document.body.classList.add('is-locked'); }
  function hideModal(el) { el.hidden = true; document.body.classList.remove('is-locked'); }

  function closeModalWithShutter(el) {
    if (el.hidden) return;
    shutterSwap(() => {
      if (el.id === 'videoModal' && videoHolder) videoHolder.innerHTML = '';
      hideModal(el);
    });
  }

  $$('.modal').forEach(m => {
    m.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeModalWithShutter(m); });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    $$('.modal').forEach(m => { if (!m.hidden && m.id !== 'privacyModal') closeModalWithShutter(m); });
    if (!drawer.hidden) setDrawer(false);
  });

  function playVideo(id, title) {
    track('view_portfolio_video', { video_id: id, video_title: title || '' });
    shutterSwap(() => {
      videoHolder.innerHTML = `<iframe src="https://www.youtube.com/embed/${esc(id)}?autoplay=1&rel=0&modestbranding=1&playsinline=1"
        title="${esc(title || '')}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
      $('#videoCaption').textContent = title || '';
      openModal(videoModal);
      $('#videoModal .modal__close')?.focus({ preventScroll: true });
    });
  }

  function showUnavailable(url) {
    shutterSwap(() => {
      videoHolder.innerHTML = `<div class="unavailable">현재 이 영상은 <b>비공개</b>로 전환되어 페이지에서 바로 재생되지 않습니다.<br>
        <a href="${esc(url)}" target="_blank" rel="noopener">YouTube에서 확인하기 ↗</a></div>`;
      $('#videoCaption').textContent = '비공개 영상';
      openModal(videoModal);
    });
  }

  /* gallery */
  let gallery = [], galIndex = 0;
  const renderGallery = () => {
    const item = gallery[galIndex];
    if (!item) return;
    $('#galImg').src = item.src;
    $('#galImg').alt = item.caption || '';
    $('#galCap').textContent = `${item.caption || ''}  (${galIndex + 1}/${gallery.length})`;
    $$('#galThumbs button').forEach((b, i) => b.classList.toggle('is-active', i === galIndex));
  };
  function openGallery(items, start = 0) {
    track('view_portfolio_gallery', { item_count: items.length });
    gallery = items; galIndex = start;
    $('#galThumbs').innerHTML = items.map((it, i) =>
      `<button type="button" data-i="${i}" aria-label="${esc(it.caption || i + 1)}"><img src="${esc(it.src)}" alt="" loading="lazy"></button>`).join('');
    $$('#galThumbs button').forEach(b => b.addEventListener('click', () => { galIndex = Number(b.dataset.i); renderGallery(); }));
    renderGallery();
    shutterSwap(() => { openModal(galleryModal); });
  }
  $('#galPrev')?.addEventListener('click', () => { galIndex = (galIndex - 1 + gallery.length) % gallery.length; renderGallery(); });
  $('#galNext')?.addEventListener('click', () => { galIndex = (galIndex + 1) % gallery.length; renderGallery(); });
  document.addEventListener('keydown', (e) => {
    if (galleryModal.hidden) return;
    if (e.key === 'ArrowLeft') $('#galPrev').click();
    if (e.key === 'ArrowRight') $('#galNext').click();
  });

  const FEATURED_TIMELINE = [
    { src: 'assets/img/works/textbook-01.jpg', caption: '표지 목업' },
    { src: 'assets/img/works/textbook-02.jpg', caption: '표지 + 내지 펼침' },
    { src: 'assets/img/works/textbook-03.jpg', caption: 'OX 퀴즈 · 활동지 펼침' },
    { src: 'assets/img/works/textbook-04.jpg', caption: '말린 내지' },
    { src: 'assets/img/works/textbook-05.jpg', caption: '표지 책장 넘김' }
  ];
  const bookBtn = $('.js-gallery');
  if (bookBtn) bookBtn.addEventListener('click', () => openGallery(FEATURED_TIMELINE, 0));
  const featVideo = $('.js-video');
  if (featVideo) featVideo.addEventListener('click', () => playVideo(featVideo.dataset.video, featVideo.dataset.title));

  /* privacy */
  $('#privacyOpen')?.addEventListener('click', (e) => { e.preventDefault(); openModal(privacyModal); });

  /* =====================================================================
     FIELDS (categories auto showcase)
     ===================================================================== */
  const fieldRows = $$('.field-row');
  let setDrawerPreview = () => {};
  let drawerCats = [];
  drawerCats = $$('#drawerCats [data-drawer-field]');
  const drawerPreviewImg = $('#drawerPreviewImg');

  setDrawerPreview = (key) => {
    if (!key) return;
    if (drawerPreviewImg && drawerPreviewImg.dataset.key !== key) {
      const row = fieldRows.find(r => r.dataset.field === key);
      if (row) { drawerPreviewImg.dataset.key = key; drawerPreviewImg.src = row.dataset.cover; }
    }
    drawerCats.forEach(b => b.classList.toggle('is-hot', b.dataset.drawerField === key));
  };

  if (fieldRows.length) {
    const fieldsWrap = $('#fieldsBody');
    const stageBox = $('#fieldStageImgs');
    const covers = fieldRows.map(r => r.dataset.cover);
    if (stageBox) {
      covers.forEach((src, i) => {
        if (i === 0) return;
        const im = document.createElement('img');
        im.src = src; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
        stageBox.appendChild(im);
      });
    }
    const stageImgs = stageBox ? $$('img', stageBox) : [];
    const fieldNo = $('#fieldNo'), fieldEn = $('#fieldEn'), fieldKo = $('#fieldKo'), capEl = $('.fields__cap');
    let fIdx = -1, hoverField = false, fieldTimer = null, fieldsInView = false;
    const mqDesktop = window.matchMedia('(min-width: 901px)');

    function showField(i) {
      if (i === fIdx || i < 0 || i >= fieldRows.length) return;
      fIdx = i;
      fieldRows.forEach((r, j) => { r.classList.toggle('is-active', j === i); r.setAttribute('aria-current', j === i ? 'true' : 'false'); });
      stageImgs.forEach((im, j) => im.classList.toggle('is-on', j === i));
      if (fieldNo) fieldNo.textContent = String(i + 1).padStart(2, '0');
      if (fieldEn) fieldEn.textContent = fieldRows[i].dataset.en;
      if (fieldKo) fieldKo.textContent = fieldRows[i].dataset.label;
      if (capEl) { capEl.classList.remove('swap'); void capEl.offsetWidth; capEl.classList.add('swap'); }
      setDrawerPreview(fieldRows[i].dataset.field);
    }
    function stopFieldTimer() { if (fieldTimer) { clearTimeout(fieldTimer); fieldTimer = null; } }
    function playFields() {
      stopFieldTimer();
      if (!mqDesktop.matches || !fieldsInView || hoverField || reduceMotion) return;
      fieldTimer = setTimeout(() => { showField((fIdx + 1) % fieldRows.length); playFields(); }, 3600);
    }
    fieldRows.forEach((r, i) => {
      r.addEventListener('mouseenter', () => { if (!mqDesktop.matches) return; hoverField = true; stopFieldTimer(); showField(i); });
      r.addEventListener('focus', () => showField(i));
    });
    fieldsWrap && fieldsWrap.addEventListener('mouseleave', () => { hoverField = false; playFields(); });

    let fTick = false;
    window.addEventListener('scroll', () => {
      if (mqDesktop.matches || fTick) return;
      fTick = true;
      requestAnimationFrame(() => {
        fTick = false;
        const c = window.innerHeight * 0.5;
        let best = 0, bd = 1e9;
        fieldRows.forEach((r, i) => {
          const b = r.getBoundingClientRect();
          if (b.bottom < 0 || b.top > window.innerHeight) return;
          const d = Math.abs(b.top + b.height / 2 - c);
          if (d < bd) { bd = d; best = i; }
        });
        showField(best);
      });
    }, { passive: true });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => { fieldsInView = es[0].isIntersecting; fieldsInView ? playFields() : stopFieldTimer(); }, { threshold: 0.12 }).observe(fieldsWrap || fieldRows[0]);
    } else { fieldsInView = true; playFields(); }
    const mqChange = () => { stopFieldTimer(); if (mqDesktop.matches) { showField(0); playFields(); } };
    mqDesktop.addEventListener ? mqDesktop.addEventListener('change', mqChange) : mqDesktop.addListener(mqChange);

    showField(0);
    if (!mqDesktop.matches) {
      // mobile: 첫 화면에서는 1번을 활성으로 두고 스크롤 시 갱신
      requestAnimationFrame(() => { if (fieldsWrap && fieldsWrap.getBoundingClientRect().top > window.innerHeight) showField(0); });
    }
  }

  /* field / drawer category clicks → filter works */
  $$('.field-row').forEach(a => a.addEventListener('click', (e) => {
    e.preventDefault();
    const k = a.dataset.field;
    setFilter(k, true);
    shutterSnap();
  }));
  drawerCats.forEach(b => {
    b.addEventListener('mouseenter', () => setDrawerPreview(b.dataset.drawerField));
    b.addEventListener('click', () => {
      const k = b.dataset.drawerField;
      setDrawer(false);
      setFilter(k, true);
      shutterSnap();
    });
  });

  /* =====================================================================
     PORTFOLIO
     ===================================================================== */
  const grid = $('#workGrid');
  const moreBtn = $('#moreBtn');
  const countEl = $('#workCount');
  let works = [];
  let filter = 'all';
  let shown = PAGE_SIZE;

  const thumbFallback = (e) => {
    const img = e.target;
    if (img.dataset.fb) return;
    img.dataset.fb = '1';
    if (img.src.includes('maxresdefault')) img.src = img.src.replace('maxresdefault', 'hqdefault');
    else img.closest('.card__media, .feat__media, .field__th')?.classList.add('is-empty');
  };
  /* maxresdefault 가 없는 영상은 120x90 회색 플레이스홀더가 로드돼
     error 이벤트가 안 걸릴 수 있어 naturalWidth 로도 확인한다. */
  const watchThumb = (img) => {
    img.addEventListener('error', thumbFallback);
    img.addEventListener('load', () => { if (img.naturalWidth <= 120) thumbFallback({ target: img }); });
    if (img.complete && img.naturalWidth <= 120) thumbFallback({ target: img });
  };
  document.querySelectorAll('img').forEach(watchThumb);

  const cardHTML = (w) => {
    const flag = w.isNew ? '<span class="card__flag card__flag--new">NEW</span>'
      : (w.unavailable ? '<span class="card__flag">비공개</span>' : '');
    const type = w.type === 'video' ? '▶' : (w.type === 'web' ? '↗' : '▣');
    const meta = [w.client, (FIELD[w.field] || {}).label, w.year].filter(Boolean).join(' · ');
    return `<button class="card" type="button" data-id="${esc(w.id)}" aria-label="${esc(w.title)} 열기">
      ${flag}
      <span class="card__media"><img src="${esc(w.thumb)}" alt="${esc(w.title)}${w.client ? ' — ' + esc(w.client) : ''}" loading="lazy" decoding="async"><span class="card__type" aria-hidden="true">${type}</span></span>
      <span class="card__body"><span class="card__title">${esc(w.title)}</span><span class="card__meta">${esc(meta)}</span></span>
    </button>`;
  };

  function openWork(w) {
    if (w.type === 'video') {
      if (w.unavailable) return showUnavailable(w.url);
      return playVideo(w.videoId, w.title);
    }
    if (w.type === 'web') { window.open(w.url, '_blank', 'noopener'); return; }
    if (w.type === 'gallery' && w.gallery) return openGallery(w.gallery, 0);
  }

  function paint() {
    if (!grid) return;
    const list = filter === 'all' ? works : works.filter(w => w.field === filter);
    const slice = list.slice(0, shown);
    grid.innerHTML = slice.map(cardHTML).join('');
    grid.querySelectorAll('img').forEach(watchThumb);
    $$('.card', grid).forEach(btn => btn.addEventListener('click', () => {
      const w = works.find(x => x.id === btn.dataset.id);
      if (w) openWork(w);
    }));
    if (countEl) countEl.innerHTML = `<b>${slice.length}</b> / ${list.length} WORKS`;
    if (moreBtn) moreBtn.classList.toggle('is-hidden', shown >= list.length || list.length === 0);
    $$('[data-count-for]').forEach(el => {
      const k = el.dataset.countFor;
      el.textContent = k === 'all' ? works.length : works.filter(w => w.field === k).length;
    });
  }

  function scrollToWorks() {
    /* 필터를 고른 직후에는 섹션 맨 위가 아니라 필터 칩·그리드가 바로 보이도록 이동 */
    const t = $('#works .filters') || $('#works');
    if (!t) return;
    const top = t.getBoundingClientRect().top + window.scrollY - (head ? head.offsetHeight : 0) - 14;
    window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  function setFilter(k, scroll) {
    if (k !== 'all' && !FIELD[k]) k = 'all';
    track('filter_portfolio', { category: k });
    filter = k; shown = PAGE_SIZE;
    $$('.chip').forEach(c => {
      const on = c.dataset.filter === k;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-selected', String(on));
    });
    /* 모바일 가로 스크롤 칩 바에서 선택한 칩이 가운데 보이도록 */
    const chipBar = $('.filters'), activeChip = $('.chip.is-active');
    if (chipBar && activeChip && chipBar.scrollWidth > chipBar.clientWidth) {
      const fr = chipBar.getBoundingClientRect(), cr = activeChip.getBoundingClientRect();
      chipBar.scrollTo({ left: chipBar.scrollLeft + (cr.left - fr.left) - (chipBar.clientWidth - cr.width) / 2, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
    paint();
    if (scroll) scrollToWorks();
  }

  $$('.chip').forEach(c => c.addEventListener('click', () => { setFilter(c.dataset.filter); shutterSnap(); }));
  moreBtn && moreBtn.addEventListener('click', () => { shown += PAGE_SIZE; paint(); track('load_more_works', { shown }); });

  /* =====================================================================
     SELECTED WORKS — 3D CSS RING
     ===================================================================== */
  let ringInited = false;
  function initRing() {
    if (ringInited) return;
    const ring = $('#ring'), stage = $('#ringStage'), tilt = $('#ringTilt'), trackEl = $('#ringTrack'), dotsEl = $('#ringDots');
    if (!ring || !stage || !trackEl) return;
    const items = SHOWCASE_IDS.map(id => works.find(w => w.id === id)).filter(Boolean);
    if (items.length < 3) { ring.style.display = 'none'; return; }
    ringInited = true;
    const N = items.length, step = (2 * Math.PI) / N;

    trackEl.innerHTML = items.map((w, i) =>
      `<button class="ring-card" type="button" data-id="${esc(w.id)}" data-i="${i}" style="--i:${i}" aria-label="${esc(w.title)} 열기" tabindex="-1">
        <img src="${esc(w.thumb)}" alt="${esc(w.title)}${w.client ? ' — ' + esc(w.client) : ''}" loading="lazy" decoding="async">
      </button>`).join('');
    if (dotsEl) {
      dotsEl.innerHTML = items.map((w, i) =>
        `<button type="button" role="tab" aria-selected="${i === 0}" data-i="${i}" aria-label="${i + 1}번째 작품: ${esc(w.title)}"></button>`).join('');
    }
    const cards = $$('.ring-card', trackEl);
    const dots = dotsEl ? $$('button', dotsEl) : [];
    cards.forEach(c => c.querySelectorAll('img').forEach(watchThumb));

    trackEl.style.setProperty('--step', step + 'rad');
    function sizeRing() {
      const cw = cards[0] ? cards[0].offsetWidth : 260;
      const r = Math.max(cw * 1.5, (cw * 1.12) / (2 * Math.tan(Math.PI / N)));
      trackEl.style.setProperty('--r', Math.round(r) + 'px');
    }
    sizeRing();
    window.addEventListener('resize', sizeRing);
    setTimeout(sizeRing, 250);

    const ringCat = $('#ringCat'), ringName = $('#ringName');
    let ang = 0, targetAng = null, dragging = false, dragMoved = 0, lastX = 0, lastVel = 0;
    let hover = false, visible = false, pausedUntil = 0, cur = -1, ignoreClickUntil = 0, rafId = null, lastT = 0;

    function setFront(i) {
      i = ((i % N) + N) % N;
      if (i === cur) return;
      cur = i;
      cards.forEach((c, j) => c.classList.toggle('is-front', j === i));
      dots.forEach((d, j) => { d.classList.toggle('is-active', j === i); d.setAttribute('aria-selected', j === i ? 'true' : 'false'); });
      const w = items[i], f = FIELD[w.field] || { label: '' };
      if (ringCat) ringCat.textContent = f.label;
      if (ringName) ringName.textContent = w.title;
    }

    function frame(now) {
      rafId = null;
      if (!visible || document.hidden) return;
      if (!lastT) lastT = now;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
      lastT = now;
      if (!dragging) {
        if (targetAng !== null) {
          ang += (targetAng - ang) * Math.min(1, dt * 9);
          if (Math.abs(targetAng - ang) < 0.002) { ang = targetAng; targetAng = null; }
        } else if (!reduceMotion && now > pausedUntil && !hover) {
          ang += 0.12 * dt;
        }
      }
      trackEl.style.setProperty('--ang', ang.toFixed(4) + 'rad');
      setFront(Math.round(-ang / step));
      rafId = requestAnimationFrame(frame);
    }
    function startRing() { if (rafId == null && visible && !document.hidden) { lastT = 0; rafId = requestAnimationFrame(frame); } }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => {
        visible = es[0].isIntersecting;
        if (visible) startRing();
      }, { rootMargin: '120px' }).observe(ring);
    } else { visible = true; startRing(); }
    document.addEventListener('visibilitychange', () => { if (!document.hidden && visible) startRing(); });

    /* 포인터 캡처를 쓰지 않는다 — 캡처하면 click 대상이 카드가 아닌 stage로 바뀌어 카드 클릭이 막힌다.
       드래그는 window의 pointermove로 이어 받는다. */
    stage.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      dragging = true; dragMoved = 0; lastX = e.clientX; lastVel = 0; targetAng = null;
      stage.classList.add('is-drag');
    });
    window.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      dragMoved += Math.abs(dx);
      const delta = dx * 0.0055;
      ang += delta; lastVel = delta;
    }, { passive: true });
    stage.addEventListener('pointermove', (e) => {
      if (dragging || !isFine || reduceMotion) return;
      const rc = stage.getBoundingClientRect();
      const px = (e.clientX - rc.left) / rc.width - 0.5;
      const py = (e.clientY - rc.top) / rc.height - 0.5;
      if (tilt) {
        tilt.style.setProperty('--rx', (-py * 5).toFixed(2) + 'deg');
        tilt.style.setProperty('--rz', (px * 2.2).toFixed(2) + 'deg');
      }
    });
    function endDrag() {
      if (!dragging) return;
      dragging = false;
      stage.classList.remove('is-drag');
      if (dragMoved > 6) {
        targetAng = Math.round((ang + lastVel * 5) / step) * step;
        pausedUntil = performance.now() + 1500;
        ignoreClickUntil = performance.now() + 140;
      }
    }
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    stage.addEventListener('pointerenter', (e) => { if (isFine && e.pointerType !== 'touch') hover = true; });
    stage.addEventListener('pointerleave', () => {
      hover = false;
      if (!dragging && tilt) { tilt.style.setProperty('--rx', '0deg'); tilt.style.setProperty('--rz', '0deg'); }
    });

    function spin(dir) { /* dir: +1 next, -1 prev */
      const base = Math.round(ang / step) * step;
      targetAng = base - dir * step;
      pausedUntil = performance.now() + 2600;
    }
    $('#ringNext')?.addEventListener('click', () => spin(1));
    $('#ringPrev')?.addEventListener('click', () => spin(-1));
    dots.forEach(d => d.addEventListener('click', () => {
      const i = Number(d.dataset.i);
      let t = -i * step;
      t += Math.round((ang - t) / (2 * Math.PI)) * 2 * Math.PI;
      targetAng = t; pausedUntil = performance.now() + 3000;
    }));
    ring.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); spin(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); spin(-1); }
    });
    cards.forEach(c => c.addEventListener('click', () => {
      if (performance.now() < ignoreClickUntil) return;
      const w = items[Number(c.dataset.i)];
      if (w) openWork(w);
    }));

    setFront(0);
  }

  fetch('data/portfolio.json', { cache: 'no-cache' })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => {
      works = d.items || [];
      // field 값이 없는 예전 데이터가 와도 비어 있지 않게 보정
      works.forEach(w => { if (!w.field) w.field = (w.category === 'video' ? 'corporate' : w.category); });
      paint();
      initRing();
    })
    .catch(() => {
      if (grid) grid.innerHTML = '<p style="color:#a59e92;grid-column:1/-1">포트폴리오 데이터를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.</p>';
    });

  /* =====================================================================
     CLIENTS / CAREER
     ===================================================================== */
  const logoWall = $('#logoWall');
  fetch('data/clients.json', { cache: 'no-cache' })
    .then(r => r.json())
    .then(d => {
      if (!logoWall) return;
      logoWall.innerHTML = (d.clients || []).map(c =>
        `<div class="logo-cell"><img src="assets/img/clients/${esc(c.file)}?v=20261216x" alt="${esc(c.name)}" loading="lazy" decoding="async"></div>`).join('');
    })
    .catch(() => { if (logoWall) logoWall.innerHTML = ''; });

  fetch('data/career.json', { cache: 'no-cache' })
    .then(r => r.json())
    .then(d => {
      const list = $('#careerList');
      if (list) {
        list.innerHTML = (d.years || []).map(y => `
          <div class="career__row">
            <div class="career__year">${esc(y.year)}</div>
            <div class="career__body">
              <p class="career__group">${esc(y.group || '')}</p>
              <ul class="career__items">${(y.items || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul>
            </div>
          </div>`).join('');
        list.classList.add('is-visible');
      }
      const aw = $('#awardList'), le = $('#lectureList'), ln = $('#lectureNote'), mo = $('#mouList');
      if (aw) aw.innerHTML = (d.awards || []).map(t => `<li>${esc(t)}</li>`).join('');
      if (le) le.innerHTML = (d.lectures || []).map(t => `<li>${esc(t)}</li>`).join('');
      if (ln) ln.textContent = d.lectureNote || '';
      if (mo) mo.innerHTML = (d.mou || []).map(t => `<li>${esc(t)}</li>`).join('');
    })
    .catch(() => {});

  /* =====================================================================
     INQUIRY FORM
     ===================================================================== */
  const form = $('#inquiryForm');
  const formError = $('#formError');
  const formValidate = $('#formValidate');
  const done = $('#formDone');
  const submitBtn = $('#submitBtn');
  const formHint = $('#formHint');
  const HINT_DEFAULT = formHint ? formHint.textContent : '';

  if (form) {
    const mailtoFallback = (data) => {
      const body = [
        `이름: ${data.name}`,
        `연락처: ${data.phone || '-'}`,
        `이메일: ${data.email || '-'}`,
        `프로젝트: ${data.category}`,
        `예상 예산: ${data.budget}`,
        '',
        data.message
      ].join('\n');
      return `mailto:${MAIL}?subject=${encodeURIComponent('[프로젝트 문의] ' + data.category + ' — ' + data.name)}&body=${encodeURIComponent(body)}`;
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      formError.hidden = true;
      formValidate.hidden = true;

      const data = {
        name: $('#fName').value.trim(),
        phone: $('#fPhone').value.trim(),
        email: $('#fEmail').value.trim(),
        budget: $('#fBudget').value,
        category: (form.querySelector('input[name="category"]:checked') || {}).value || '영상',
        message: $('#fMessage').value.trim()
      };
      const agree = $('#fAgree').checked;

      const invalid = (msg, el) => { formValidate.textContent = msg; formValidate.hidden = false; el.focus(); return; };
      if (!data.name) return invalid('이름을 입력해 주세요.', $('#fName'));
      if (!data.phone && !data.email) return invalid('연락처와 이메일 중 하나 이상 입력해 주세요.', $('#fPhone'));
      if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return invalid('이메일 형식을 확인해 주세요.', $('#fEmail'));
      if (!data.message) return invalid('문의 내용을 입력해 주세요.', $('#fMessage'));
      if (!agree) return invalid('개인정보 수집 및 이용에 동의해 주세요.', $('#fAgree'));

      submitBtn.disabled = true;
      form.classList.add('is-sending');
      if (formHint) formHint.textContent = '전송 중입니다…';

      const payload = {
        ...data,
        _subject: `[에이캠스튜디오] 프로젝트 문의 — ${data.category} / ${data.name}`,
        _template: 'table',
        _captcha: 'false',
        _replyto: data.email || undefined
      };

      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 20000);
      const slowTimer = setTimeout(() => {
        if (formHint) formHint.textContent = '전송이 조금 지연되고 있습니다. 잠시만 기다려 주세요…';
      }, 6000);

      try {
        const res = await fetch(FORM_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(payload),
          signal: ctrl.signal
        });
        const result = await res.json().catch(() => ({}));
        const accepted = result && (result.success === true || String(result.success).toLowerCase() === 'true');
        if (!res.ok || !accepted) throw new Error((result && result.message) || ('HTTP ' + res.status));

        track('generate_lead', { category: data.category, budget: data.budget, method: 'form' });
        form.hidden = true;
        done.hidden = false;
        done.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
        shutterSnap();
      } catch (err) {
        const m = $('#errorMailto');
        if (m) m.href = mailtoFallback(data);
        formError.hidden = false;
        formError.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      } finally {
        clearTimeout(timer);
        clearTimeout(slowTimer);
        if (formHint) formHint.textContent = HINT_DEFAULT;
        submitBtn.disabled = false;
        form.classList.remove('is-sending');
      }
    });

    ['#fName', '#fPhone', '#fMessage', '#fEmail'].forEach(sel => {
      const el = $(sel);
      if (el) el.addEventListener('input', () => { if (formValidate) formValidate.hidden = true; });
    });
    $('#fAgree')?.addEventListener('change', () => { if (formValidate) formValidate.hidden = true; });

    $('#formReset')?.addEventListener('click', () => {
      form.reset();
      form.hidden = false;
      done.hidden = true;
      formError.hidden = true;
      $('#fName').focus();
    });
  }

  /* =====================================================================
     TRACKING + SMOOTH ANCHORS + BOOT
     ===================================================================== */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a, button');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    const label = (a.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    if (a.id === 'errorMailto') return track('lead_fallback', { method: 'mailto' });
    if (href.startsWith('tel:')) return track('click_call', { label });
    if (href.startsWith('mailto:')) return track('click_email', { label });
    if (a.classList.contains('btn--light') || a.classList.contains('btn--gold') || href === '#contact') return track('click_cta', { label, href });
  }, { passive: true });

  $$('a[href^="#"]').forEach(a => {
    const id = a.getAttribute('href');
    if (!id || id === '#' || a.hasAttribute('data-filter') || a.id === 'privacyOpen' || a.classList.contains('field-row') || a.hasAttribute('data-drawer-field')) return;
    a.addEventListener('click', (e) => {
      const t = document.querySelector(id);
      if (!t) return;
      e.preventDefault();
      if (drawer && !drawer.hidden) setDrawer(false);
      const top = id === '#top' ? 0 : t.getBoundingClientRect().top + window.scrollY - (head ? head.offsetHeight - 1 : 0);
      window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? 'auto' : 'smooth' });
      history.replaceState(null, '', id);
    });
  });

  initFx();
  bootShutter();
})();
