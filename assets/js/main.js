/* ==========================================================================
   ACAM STUDIO — main.js
   Data-driven portfolio / clients / career + interactions
   ========================================================================== */
(() => {
  'use strict';

  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CAT_LABEL = { video: '영상·광고', shortform: '매장 숏폼 광고', design: '웹·디자인', campaign: '캠페인·공공', event: '행사·라이브' };
  const PAGE_SIZE = 12;
  const MAIL = 'acamstudio@naver.com';
  /* FormSubmit 활성화 후 발급된 주소 (이메일 주소를 페이지에 노출하지 않기 위한 값) */
  const FORM_ENDPOINT = 'https://formsubmit.co/ajax/680751af6ea3160509465e9b4cdff8a8';


  /* =====================================================================
     마케팅 설정 — data/marketing.json 에 ID를 넣으면 자동 활성화
     ga4: G-XXXXXXX · googleAds: AW-XXXXXXX · metaPixel: 숫자 ID
     naverAnalytics: 네이버 애널리틱스 사이트 ID · naverAdscript: 네이버 광고 스크립트 ID
     비어 있으면 아무 것도 로드하지 않습니다(에러 없음).
     ===================================================================== */
  const MARKETING = { ga4: '', googleAds: '', metaPixel: '', naverAnalytics: '', naverAdscript: '', debug: false };
  const hasId = (v) => typeof v === 'string' && v.trim().length > 3;

  function track(name, params = {}) {
    try {
      if (window.gtag) window.gtag('event', name, params);
      if (window.fbq) window.fbq('trackCustom', name, params);
      if (window.wcs) window.wcs_add && (window.wcs.inflow ? window.wcs_do() : null);
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: name, ...params });
      if (MARKETING.debug) console.info('[acam:track]', name, params);
    } catch (e) { /* 추적 실패가 사이트 동작을 막지 않게 */ }
  }
  window.acamTrack = track;

  function initMarketing() {
    const { ga4, googleAds, metaPixel, naverAnalytics, naverAdscript } = MARKETING;

    /* --- Google Analytics 4 / Google Ads (gtag.js 공용) --- */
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

    /* --- Meta Pixel --- */
    if (hasId(metaPixel)) {
      !function (f, b, e, v, n, t, s) {
        if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
        if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
        t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
      }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', metaPixel.trim());
      window.fbq('track', 'PageView');
    }

    /* --- 네이버 애널리틱스 / 광고 --- */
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

  /* ---------------- header / progress ---------------- */
  const head = $('#siteHead');
  const bar = $('#progressBar');
  const onScroll = () => {
    const y = window.scrollY || 0;
    head.classList.toggle('is-scrolled', y > 24);
    const h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (h > 0 ? Math.min(100, (y / h) * 100) : 0) + '%';
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------- drawer ---------------- */
  const burger = $('#burger');
  const drawer = $('#drawer');
  const setDrawer = (open) => {
    drawer.hidden = !open;
    burger.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    document.body.classList.toggle('is-locked', open);
  };
  burger.addEventListener('click', () => setDrawer(drawer.hidden));
  $$('#drawer a').forEach(a => a.addEventListener('click', () => setDrawer(false)));

  /* ---------------- reveal ---------------- */
  const reveal = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-visible'); reveal.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -2% 0px', threshold: 0.01 });
  const observeReveal = (el) => { if (el) { if (reduceMotion) el.classList.add('is-visible'); else reveal.observe(el); } };
  $$('[data-reveal]').forEach(observeReveal);
  /* 화면 안에 있는데 옵저버가 놓친 요소가 남지 않도록 안전장치 */
  window.addEventListener('load', () => setTimeout(() => {
    $$('[data-reveal]').forEach(el => {
      if (!el.classList.contains('is-visible') && el.getBoundingClientRect().top < window.innerHeight) {
        el.classList.add('is-visible');
      }
    });
  }, 700));

  /* ---------------- hero slideshow ---------------- */
  const slides = $$('.hero__slide');
  if (slides.length > 1 && !reduceMotion) {
    let i = 0;
    setInterval(() => {
      slides[i].classList.remove('is-active');
      i = (i + 1) % slides.length;
      slides[i].classList.add('is-active');
    }, 6000);
  }

  /* ---------------- counters ---------------- */
  const counters = $$('[data-count]');
  if (counters.length) {
    const io = new IntersectionObserver((es) => {
      es.forEach(e => {
        if (!e.isIntersecting) return;
        const el = e.target, target = Number(el.dataset.count || 0);
        if (reduceMotion) { el.textContent = target; io.unobserve(el); return; }
        const t0 = performance.now(), dur = 1200;
        const step = (t) => {
          const p = Math.min(1, (t - t0) / dur);
          el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
        io.unobserve(el);
      });
    }, { threshold: 0.6 });
    counters.forEach(el => io.observe(el));
  }

  /* ---------------- modals ---------------- */
  const openModal = (el) => { el.hidden = false; document.body.classList.add('is-locked'); };
  const closeModal = (el) => { el.hidden = true; document.body.classList.remove('is-locked'); if (el.id === 'videoModal') $('#videoHolder').innerHTML = ''; };

  $$('.modal').forEach(m => {
    m.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeModal(m); });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    $$('.modal').forEach(m => { if (!m.hidden) closeModal(m); });
    if (!drawer.hidden) setDrawer(false);
  });

  const playVideo = (id, title) => {
    track('view_portfolio_video', { video_id: id, video_title: title || '' });
    const holder = $('#videoHolder');
    holder.innerHTML = `<iframe src="https://www.youtube.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1"
      title="${(title || '').replace(/"/g, '&quot;')}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    $('#videoCaption').textContent = title || '';
    openModal($('#videoModal'));
  };

  const showUnavailable = (url) => {
    const holder = $('#videoHolder');
    holder.innerHTML = `<div class="unavailable">현재 이 영상은 <b>비공개</b>로 전환되어 페이지에서 바로 재생되지 않습니다.<br>
      <a href="${url}" target="_blank" rel="noopener">YouTube에서 확인하기 ↗</a></div>`;
    $('#videoCaption').textContent = '비공개 영상';
    openModal($('#videoModal'));
  };

  /* ---------------- gallery ---------------- */
  let gallery = [], galIndex = 0;
  const renderGallery = () => {
    const item = gallery[galIndex];
    if (!item) return;
    $('#galImg').src = item.src;
    $('#galImg').alt = item.caption || '';
    $('#galCap').textContent = `${item.caption || ''}  (${galIndex + 1}/${gallery.length})`;
    $$('#galThumbs button').forEach((b, i) => b.classList.toggle('is-active', i === galIndex));
  };
  const openGallery = (items, start = 0) => {
    track('view_portfolio_gallery', { item_count: items.length });
    gallery = items; galIndex = start;
    $('#galThumbs').innerHTML = items.map((it, i) =>
      `<button type="button" data-i="${i}" aria-label="${it.caption || i + 1}"><img src="${it.src}" alt="" loading="lazy"></button>`).join('');
    $$('#galThumbs button').forEach(b => b.addEventListener('click', () => { galIndex = Number(b.dataset.i); renderGallery(); }));
    renderGallery();
    openModal($('#galleryModal'));
  };
  $('#galPrev').addEventListener('click', () => { galIndex = (galIndex - 1 + gallery.length) % gallery.length; renderGallery(); });
  $('#galNext').addEventListener('click', () => { galIndex = (galIndex + 1) % gallery.length; renderGallery(); });
  document.addEventListener('keydown', (e) => {
    if ($('#galleryModal').hidden) return;
    if (e.key === 'ArrowLeft') $('#galPrev').click();
    if (e.key === 'ArrowRight') $('#galNext').click();
  });

  /* featured blocks */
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

  /* ---------------- portfolio ---------------- */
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
    else img.closest('.card__media, .feat__media')?.classList.add('is-empty');
  };

  const cardHTML = (w) => {
    const flag = w.isNew ? '<span class="card__flag card__flag--new">NEW</span>'
      : (w.unavailable ? '<span class="card__flag">비공개</span>' : '');
    const type = w.type === 'video' ? '▶' : (w.type === 'web' ? '↗' : '▣');
    const meta = [w.client, CAT_LABEL[w.category], w.year].filter(Boolean).join(' · ');
    return `<button class="card" type="button" data-id="${w.id}" aria-label="${w.title} 열기">
      ${flag}
      <span class="card__media"><img src="${w.thumb}" alt="${w.title}${w.client ? ' — ' + w.client : ''}" loading="lazy" decoding="async" onerror="this.dataset.e=1"><span class="card__type" aria-hidden="true">${type}</span></span>
      <span class="card__body"><span class="card__title">${w.title}</span><span class="card__meta">${meta}</span></span>
    </button>`;
  };

  const openWork = (w) => {
    if (w.type === 'video') {
      if (w.unavailable) return showUnavailable(w.url);
      return playVideo(w.videoId, w.title);
    }
    if (w.type === 'web') { window.open(w.url, '_blank', 'noopener'); return; }
    if (w.type === 'gallery' && w.gallery) return openGallery(w.gallery, 0);
  };

  const paint = () => {
    const list = filter === 'all' ? works : works.filter(w => w.category === filter);
    const slice = list.slice(0, shown);
    grid.innerHTML = slice.map(cardHTML).join('');
    grid.querySelectorAll('img').forEach(img => img.addEventListener('error', thumbFallback));
    $$('.card', grid).forEach(btn => btn.addEventListener('click', () => {
      const w = works.find(x => x.id === btn.dataset.id);
      if (w) openWork(w);
    }));
    countEl.innerHTML = `<b>${slice.length}</b> / ${list.length} WORKS`;
    moreBtn.classList.toggle('is-hidden', shown >= list.length);
    $$('[data-count-for]').forEach(el => {
      const k = el.dataset.countFor;
      el.textContent = k === 'all' ? works.length : works.filter(w => w.category === k).length;
    });
  };

  const setFilter = (k, scroll) => {
    track('filter_portfolio', { category: k });
    filter = k; shown = PAGE_SIZE;
    $$('.chip').forEach(c => {
      const on = c.dataset.filter === k;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-selected', String(on));
    });
    paint();
    if (scroll) $('#works')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  };

  $$('.chip').forEach(c => c.addEventListener('click', () => setFilter(c.dataset.filter)));
  moreBtn.addEventListener('click', () => { shown += PAGE_SIZE; paint(); track('load_more_works', { shown }); });
  $$('[data-filter]').forEach(a => {
    if (a.classList.contains('chip')) return;
    a.addEventListener('click', (e) => { e.preventDefault(); setFilter(a.dataset.filter, true); });
  });

  fetch('data/portfolio.json', { cache: 'no-cache' })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(d => { works = d.items || []; paint(); })
    .catch(() => {
      grid.innerHTML = '<p style="color:#A1A1AA;grid-column:1/-1">포트폴리오 데이터를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.</p>';
    });

  /* ---------------- clients ---------------- */
  const logoTrack = $('#logoTrack');
  fetch('data/clients.json', { cache: 'no-cache' })
    .then(r => r.json())
    .then(d => {
      const tiles = (d.clients || []).map(c =>
        `<div class="logo-tile"><img src="assets/img/clients/${c.file}" alt="${c.name}" loading="lazy" decoding="async"></div>`).join('');
      logoTrack.innerHTML = tiles + tiles;  /* duplicated for seamless loop */
    })
    .catch(() => { logoTrack.innerHTML = ''; });

  /* ---------------- career ---------------- */
  fetch('data/career.json', { cache: 'no-cache' })
    .then(r => r.json())
    .then(d => {
      const list = $('#careerList');
      list.innerHTML = (d.years || []).map(y => `
        <div class="career__row">
          <div class="career__year">${y.year}</div>
          <div class="career__body">
            <p class="career__group">${y.group || ''}</p>
            <ul class="career__items">${(y.items || []).map(t => `<li>${t}</li>`).join('')}</ul>
          </div>
        </div>`).join('');
      $('#awardList').innerHTML = (d.awards || []).map(t => `<li>${t}</li>`).join('');
      $('#lectureList').innerHTML = (d.lectures || []).map(t => `<li>${t}</li>`).join('');
      $('#lectureNote').textContent = d.lectureNote || '';
      $('#mouList').innerHTML = (d.mou || []).map(t => `<li>${t}</li>`).join('');
      list.classList.add('is-visible');
    })
    .catch(() => {});

  /* ---------------- inquiry form ---------------- */
  const form = $('#inquiryForm');
  const formError = $('#formError');
  const formValidate = $('#formValidate');
  const done = $('#formDone');
  const submitBtn = $('#submitBtn');
  const formHint = $('#formHint');
  const HINT_DEFAULT = formHint ? formHint.textContent : '';
  const privacy = $('#privacyModal');
  $('#privacyOpen')?.addEventListener('click', (e) => { e.preventDefault(); openModal(privacy); });

  const mailtoFallback = (data) => {
    const body = [
      `이름: ${data.name}`,
      `연락처: ${data.phone}`,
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

    formValidate.hidden = true;
    const invalid = (msg, el) => { formValidate.textContent = msg; formValidate.hidden = false; el.focus(); return true; };
    if (!data.name) return invalid('이름을 입력해 주세요.', $('#fName'));
    if (!data.phone) return invalid('연락처를 입력해 주세요.', $('#fPhone'));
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
    /* FormSubmit이 느릴 때 방문자가 불안해하지 않도록 6초 뒤 안내를 바꿔 준다 */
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
      /* FormSubmit은 거절해도 HTTP 200 + {"success":"false"} 를 돌려주므로 본문까지 확인한다 */
      const result = await res.json().catch(() => ({}));
      const accepted = result && (result.success === true || String(result.success).toLowerCase() === 'true');
      if (!res.ok || !accepted) throw new Error((result && result.message) || ('HTTP ' + res.status));

      track('generate_lead', { category: data.category, budget: data.budget, method: 'form' });
      form.hidden = true;
      done.hidden = false;
      done.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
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

  /* hide the inline validation note as soon as the visitor edits */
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

  /* ---------------- CTA · 연락 클릭 추적 ---------------- */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a, button');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    let label = (a.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    if (a.id === 'errorMailto') return track('lead_fallback', { method: 'mailto' });
    if (href.startsWith('tel:')) return track('click_call', { label });
    if (href.startsWith('mailto:')) return track('click_email', { label });
    if (a.classList.contains('btn--gold') || href === '#contact') return track('click_cta', { label, href });
  }, { passive: true });

  /* ---------------- smooth anchor offset ---------------- */
  $$('a[href^="#"]').forEach(a => {
    const id = a.getAttribute('href');
    if (!id || id === '#' || a.hasAttribute('data-filter')) return;
    a.addEventListener('click', (e) => {
      const t = document.querySelector(id);
      if (!t) return;
      e.preventDefault();
      const top = t.getBoundingClientRect().top + window.scrollY - 62;
      window.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
      history.replaceState(null, '', id);
    });
  });
})();
