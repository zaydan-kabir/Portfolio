// PostHog analytics for zaydanka.com.
// Paste your project API key (it starts with "phc_") between the quotes below.
// This key is meant to be public, so it is safe to commit.
(function () {
  var POSTHOG_KEY = 'phc_Ak2nbgbUTNQJvNU4dvu2ph65b6mfzpDGrVaZrtbuV39k';
  var POSTHOG_HOST = 'https://us.i.posthog.com';        // EU accounts: https://eu.i.posthog.com
  var POSTHOG_ASSETS = 'https://us-assets.i.posthog.com'; // EU accounts: https://eu-assets.i.posthog.com

  // Only count real visits: not local previews, and not pages shown inside an iframe.
  var isLiveSite = /(^|\.)zaydanka\.com$/.test(location.hostname);
  if (!POSTHOG_KEY || !isLiveSite || window.top !== window) return;

  // The home address (zaydanka.com) redirects here, which would hide where the
  // visitor came from. index.html saves it first, and we restore it.
  var savedReferrer = null;
  try {
    savedReferrer = sessionStorage.getItem('zk-referrer');
    sessionStorage.removeItem('zk-referrer');
  } catch (err) {}

  // Give the important clicks clear names, so they are easy to count in PostHog.
  var PROJECT_PAGES = {
    'case-knot.html': 'Knot',
    'case-clarity.html': 'Clarity',
    'case-design-manifesto.html': 'Design Manifesto',
    'design-manifesto.html': 'Design Manifesto',
    'book-cover-redesign.html': 'Book Cover Re-Design',
    'Type Design Poster copy.pdf': 'Type Design Poster',
    'case-interstellar-automata.html': 'Interstellar Automata',
    'arcane-typeface.html': 'Arcane Typeface'
  };

  function track(name, details) {
    if (window.posthog && window.posthog.__loaded) window.posthog.capture(name, details);
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('a[href], button[id]');
    if (!el) return;
    if (el.tagName === 'BUTTON') {
      var button = el.id.match(/btn-(resume|contact|info)$/);
      if (button) track(button[1] + '_opened');
      return;
    }
    var href = el.getAttribute('href');
    var file = href.split(/[?#]/)[0].split('/').pop();
    try { file = decodeURIComponent(file); } catch (err) {}

    if (PROJECT_PAGES.hasOwnProperty(file)) track('project_opened', { project: PROJECT_PAGES[file] });
    else if (href.indexOf('mailto:') === 0) track('email_clicked');
    else if (/linkedin\.com\/in\/zaydanka\/?$/.test(href)) track('linkedin_clicked');
    else if (/substack\.com|instagram\.com/.test(href)) track('social_clicked', { url: href });
    else if (/\.(pdf|otf|ttf)$/i.test(file)) track('file_opened', { file: file });
  }, true);

  var script = document.createElement('script');
  script.src = POSTHOG_ASSETS + '/static/array.js';
  script.async = true;
  script.onload = function () {
    var options = {
      api_host: POSTHOG_HOST,
      defaults: '2025-05-24',
      person_profiles: 'identified_only',
      enable_heatmaps: true,            // where people move and click
      capture_dead_clicks: true,        // clicks that do nothing
      capture_exceptions: true,         // errors visitors run into
      capture_performance: { web_vitals: true } // how fast pages feel
    };
    if (savedReferrer) {
      var domain = '$direct';
      try { domain = new URL(savedReferrer).hostname; } catch (err) {}
      var first = true;
      options.before_send = function (event) {
        if (event && first && event.event === '$pageview') {
          first = false;
          event.properties.$referrer = savedReferrer;
          event.properties.$referring_domain = domain;
        }
        return event;
      };
    }
    window.posthog.init(POSTHOG_KEY, options);
  };
  document.head.appendChild(script);
})();
