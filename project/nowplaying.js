// "Now playing" corner on the landing page.
// Spotify → Last.fm (scrobbling) → this script. Last.fm's public API is read-only and
// meant to be called from the browser, so no login or secret is stored here.
//
// To switch it on, fill in the two values below:
//   user: your Last.fm username
//   key:  a Last.fm API key (free: https://www.last.fm/api/account/create)
// While either is empty, the corner stays hidden.
(function () {
  const LASTFM = { user: '', key: '' };
  const REFRESH_MS = 30000;

  const box = document.getElementById('now-playing');
  if (!box || !LASTFM.user || !LASTFM.key) return;

  const art = box.querySelector('.np-art');
  const state = box.querySelector('.np-label');  // the words only; the bars beside them stay
  const track = box.querySelector('.np-track');
  const artist = box.querySelector('.np-artist');

  async function update() {
    try {
      const url = 'https://ws.audioscrobbler.com/2.0/?method=user.getrecenttracks&limit=1&format=json' +
        '&user=' + encodeURIComponent(LASTFM.user) + '&api_key=' + encodeURIComponent(LASTFM.key);
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error('Last.fm ' + res.status);
      const data = await res.json();
      const t = data && data.recenttracks && [].concat(data.recenttracks.track || [])[0];
      if (!t) { box.hidden = true; return; }
      const playing = !!(t['@attr'] && t['@attr'].nowplaying === 'true');
      const img = [].concat(t.image || []).map(i => i['#text']).filter(Boolean);
      state.textContent = playing ? 'now playing' : 'last played';
      track.textContent = t.name || '';
      artist.textContent = (t.artist && (t.artist['#text'] || t.artist.name)) || '';
      box.href = t.url || 'https://www.last.fm/user/' + encodeURIComponent(LASTFM.user);
      box.classList.toggle('is-playing', playing);
      if (img.length) { art.src = img[Math.min(1, img.length - 1)]; art.hidden = false; } else { art.hidden = true; }
      box.setAttribute('aria-label', (playing ? 'Now playing: ' : 'Last played: ') + track.textContent + ' by ' + artist.textContent);
      box.hidden = false;
    } catch (err) {
      box.hidden = true;   // fail quietly; try again on the next tick
    }
  }

  update();
  let timer = setInterval(update, REFRESH_MS);
  document.addEventListener('visibilitychange', () => {
    clearInterval(timer);
    if (!document.hidden) { update(); timer = setInterval(update, REFRESH_MS); }
  });
})();
