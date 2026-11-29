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
      ctx.strokeStyle = `rgba(${rgb},${(a * 0.42).toFixed(3)})`;
      ctx.lineWidth = (i / pts.length) * 2.5; ctx.stroke();
    }
    while (pts.length && now - pts[0].t > 300) pts.shift();
    if (pts.length) frame = requestAnimationFrame(draw);
  }
  size(); addEventListener('resize', size);
  document.addEventListener('mousemove', e => {
    cursor.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0) translate(-50%,-50%)`;
    pts.push({ x: e.clientX, y: e.clientY, t: Date.now() });
    if (pts.length > 32) pts.shift();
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
