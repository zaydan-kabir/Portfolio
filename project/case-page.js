// Case-study pages: page wipe, custom cursor + trail, section nav that
// follows your scroll, and the click-to-pause clip.
(function () {
  const $ = s => document.querySelector(s);

  // Page wipe in, and on internal links
  const overlay = $('#page-out');
  overlay.classList.add('revealing');
  setTimeout(() => overlay.classList.remove('revealing'), 850);
  document.querySelectorAll('a[data-page]').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      overlay.classList.add('covering');
      setTimeout(() => { window.location.href = link.getAttribute('href'); }, 460);
    });
  });
  window.addEventListener('pageshow', e => { if (e.persisted) overlay.classList.remove('covering'); });

  // Custom cursor + fading trail
  const cursor = $('#cursor');
  const canvas = $('#trail-canvas');
  const ctx = canvas.getContext('2d');
  const pts = [];
  let frame = 0;
  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.floor(innerWidth * dpr); canvas.height = Math.floor(innerHeight * dpr);
    canvas.style.width = innerWidth + 'px'; canvas.style.height = innerHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function draw() {
    frame = 0;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const now = Date.now();
    const rgb = document.documentElement.dataset.theme === 'light' ? '10,10,10' : '240,240,240';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 1; i < pts.length; i++) {
      const a = Math.max(0, 1 - (now - pts[i].t) / 300);
      ctx.beginPath(); ctx.moveTo(pts[i - 1].x, pts[i - 1].y); ctx.lineTo(pts[i].x, pts[i].y);
      ctx.strokeStyle = `rgba(${rgb},${(a * 0.34).toFixed(3)})`;
      ctx.lineWidth = (i / pts.length) * 2.5; ctx.stroke();
    }
    while (pts.length && now - pts[0].t > 300) pts.shift();
    if (pts.length) frame = requestAnimationFrame(draw);
  }
  size(); addEventListener('resize', size);
  document.addEventListener('mousemove', e => {
    cursor.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0) translate(-50%,-50%)`;
    pts.push({ x: e.clientX, y: e.clientY, t: Date.now() });
    if (pts.length > 40) pts.shift();
    if (!frame) frame = requestAnimationFrame(draw);
  }, { passive: true });

  // Keep the layout clear of the fixed header, whatever its height
  const header = $('#header'), frameEl = $('.frame');
  const sizeHead = () => frameEl.style.setProperty('--head-h', header.offsetHeight + 'px');
  sizeHead();
  if (window.ResizeObserver) new ResizeObserver(sizeHead).observe(header); else addEventListener('resize', sizeHead);

  // Left nav: jump to a section, and highlight the one being read
  const links = Array.from(document.querySelectorAll('.toc a'));
  const secs = links.map(a => document.getElementById(a.getAttribute('href').slice(1)));
  links.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); secs[i].scrollIntoView({ block: 'start' }); }));
  function spy() {
    const line = header.offsetHeight + innerHeight * 0.3;
    let active = 0;
    secs.forEach((s, i) => { if (s.getBoundingClientRect().top <= line) active = i; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) active = secs.length - 1;
    links.forEach((a, i) => {
      const on = i === active;
      if (on && !a.classList.contains('current')) {
        a.classList.add('current'); a.setAttribute('aria-current', 'true');
        if (matchMedia('(max-width: 860px)').matches) a.scrollIntoView({ block: 'nearest', inline: 'center' });
      } else if (!on) { a.classList.remove('current'); a.removeAttribute('aria-current'); }
    });
  }
  let spyFrame = 0;
  addEventListener('scroll', () => { if (!spyFrame) spyFrame = requestAnimationFrame(() => { spyFrame = 0; spy(); }); }, { passive: true });
  addEventListener('resize', spy);
  spy();

  // Image pop-up: click any case-study image to see it larger. Arrow keys / buttons step through
  // the page's images; Esc, the close button or a click on the backdrop closes it.
  const zoomables = Array.from(document.querySelectorAll('.cs img.media, .cs .media-grid img, .cs .float-stage img'));
  if (zoomables.length) {
    const box = document.createElement('div');
    box.className = 'lightbox'; box.hidden = true;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Image viewer');
    box.innerHTML = '<figure class="lb-figure"><img class="lb-img" alt=""><figcaption class="lb-count"></figcaption></figure>' +
      '<button type="button" class="lb-btn lb-close" aria-label="Close">\u00d7</button>' +
      '<button type="button" class="lb-btn lb-prev" aria-label="Previous image">\u2190</button>' +
      '<button type="button" class="lb-btn lb-next" aria-label="Next image">\u2192</button>';
    document.body.appendChild(box);
    const big = box.querySelector('.lb-img'), count = box.querySelector('.lb-count');
    let at = 0, opener = null;
    const show = i => {
      at = (i + zoomables.length) % zoomables.length;
      big.src = zoomables[at].currentSrc || zoomables[at].src; big.alt = zoomables[at].alt;
      count.textContent = zoomables.length > 1 ? (at + 1) + ' / ' + zoomables.length : '';
    };
    const open = i => { opener = document.activeElement; show(i); box.hidden = false; document.documentElement.classList.add('lb-open'); box.querySelector('.lb-close').focus(); };
    const close = () => { box.hidden = true; document.documentElement.classList.remove('lb-open'); if (opener && opener.focus) opener.focus(); };
    const multi = zoomables.length > 1;
    box.querySelector('.lb-prev').hidden = box.querySelector('.lb-next').hidden = !multi;
    box.querySelector('.lb-close').addEventListener('click', close);
    box.querySelector('.lb-prev').addEventListener('click', e => { e.stopPropagation(); show(at - 1); });
    box.querySelector('.lb-next').addEventListener('click', e => { e.stopPropagation(); show(at + 1); });
    box.addEventListener('click', e => { if (e.target === box || e.target.classList.contains('lb-figure')) close(); });
    document.addEventListener('keydown', e => {
      if (box.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight' && multi) show(at + 1);
      else if (e.key === 'ArrowLeft' && multi) show(at - 1);
    });
    zoomables.forEach((img, i) => {
      img.classList.add('zoomable'); img.tabIndex = 0; img.setAttribute('role', 'button');
      img.setAttribute('aria-label', (img.alt ? img.alt + ' \u2014 ' : '') + 'view larger');
      img.addEventListener('click', () => open(i));
      img.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); } });
    });
  }

  // Fixed-size previews: draw at native size, then scale to cover the preview box
  const fitPreviews = () => document.querySelectorAll('.embed iframe[data-w]').forEach(f => {
    const box = f.parentElement, w = +f.dataset.w, h = +f.dataset.h;
    const sc = Math.max(box.clientWidth / w, box.clientHeight / h);
    f.style.width = w + 'px'; f.style.height = h + 'px';
    f.style.transform = `translate(${(box.clientWidth - w * sc) / 2}px,${(box.clientHeight - h * sc) / 2}px) scale(${sc})`;
  });
  fitPreviews(); addEventListener('resize', fitPreviews);

  // Clips: start (muted, looping) when scrolled into view, pause when scrolled away.
  // Click (or Space/Enter) pauses; a clip the viewer paused stays paused.
  document.querySelectorAll('.clip-wrap video').forEach(v => {
    const wrap = v.parentElement;
    let userPaused = false, autoPausing = false;
    const play = () => { const p = v.play(); if (p && p.catch) p.catch(() => {}); };
    const toggle = () => {
      if (v.paused) { userPaused = false; play(); }
      else { userPaused = true; v.pause(); }
    };
    v.addEventListener('click', toggle);
    v.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); } });
    v.addEventListener('play', () => wrap.classList.remove('paused'));
    v.addEventListener('pause', () => { if (!autoPausing) wrap.classList.add('paused'); autoPausing = false; });
    if (!('IntersectionObserver' in window)) { play(); return; }
    new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { if (!userPaused) play(); }
      else if (!v.paused) { autoPausing = true; v.pause(); }
    }), { threshold: 0.5 }).observe(v);
  });
})();
