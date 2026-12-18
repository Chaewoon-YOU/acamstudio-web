/* ==========================================================================
   ACAM STUDIO — JOURNAL (/blog/) 전용 스크립트
   index.html 의 main.js 와 독립적으로 동작합니다. (헤더 스크롤 상태 · 드로어 메뉴)
   ========================================================================== */
(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);

  /* ---------- 헤더 스크롤 상태 ---------- */
  const head = $('#siteHead');
  if (head) {
    const onScroll = () => head.classList.toggle('is-scrolled', window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- 드로어 메뉴 ---------- */
  const drawer = $('#drawer');
  const burger = $('#burger');
  const close = $('#drawerClose');

  const openDrawer = () => {
    if (!drawer) return;
    drawer.hidden = false;
    document.body.classList.add('is-locked');
    if (burger) { burger.classList.add('is-open'); burger.setAttribute('aria-expanded', 'true'); }
    if (close) close.focus();
  };
  const closeDrawer = () => {
    if (!drawer) return;
    drawer.hidden = true;
    document.body.classList.remove('is-locked');
    if (burger) { burger.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); }
  };

  if (burger) burger.addEventListener('click', () => (drawer.hidden ? openDrawer() : closeDrawer()));
  if (close) close.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer && !drawer.hidden) closeDrawer();
  });

  /* ---------- 유튜브 썸네일 폴백 ----------
     maxresdefault 가 없는 영상은 유튜브가 120x90 회색 플레이스홀더를
     돌려줘서 onerror 가 안 걸릴 수 있다. naturalWidth 로도 확인한다. */
  const fixThumb = (img) => {
    if (!img.src.includes('i.ytimg.com') || img.dataset.fb) return;
    if (img.src.includes('maxresdefault')) {
      img.dataset.fb = '1';
      img.src = img.src.replace('maxresdefault', 'hqdefault');
    }
  };
  document.querySelectorAll('img').forEach((img) => {
    img.addEventListener('error', () => fixThumb(img));
    img.addEventListener('load', () => { if (img.naturalWidth <= 120) fixThumb(img); });
    if (img.complete && img.naturalWidth <= 120) fixThumb(img);
  });

  /* ---------- 본문 링크 추적 (GA4) ---------- */
  document.querySelectorAll('.prose a[href^="http"]').forEach((a) => {
    a.addEventListener('click', () => {
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'outbound_click', { link_url: a.href, link_text: a.textContent.trim().slice(0, 80) });
      }
    });
  });
})();
