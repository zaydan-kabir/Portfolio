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

  var script = document.createElement('script');
  script.src = POSTHOG_ASSETS + '/static/array.js';
  script.async = true;
  script.onload = function () {
    var options = {
      api_host: POSTHOG_HOST,
      defaults: '2025-05-24',
      person_profiles: 'identified_only'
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
