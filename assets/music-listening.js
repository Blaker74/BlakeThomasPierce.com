(() => {
  const ytHost = 'https://www.youtube-nocookie.com';
  const playableOrigins = new Set([ytHost, 'https://www.youtube.com']);
  const started = new WeakSet();
  const send = (event, data) => {
    if (typeof window.gtag === 'function') window.gtag('event', event, data);
  };
  const titleFor = element => {
    const card = element.closest('[data-song-title], .video-card');
    return card?.dataset.songTitle || card?.querySelector('h2')?.textContent.trim() || '';
  };
  const listen = frame => {
    if (!frame.src.startsWith(ytHost + '/embed/')) return;
    frame.contentWindow?.postMessage(JSON.stringify({ event:'listening', id:frame.title }), ytHost);
  };
  const bind = frame => {
    frame.addEventListener('load', () => { started.delete(frame); listen(frame); });
    listen(frame);
  };

  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    if (link.matches('[data-play-sikeston], [data-play-featured], [data-play-card]') && !event.ctrlKey && !event.metaKey &&
        !event.altKey && !event.shiftKey && !event.defaultPrevented) {
      const player = link.closest('.feature, .video-card')?.querySelector('.video-frame') || document.getElementById('sikeston-player');
      const poster = player?.querySelector('[data-embed]');
      if (poster) {
        const source = new URL(poster.dataset.embed);
        if (source.origin !== ytHost) return;
        source.searchParams.set('autoplay','1');
        source.searchParams.set('playsinline','1');
        const frame = document.createElement('iframe');
        frame.title = poster.dataset.videoTitle || (titleFor(player) || 'Music') + ' official music video';
        frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        frame.allowFullscreen = true;
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        frame.src = source.href;
        event.preventDefault();
        player.replaceChildren(frame);
        bind(frame);
        if (link === poster) frame.focus({preventScroll:true});
        return;
      }
      const frame = player?.querySelector('iframe');
      if (frame) {
        event.preventDefault();
        frame.contentWindow?.postMessage(JSON.stringify({event:'command',func:'playVideo',args:[]}),ytHost);
        frame.focus({preventScroll:true});
        return;
      }
    }
    const url = new URL(link.href);
    const song = titleFor(link);
    if (url.hostname === 'music.apple.com') {
      send(url.pathname.includes('/artist/') ? 'apple_artist_click' : 'apple_music_click',
        {song_title:song || 'Artist profile',link_url:link.href});
    } else if (['youtu.be','www.youtube.com','youtube.com'].includes(url.hostname)) {
      send('music_youtube_click',{song_title:song || 'YouTube channel',link_url:link.href});
    }
  });
  window.addEventListener('message', event => {
    if (!playableOrigins.has(event.origin)) return;
    const frame = [...document.querySelectorAll('#videos iframe[src]')].find(f => f.contentWindow === event.source);
    if (!frame || started.has(frame)) return;
    let data;
    try { data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data; } catch { return; }
    if (!((data?.event === 'onStateChange' && data.info === 1) ||
          (data?.event === 'infoDelivery' && data.info?.playerState === 1))) return;
    const song = titleFor(frame);
    if (!song) return;
    started.add(frame);
    send('music_video_start',{song_title:song,video_title:frame.title});
  });
  document.querySelectorAll('#videos iframe').forEach(bind);
  setInterval(() => document.querySelectorAll('#videos iframe[src]').forEach(listen),3000);

  const search = document.getElementById('apple-catalog-search');
  const input = document.getElementById('apple-song-search');
  const count = document.getElementById('apple-song-count');
  const clear = document.getElementById('apple-search-clear');
  const normalize = value => value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  const songs = [...document.querySelectorAll('#apple-song-list > article')]
    .map(card => [card, normalize(card.querySelector('h2')?.textContent || '')]);
  if (search && input && count && clear && songs.length) {
    const filter = () => {
      const query = normalize(input.value);
      let total = 0;
      for (const [card, title] of songs) {
        card.hidden = !title.includes(query);
        if (!card.hidden) total++;
      }
      count.textContent = total ? total + (total === 1 ? ' song' : ' songs') : 'No matching songs. Try part of the title.';
      clear.disabled = input.value === '';
    };
    input.addEventListener('input', filter);
    clear.addEventListener('click', () => { input.value = ''; filter(); input.focus(); });
    filter();
    search.hidden = false;
  }
})();
