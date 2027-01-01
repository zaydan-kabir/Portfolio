(function () {
  var storageKey = 'zaydan-theme';
  var root = document.documentElement;
  var panelTwoVersion = '20260506-restored-manifesto-panel';

  function getDefaultTheme() {
    return 'light';
  }

  function normalizeTheme(theme) {
    return theme === 'light' || theme === 'dark' ? theme : getDefaultTheme();
  }

  function getStoredTheme() {
    try {
      return localStorage.getItem(storageKey);
    } catch (err) {
      return null;
    }
  }

  function setStoredTheme(theme) {
    try {
      localStorage.setItem(storageKey, theme);
    } catch (err) {}
  }

  root.dataset.theme = normalizeTheme(getStoredTheme());

  // Hide the system cursor with a fully transparent image instead of plain
  // `cursor: none`. Some browsers bring the default arrow back while the page
  // scrolls under a still mouse when the cursor is only `none`; a transparent
  // image cursor stays invisible. Added last in <head> so it wins on every page.
  function addInvisibleCursorStyle() {
    if (document.getElementById('invisible-cursor-style')) return;
    var blank = 'url("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4nGNgAAIAAAUAAXpeqz8AAAAASUVORK5CYII=") 0 0, none';
    var style = document.createElement('style');
    style.id = 'invisible-cursor-style';
    // :is(html, #ic#ic#ic) matches <html> but carries high specificity, so this
    // beats page-level rules like `.pixel-btn` or `button:hover`.
    var r = ':is(html,#ic#ic#ic)';
    style.textContent = '@media (pointer: fine) { ' + r + ', ' + r + ' *, ' + r + ' *::before, ' + r + ' *::after ' +
      '{ cursor: ' + blank + ' !important; } }';
    document.head.appendChild(style);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', addInvisibleCursorStyle);
  } else {
    addInvisibleCursorStyle();
  }

  // While the page scrolls under a still mouse, different elements (videos,
  // PDFs, links) slide under the pointer and the browser can briefly flash the
  // system arrow as it re-checks each one. During a scroll we cover the window
  // with an invisible layer so the pointer always sits on the same hidden-cursor
  // element. The layer goes away when the mouse moves or a moment after
  // scrolling stops, so clicking and hovering work as normal.
  function setUpScrollCursorShield() {
    if (!window.matchMedia || !window.matchMedia('(pointer: fine)').matches) return;
    var shield = document.createElement('div');
    shield.setAttribute('aria-hidden', 'true');
    shield.style.cssText = 'position:fixed;inset:0;z-index:2147483646;display:none;background:transparent;';
    document.body.appendChild(shield);
    var hideTimer = null;
    function hideShield() {
      clearTimeout(hideTimer);
      shield.style.display = 'none';
    }
    window.addEventListener('scroll', function () {
      shield.style.display = 'block';
      clearTimeout(hideTimer);
      hideTimer = setTimeout(hideShield, 250);
    }, { passive: true });
    var lastX = null, lastY = null;
    document.addEventListener('mousemove', function (e) {
      // Ignore the synthetic "moves" some browsers send while scrolling.
      if (e.clientX !== lastX || e.clientY !== lastY) {
        lastX = e.clientX; lastY = e.clientY;
        hideShield();
      }
    }, { passive: true });
    document.addEventListener('mousedown', hideShield);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setUpScrollCursorShield);
  } else {
    setUpScrollCursorShield();
  }

  // Keep the custom dot in step with the real mouse. A page only learns where the
  // mouse is once it moves, so the dot used to wait in the top-left corner after
  // every page change, and it froze in place when the mouse went into an embedded
  // PDF or video, or left the window. Now each page passes the last position to the
  // next one, and the dot hides whenever its position is unknown.
  function setUpCursorPresence() {
    if (!window.matchMedia || !window.matchMedia('(pointer: fine)').matches) return;
    var key = 'zaydan-cursor';
    var last = null;

    function setAway(away) {
      root.classList.toggle('cursor-away', away);
    }

    // Replays the saved position as a mouse move, so each page's own cursor code
    // puts the dot there. Returns false if there is no recent position.
    function restorePosition() {
      var saved = null;
      try { saved = JSON.parse(sessionStorage.getItem(key)); } catch (err) {}
      if (!saved || Date.now() - saved.t > 5000) return false;
      document.dispatchEvent(new MouseEvent('mousemove', { clientX: saved.x, clientY: saved.y }));
      return true;
    }

    setAway(!restorePosition());

    document.addEventListener('mousemove', function (e) {
      if (!e.isTrusted) return;
      last = { x: e.clientX, y: e.clientY };
      setAway(false);
    }, { passive: true });
    document.addEventListener('mouseover', function (e) {
      // Embedded frames keep mouse moves to themselves and draw their own cursor.
      if (/^(IFRAME|OBJECT|EMBED)$/.test(e.target.tagName)) { last = null; setAway(true); }
    });
    document.addEventListener('mouseleave', function () { last = null; setAway(true); });

    window.addEventListener('pagehide', function () {
      try {
        if (last) sessionStorage.setItem(key, JSON.stringify({ x: last.x, y: last.y, t: Date.now() }));
        else sessionStorage.removeItem(key);
      } catch (err) {}
    });
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) setAway(!restorePosition());
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setUpCursorPresence);
  } else {
    setUpCursorPresence();
  }

  function applyTheme(theme) {
    theme = normalizeTheme(theme);
    root.dataset.theme = theme;

    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#f0f0f0' : '#0a0a0a');

    var wordmarkFilter = theme === 'light'
      ? 'invert(1) drop-shadow(0 0 22px rgba(0,0,0,0.08))'
      : 'none';
    var textColor = theme === 'light' ? '#0a0a0a' : '#f0f0f0';
    var guideColor = theme === 'light' ? 'rgba(10,10,10,.42)' : 'rgba(255,255,255,.24)';

    document.querySelectorAll('#intro-wordmark, #masthead-reference').forEach(function (img) {
      img.style.filter = wordmarkFilter;
    });
    document.querySelectorAll('#intro-title, #intro-name, #masthead-text, #z-masthead-text').forEach(function (el) {
      el.style.color = textColor;
    });
    document.querySelectorAll('#masthead-guide, #masthead-replay').forEach(function (el) {
      el.style.color = guideColor;
    });

    var toggle = document.getElementById('theme-toggle');
    if (toggle) {
      toggle.querySelectorAll('button[data-theme-option]').forEach(function (button) {
        var active = button.dataset.themeOption === theme;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }
  }

  function initThemeToggle() {
    var theme = normalizeTheme(getStoredTheme());
    applyTheme(theme);
    if (document.getElementById('theme-toggle')) return;

    var toggle = document.createElement('div');
    toggle.id = 'theme-toggle';
    toggle.setAttribute('role', 'group');
    toggle.setAttribute('aria-label', 'Theme');

    ['light', 'dark'].forEach(function (themeName) {
      var button = document.createElement('button');
      button.type = 'button';
      button.dataset.themeOption = themeName;
      button.textContent = themeName;
      button.addEventListener('click', function () {
        setStoredTheme(themeName);
        applyTheme(themeName);
      });
      toggle.appendChild(button);
    });

    document.body.appendChild(toggle);
    applyTheme(theme);
  }

  function initPanel2Manuscript() {
    var panel = document.getElementById('panel-2');
    var inner = document.getElementById('panel-2-inner');
    if (!panel || !inner) return;
    panel.dataset.panelTwoVersion = panelTwoVersion;

    var manifestoText = [
      'During my years at Stanford, I often returned to Sylvia Plath\u2019s The Bell Jar. I imagined my life much like that fig tree in the novel, each fig hanging before me as a different future. There was the life spent in service of others, trying in some small way to lessen injustice. There was the life of stability, success, and family. There was the fantasy of retreat, of distance from ambition and noise. And there was, too, the far less visible danger of drifting into a life that was comfortable enough to remain in, but not alive enough to feel proud of. For a long time, I found myself suspended between these possibilities, unable to commit to any one of them without feeling I was betraying the others. In moments like that, I often thought of Marguerite Duras\u2019s line: \u201cthat very early in my life it was too late.\u201d',
      'My semester at the University of Oxford, followed by another in Washington, altered something fundamental in me. Distance has a way of clarifying what familiarity obscures. Removed from the habits and rhythms of Stanford, I began to understand that politics, philosophy, and art were not simply subjects I loved, but different vocabularies through which I had always tried to make sense of the world. Design, however, emerged as something more than an interest. It felt like a mode of attention, a way of looking closely enough at people, systems, and objects to imagine how they might be made better. For the first time, I had found not just what compelled me, but the form through which that compulsion could become real.',
      'Since then, design has come to represent for me a search for meaning in the everyday: the possibility of creating rather than merely consuming, of shaping experiences rather than simply moving through them, and of returning something thoughtful, useful, and beautiful to a world that has given me so much.'
    ].join(' ');

    var oldFig = document.getElementById('panel-2-fig');
    var oldSwordWrap = document.getElementById('panel-2-sword-wrap');
    if (oldFig) oldFig.style.setProperty('display', 'none', 'important');
    if (oldSwordWrap && oldSwordWrap.parentNode) oldSwordWrap.parentNode.removeChild(oldSwordWrap);

    var cornerFig = document.getElementById('panel-2-uncut-fig');
    if (!cornerFig) {
      cornerFig = document.createElement('img');
      cornerFig.id = 'panel-2-uncut-fig';
      cornerFig.alt = '';
      cornerFig.setAttribute('aria-hidden', 'true');
      panel.appendChild(cornerFig);
    }
    cornerFig.src = 'uploads/fig-transparent-cropped.png?v=20260510-cropped-fig';

    var style = document.createElement('style');
    style.textContent = [
      '#panel-2-inner{display:block!important;padding:0!important;overflow:hidden!important;}',
      '#panel-2-manifesto{display:none!important;}',
      '#panel-2-manuscript{display:none!important;}',
      '#panel-2 .p2-quote-wrap{display:none!important;}',
      '#panel-2-fig,#panel-2-sword-wrap{display:none!important;}',
      '#panel-2-uncut-fig{display:block!important;position:absolute!important;right:clamp(18px,4vw,64px)!important;bottom:clamp(104px,9vw,150px)!important;left:auto!important;width:clamp(54px,7vw,96px)!important;height:auto!important;z-index:4!important;pointer-events:none!important;user-select:none!important;filter:drop-shadow(0 12px 24px rgba(0,0,0,.3));}',
      '#panel-2-flow{position:absolute;inset:0;z-index:5;pointer-events:none;}',
      '#panel-2-flow span{position:absolute;white-space:pre;font-family:Lora,Georgia,serif;font-style:italic;font-weight:400;line-height:1;color:rgba(240,240,240,.92);will-change:transform;}',
      'html[data-theme="light"] #panel-2-flow span{color:rgba(10,10,10,.94);}',
      '#panel-2-flow .p2-flow-attr{font-family:VT323,monospace;font-style:normal;letter-spacing:.08em;color:rgba(240,240,240,.5);}',
      'html[data-theme="light"] #panel-2-flow .p2-flow-attr{color:rgba(10,10,10,.58);}',
      '@media(max-width:600px){#panel-2-uncut-fig{right:clamp(20px,6vw,28px)!important;bottom:calc(74px + env(safe-area-inset-bottom, 0px))!important;width:clamp(58px,19vw,76px)!important;}#panel-2-flow span{white-space:pre;}}'
    ].join('\n');
    document.head.appendChild(style);

    var flow = document.getElementById('panel-2-flow');
    if (!flow) {
      flow = document.createElement('div');
      flow.id = 'panel-2-flow';
      flow.setAttribute('aria-hidden', 'true');
      inner.insertBefore(flow, inner.firstChild);
    }

    var measureCanvas = document.createElement('canvas');
    var ctx = measureCanvas.getContext('2d');
    var words = manifestoText.split(/\s+/);
    var attribution = 'Design Manifesto';
    var lastLayoutKey = '';
    var widthCacheKey = '';
    var widthCache = Object.create(null);
    var letters = [];
    var pointerActive = false;
    var targetX = 0;
    var targetY = 0;
    var fieldX = 0;
    var fieldY = 0;
    var buzzWakes = [];
    var beeWarpWasActive = false;

    function clamp(value, min, max) {
      return Math.max(min, Math.min(max, value));
    }

    function textWidth(value, font) {
      ctx.font = font;
      return ctx.measureText(value).width;
    }

    function charWidth(ch, font) {
      var cacheKey = font + '|canvas';
      if (cacheKey !== widthCacheKey) {
        widthCacheKey = cacheKey;
        widthCache = Object.create(null);
      }
      if (widthCache[ch] == null) widthCache[ch] = textWidth(ch, font);
      return widthCache[ch];
    }

    function panelSize() {
      return {
        width: Math.max(1, panel.clientWidth || window.innerWidth),
        height: Math.max(1, panel.clientHeight || window.innerHeight)
      };
    }

    function setPointer(clientX, clientY) {
      var rect = panel.getBoundingClientRect();
      var active = clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
      pointerActive = active;
      if (!active) return;
      var size = panelSize();
      targetX = clamp(clientX - rect.left, 0, size.width);
      targetY = clamp(clientY - rect.top, 0, size.height);
      if (!fieldX && !fieldY) {
        fieldX = targetX;
        fieldY = targetY;
      }
    }

    document.addEventListener('mousemove', function (event) {
      setPointer(event.clientX, event.clientY);
    });

    document.addEventListener('touchmove', function (event) {
      if (!event.touches.length) return;
      setPointer(event.touches[0].clientX, event.touches[0].clientY);
    }, { passive: true });

    document.addEventListener('mouseleave', function () {
      pointerActive = false;
    });

    function buzzEase(value) {
      var x1 = 0.22;
      var y1 = 0.8;
      var x2 = 0.18;
      var y2 = 1;
      var t = value;
      for (var i = 0; i < 5; i += 1) {
        var inv = 1 - t;
        var x = 3 * inv * inv * t * x1 + 3 * inv * t * t * x2 + t * t * t;
        var dx = 3 * inv * inv * x1 + 6 * inv * t * (x2 - x1) + 3 * t * t * (1 - x2);
        if (Math.abs(dx) < 0.0001) break;
        t = clamp(t - (x - value) / dx, 0, 1);
      }
      var invT = 1 - t;
      return 3 * invT * invT * t * y1 + 3 * invT * t * t * y2 + t * t * t;
    }

    window.__designManifestoBuzzWake = function (detail) {
      if (window.matchMedia('(pointer: coarse), (max-width: 700px)').matches) return;
      var rect = panel.getBoundingClientRect();
      var dx = Number(detail && detail.dx) || 1;
      var dy = Number(detail && detail.dy) || 0;
      var length = Math.sqrt(dx * dx + dy * dy) || 1;
      var now = performance.now();
      buzzWakes.push({
        x: (Number(detail && detail.x) || 0) - rect.left,
        y: (Number(detail && detail.y) || 0) - rect.top,
        dx: dx / length,
        dy: dy / length,
        distance: Number(detail && detail.distance) || Math.max(window.innerWidth, window.innerHeight),
        startedAt: now,
        lastEmitAt: now - 40,
        duration: Number(detail && detail.duration) || 3800,
        particles: []
      });
      if (buzzWakes.length > 5) buzzWakes.shift();
    };

    function buildLines(font, boxWidth) {
      var lines = [];
      var line = '';
      words.forEach(function (word, index) {
        var token = index === words.length - 1 ? word : word + ' ';
        var proposed = line + token;
        if (line && textWidth(proposed, font) > boxWidth) {
          lines.push(line.trimEnd());
          line = token;
        } else {
          line = proposed;
        }
      });
      if (line) lines.push(line.trimEnd());
      return lines;
    }

    function buildTextLayout() {
      var size = panelSize();
      var isMobile = window.innerWidth < 600;
      var boxWidth = isMobile ? size.width - 32 : Math.min(1040, size.width * 0.8);
      var fontSize = isMobile ? Math.max(10, Math.min(12.4, boxWidth * 0.032)) : Math.max(12, Math.min(16.4, boxWidth * 0.0156));
      var lineHeight = fontSize * (isMobile ? 1.34 : 1.46);
      var font = 'italic 400 ' + fontSize + 'px Lora, Georgia, serif';
      var lines = buildLines(font, boxWidth);
      var maxHeight = size.height * (isMobile ? 0.76 : 0.68);

      while (fontSize > 9.5 && lines.length * lineHeight > maxHeight) {
        fontSize -= 0.45;
        lineHeight = fontSize * (isMobile ? 1.32 : 1.44);
        font = 'italic 400 ' + fontSize + 'px Lora, Georgia, serif';
        lines = buildLines(font, boxWidth);
      }

      var attrSize = Math.max(10, fontSize * 0.78);
      var attrFont = '400 ' + attrSize + 'px VT323, monospace';
      var textHeight = lines.length * lineHeight + lineHeight * 1.35;
      var startY = (size.height - textHeight) / 2;
      var boxStart = Math.max(16, (size.width - boxWidth) / 2);
      var layoutKey = [
        Math.round(size.width),
        Math.round(size.height),
        Math.round(boxWidth),
        Math.round(fontSize * 10),
        'canvas',
        root.dataset.theme || ''
      ].join(':');

      if (layoutKey === lastLayoutKey) return;
      lastLayoutKey = layoutKey;
      letters = [];

      var frag = document.createDocumentFragment();
      flow.replaceChildren();
      flow.style.width = size.width + 'px';
      flow.style.height = size.height + 'px';

      lines.forEach(function (lineText, lineIndex) {
        var lineWidth = textWidth(lineText, font);
        var x = boxStart + Math.max(0, (boxWidth - lineWidth) / 2);
        var y = startY + lineIndex * lineHeight;
        for (var i = 0; i < lineText.length; i += 1) {
          var ch = lineText[i];
          var width = charWidth(ch, font);
          var span = document.createElement('span');
          span.textContent = ch;
          span.style.left = x.toFixed(1) + 'px';
          span.style.top = y.toFixed(1) + 'px';
          span.style.fontSize = fontSize.toFixed(1) + 'px';
          span.style.opacity = '1';
          frag.appendChild(span);
          letters.push({ el: span, x: x, y: y, width: width, height: lineHeight, ox: 0, oy: 0 });
          x += width;
        }
      });

      var attrSpan = document.createElement('span');
      var attrWidth = textWidth(attribution, attrFont);
      attrSpan.className = 'p2-flow-attr';
      attrSpan.textContent = attribution;
      attrSpan.style.left = Math.max(0, (size.width - attrWidth) / 2).toFixed(1) + 'px';
      attrSpan.style.top = (startY + lines.length * lineHeight + lineHeight * 0.52).toFixed(1) + 'px';
      attrSpan.style.fontSize = attrSize.toFixed(1) + 'px';
      frag.appendChild(attrSpan);

      flow.appendChild(frag);
    }

    function moveLettersAwayFromPointer() {
      var radius = window.innerWidth < 600 ? 58 : 86;
      var pushMax = window.innerWidth < 600 ? 34 : 52;
      var now = performance.now();
      var wakeRadius = window.innerWidth < 600 ? 42 : 62;
      var wakePushMax = window.innerWidth < 600 ? 23 : 36;
      buzzWakes = buzzWakes.filter(function (wake) {
        var age = now - wake.startedAt;
        var progress = clamp(age / wake.duration, 0, 1);
        var eased = buzzEase(progress);
        var headX = wake.x + wake.dx * wake.distance * eased;
        var headY = wake.y + wake.dy * wake.distance * eased;

        if (age <= wake.duration && now - wake.lastEmitAt > 34) {
          wake.particles.push({
            x: headX,
            y: headY,
            bornAt: now,
            drift: (Math.random() - 0.5) * 10
          });
          wake.lastEmitAt = now;
          if (wake.particles.length > 32) wake.particles.shift();
        }

        wake.particles = wake.particles.filter(function (particle) {
          return now - particle.bornAt < 680;
        });

        return age < wake.duration + 720 || wake.particles.length > 0;
      });
      // On the Design Manifesto page, only the fly warps the text. When the
      // fly is swapped out for the regular mouse, the text stays still.
      var warpActive = pointerActive;
      var beeEl = document.getElementById('bee-cursor');
      if (beeEl) {
        warpActive = document.body.classList.contains('bee-cursor-active');
        if (warpActive) {
          var panelRect = panel.getBoundingClientRect();
          var beeRect = beeEl.getBoundingClientRect();
          targetX = beeRect.left + beeRect.width / 2 - panelRect.left;
          targetY = beeRect.top + beeRect.height / 2 - panelRect.top;
          if (!beeWarpWasActive) {
            fieldX = targetX;
            fieldY = targetY;
          }
        }
        beeWarpWasActive = warpActive;
      }
      if (warpActive) {
        fieldX += (targetX - fieldX) * 0.34;
        fieldY += (targetY - fieldY) * 0.34;
      }

      letters.forEach(function (item) {
        var nextX = 0;
        var nextY = 0;
        var cx = item.x + item.width * 0.5;
        var cy = item.y + item.height * 0.48;
        if (warpActive) {
          var dx = cx - fieldX;
          var dy = cy - fieldY;
          var distance = Math.sqrt(dx * dx + dy * dy);
          if (distance < radius) {
            var strength = 1 - distance / radius;
            var angle = distance > 0.001 ? Math.atan2(dy, dx) : -Math.PI / 2;
            var push = strength * strength * pushMax;
            nextX = Math.cos(angle) * push;
            nextY = Math.sin(angle) * push;
          }
        }

        buzzWakes.forEach(function (wake) {
          wake.particles.forEach(function (particle) {
            var particleAge = now - particle.bornAt;
            var life = Math.max(0, 1 - particleAge / 680);
            var px = particle.x + wake.dx * particleAge * 0.022 + -wake.dy * particle.drift * (1 - life);
            var py = particle.y + wake.dy * particleAge * 0.022 + wake.dx * particle.drift * (1 - life);
            var rx = cx - px;
            var ry = cy - py;
            var distance = Math.sqrt(rx * rx + ry * ry);
            if (distance < 0.001 || distance >= wakeRadius) return;
            var strength = 1 - distance / wakeRadius;
            var push = strength * strength * wakePushMax * life;
            nextX += (rx / distance + wake.dx * 0.18) * push;
            nextY += (ry / distance + wake.dy * 0.18) * push;
          });
        });

        var response = buzzWakes.length ? 0.72 : 0.32;
        item.ox += (nextX - item.ox) * response;
        item.oy += (nextY - item.oy) * response;
        item.el.style.transform = 'translate3d(' + item.ox.toFixed(2) + 'px,' + item.oy.toFixed(2) + 'px,0)';
        item.el.style.opacity = '1';
      });
    }

    function animate() {
      buildTextLayout();
      moveLettersAwayFromPointer();
      requestAnimationFrame(animate);
    }

    cornerFig.addEventListener('load', function () {
      lastLayoutKey = '';
    });

    window.addEventListener('resize', function () {
      lastLayoutKey = '';
    });

    requestAnimationFrame(animate);
  }

  function initAll() {
    initThemeToggle();
    initPanel2Manuscript();
  }

  if (document.body) initAll();
  else document.addEventListener('DOMContentLoaded', initAll);
})();
