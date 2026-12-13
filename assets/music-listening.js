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

  // Each group is ordered by best first match. Keys are existing Apple album IDs.
  const picker = document.getElementById('mood-picker');
  if (!picker) return;
  const catalog = new Map();
  for (const [card] of songs) {
    const link = card.querySelector('a[href^="https://music.apple.com/us/album/"]');
    if (!link) continue;
    const id = new URL(link.href).pathname.split('/').pop();
    catalog.set(id, { title: card.querySelector('h2').textContent, href: link.href,
      image: card.querySelector('img')?.src });
  }
  const moods = [
    ['I need peace', [
      ['6840239934', 'A prayer from the porch when you need the thunder to carry what you can’t put into words.'],
      ['6845017132', 'When your thoughts won’t slow down, sit on a Missouri porch and listen to the snow come in.'],
      ['6841286370', 'For a quiet night when the big questions about faith and what comes next keep you awake.']
    ]],
    ['I miss somebody', [
      ['6840240117', 'For the day you lose your mom and can’t understand how the rest of the world keeps moving.'],
      ['6840240020', 'A rainy Sunday, a quiet phone and memories of Daddy that won’t let go.'],
      ['6840496820', 'For remembering the tough old man with a soft spot for you. This one’s for my grandpa.'],
      ['6840238204', 'If you’ve been meaning to call Dad, this one gives you a reason to do it today.']
    ]],
    ['I’m in love', [
      ['6841767441', 'When a simple “I love you” feels too small for the person you need like air.'],
      ['6843719437', 'A first dance, sleeping babies and a quiet house years later, all under the same moon.']
    ]],
    ['I’m homesick', [
      ['6840239883', 'A trip down the streets of my hometown for anybody who misses the people back home.'],
      ['6840834030', 'Go back to a schoolboy’s first poem and the river that got him dreaming about writing.'],
      ['6840840033', 'Christmas in Missouri, with Santa following the river and a fiddle ringing through the hills.'],
      ['6840496820', 'A grandson’s memories of the coal miner he looked up to.']
    ]],
    ['I need a win', [
      ['6840237796', 'For everybody who keeps showing up after somebody counted them out.'],
      ['6843719676', 'When the people who walked past you are about to find out what you can do.']
    ]],
    ['I’m fed up', [
      ['6842265597', 'When the truck won’t start, the bills keep coming and somebody else makes all the rules.'],
      ['6840678804', 'An outlaw anthem for working folks who’ve had enough of greed and crooked deals.'],
      ['6845018047', 'For the tension of watching world leaders take us closer to the brink.'],
      ['6843719121', 'For the days you can feel a storm building under your skin.']
    ]],
    ['Let’s ride', [
      ['6843719524', 'Trade a worn-out truck for a Corvette and take a wild ride up I-55 toward St. Louis.'],
      ['6843148239', 'An Ozarks moonshine run with a copperhead on the hood and trouble in the rearview.'],
      ['6840802108', 'Black Trans Am, open highway and that Bandit feeling.']
    ]],
    ['Ready to party', [
      ['6845279327', 'Mud, tailgates and a Missouri crowd that won’t let a downpour end Saturday night.'],
      ['6840238356', 'Grab a partner and put those boots to work on the Sikeston Saloon dance floor.'],
      ['6845279611', 'Eight seconds on a bull, thunder over the midway and a whole night under the arena lights.']
    ]],
    ['Make me smile', [
      ['6840238350', 'A Missouri treasure hunt for anybody who brakes for a flea market.'],
      ['6840243071', 'Meet a moonshiner named Zeke and the bloodhound who keeps life interesting.'],
      ['6840652458', 'A little drive-thru kindness and a cup of coffee to turn the morning around.']
    ]],
    ['I need a good cry', [
      ['6840375147', 'When words won’t help, let the cello, fiddle and steel guitar do the talking.'],
      ['6841255371', 'A lonely man tells a story over whiskey that brings even a demon to tears.'],
      ['6840240117', 'For the ache of missing Mom while the world goes on around you.']
    ]],
    ['Something dark', [
      ['6845019135', 'A ghost trucker has been searching for his family since 1809. Ride shotgun after midnight.'],
      ['6841768275', 'A storm rolls in and a woman waiting up for her husband begins to suspect the worst.'],
      ['6841255371', 'A stranger sits down for a drink in the rain. What could make a demon cry?'],
      ['6843719121', 'What would happen if the storm inside a man could break free of his body?']
    ]]
  ];
  const explanations = new Map(moods.flatMap(([, picks]) => picks));
  const all = [...catalog.keys()].map(id => [id, explanations.get(id) || 'Discover another song from the catalog.']);
  moods.push(['Surprise me', all]);
  const choices = document.getElementById('mood-choices');
  const cover = document.getElementById('mood-cover');
  const next = document.getElementById('mood-next');
  let matches = [], index = 0;
  function showPick() {
    const [id, reason] = matches[index];
    const song = catalog.get(id);
    document.getElementById('mood-position').textContent = 'Your pick · ' + (index + 1) + ' of ' + matches.length;
    document.getElementById('mood-title').textContent = song.title;
    document.getElementById('mood-pick').dataset.songTitle = song.title;
    document.getElementById('mood-reason').textContent = reason;
    document.getElementById('mood-listen').href = song.href;
    cover.hidden = !song.image;
    if (song.image) cover.src = song.image;
    next.hidden = matches.length < 2;
  }
  for (const [label, picks] of moods) {
    const available = picks.filter(([id]) => catalog.has(id));
    if (!available.length) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => {
      for (const item of choices.children) item.setAttribute('aria-pressed', String(item === button));
      matches = available.slice();
      if (picks === all) {
        for (let i = matches.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [matches[i], matches[j]] = [matches[j], matches[i]];
        }
      }
      const links = document.getElementById('mood-links');
      document.getElementById('mood-more').open = false;
      links.replaceChildren();
      for (const [id] of matches) {
        const song = catalog.get(id);
        const link = document.createElement('a');
        link.textContent = song.title + ' ↗';
        link.href = song.href;
        link.dataset.songTitle = song.title;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        links.append(link);
      }
      index = 0;
      showPick();
    });
    choices.append(button);
  }
  next.addEventListener('click', () => {
    index = (index + 1) % matches.length;
    showPick();
  });
  if (choices.firstElementChild) {
    choices.firstElementChild.click();
    picker.hidden = false;
  }
})();
