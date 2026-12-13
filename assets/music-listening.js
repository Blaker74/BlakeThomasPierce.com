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
  const moods = new Map([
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
      ['6846617671', 'Eli pours a lifetime of hurt into his daddy’s harmonica. For when you need to let it out.'],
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
  ]);
  const explanations = new Map([...moods.values()].flat().reverse());
  // Phrases can suggest several songs. A specific memory outranks a general feeling.
  const rules = [
    [/missing my mom|miss my mom|mother died|lost my mom/, ['6840240117','6840375147'], 5],
    [/mom|mother|mama|momma|mum|mommy/, ['6840240117','6840375147'], 9],
    [/dad|daddy|father|pops|call home/, ['6840238204','6840240020'], 8],
    [/grandpa|grandfather|granddad|poppy|papaw|coal miner/, ['6840496820','6840238204'], 10],
    [/grief|grieving|passed away|funeral|died|loss|lost (?:my|someone)|miss(?:ing)? (?:him|her|somebody|someone|my family)/, ['I miss somebody', 'I need a good cry'], 3],
    [/lonely|alone|lonesome|sunday|empty house|isolation|isolated/, ['6840240020','6840375147','6841255371'], 5],
    [/sad|sorrow|unhappy|gloomy|low|shattered|hurting|emotional|blue|down|depressed|depression|cry|crying|tears|heartbroken|heartache|breakup|broken heart|broke up|dumped|left me|numb|empty|miserable|melancholy|lost/, ['I need a good cry', 'I need peace'], 3],
    [/anxious|anxiety|uneasy|panic|nervous wreck|worry|worried|restless|scared|afraid|insomnia|cant sleep|racing thoughts|overthinking|mind wont stop|nervous|snow|winter/, ['6845017132','6840239934','6841286370'], 6],
    [/peace|peaceful|quiet|calm|unwind|relax|relaxing|slow down|wind down|stressed|stress|exhausted|tired|overwhelmed|worn out|burnt out|burned out|rough day|hard day|bad day|long (?:day|week)|chill|comfort|soothing|breathe/, ['I need peace'], 4],
    [/god|church|pray|prayer|faith|grateful|thankful|forgive|forgiveness|spiritual|blessed/, ['6840239934','6841286370','6845017132'], 7],
    [/eternity|afterlife|heaven|afraid of dying/, ['6841286370','6840239934'], 8],
    [/love|romantic|romance|sweetheart|wife|husband|girlfriend|boyfriend|partner|date night|falling for/, ['I’m in love'], 5],
    [/anniversary|wedding|married|kids|children|growing up|growing old|empty nest|babies|daughter|son/, ['6843719437','6840238204'], 7],
    [/home|homesick|home sick|hometown|missouri|sikeston|bootheel|nostalgic|nostalgia|memories|good old days|childhood|family/, ['I’m homesick'], 4],
    [/river|mississippi|twain|writing|writer/, ['6840834030','6840239883'], 9],
    [/christmas|santa|holidays/, ['6840840033','6840239883'], 9],
    [/underdog|win|motivation|motivated|motivate|inspiration|hope|hopeful|encouragement|strength|strong|give up|giving up|hopeless|defeated|encouraged|discouraged|lift my spirits|rough week|keep going|fight back|comeback|need a boost|pick me up|overlooked|underrated|undervalued|prove|determined|confident|proud|counted me out/, ['I need a win'], 6],
    [/doubted|prove them wrong|revenge|payback|gave up on me/, ['6843719676','6840237796'], 8],
    [/angry|anger|mad|pissed|rage|furious|frustrated|fed up|had enough|bills|broke|money|boss|work|job|grind|trapped|stuck|sick of|working/, ['I’m fed up', 'I need a win'], 4],
    [/corruption|western|injustice|politics|wild west/, ['6840678804','6842265597'], 8],
    [/war|world news|end of the world|nuclear/, ['6845018047','6843719121'], 9],
    [/explode|scream|boiling|storm inside|break free/, ['6843719121','6842265597'], 7],
    [/drive|driving|ride|cruise|cruising|highway|open road|road trip|hit the road|road|truck|trucking|car|speed|freedom|fast|adrenaline|escape|corvette|i 55/, ['Let’s ride'], 5],
    [/chevy|moonshine|copperhead|outlaw/, ['6843148239','6840802108'], 8],
    [/bandit|trans am|black bird/, ['6840802108','6843719524'], 9],
    [/party|fun|upbeat|happy|celebrate|celebrating|energy|energetic|excited|good mood|tailgate|bonfire|weekend|rock|feel good|pump me up|hyped/, ['Ready to party', 'Make me smile'], 5],
    [/dance|dancing|boots|line dance|dance floor|two step/, ['6840238356','6845279327','6845279611'], 9],
    [/rodeo|cowboy|bull riding/, ['6845279611','6840238356'], 9],
    [/smile|laugh|funny|silly|humor|cheer|cheerful|cheer me up|feel better|lighthearted|brighten|bored|flea market|antiques/, ['Make me smile'], 6],
    [/dog|bloodhound|holler|backwoods/, ['6840243071','6840238350'], 8],
    [/coffee|morning|caffeine/, ['6840652458','6840238350'], 8],
    [/dark|haunted|ghost|ghosts|creepy|spooky|scary|midnight|supernatural|horror|eerie|chills/, ['Something dark'], 6],
    [/cheating|cheated|betrayed|betrayal|suspicious|lied|unfaithful/, ['6841768275','6840375147'], 9],
    [/whiskey|whisky|bourbon|drinking/, ['6841255371','6840240020'], 7],
    [/harmonica|devil|demon|demons|hell|malachi|poverty/, ['6846617671','6841255371'], 9],
    [/cello|fiddle|steel guitar|good cry|let it out/, ['6840375147','6846617671'], 8]
  ];
  function recommend(raw) {
    const text = raw.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9,.!?]+/g,' ')
      .replace(/\bnot (?:feeling )?happy\b/g, 'unhappy')
      .replace(/\b(?:cant|cannot) (?:stop|quit) crying\b/g, 'sad crying')
      .replace(/\b(?:dont want to|cant) give up\b/g, 'keep going')
      .replace(/\b(?:want|need) to (?:be |feel )?less (?:stressed|anxious|angry)\b/g, 'need peace')
      .replace(/\b(?:dont want to be sad|want to feel less sad)\b/g, 'need to feel better')
      .trim();
    const scores = new Map(), excluded = new Set(), desired = new Set();
    for (const clause of text.replace(/\b(?:and|just) (?=(?:i )?(?:just )?(?:want|need|would like|could use|ready))/g, ", ").split(/[,!?.]|\b(?:but|instead|however)\b/)) {
      for (const [pattern, targets, weight] of rules) {
        const match = new RegExp('\\b(?:' + pattern.source + ')\\b').exec(clause);
        if (!match) continue;
        if (match[0] === 'down' && /slow down|calm down|wind down/.test(clause)) continue;
        if (match[0] === 'broke' && /broke up/.test(clause)) continue;
        const before = clause.slice(0, match.index);
        const negative = /\b(?:no|not|dont|avoid|nothing|without|skip)(?: \w+){0,4} $/.test(before);
        const wanted = /\b(?:want|need|would like|looking for|give me|make me|something|play|ready for|ready to|could use)\b/.test(before);
        targets.forEach((target, rank) => {
          const ids = moods.has(target) ? moods.get(target).map(([id]) => id) : [target];
          ids.forEach((id, pos) => {
            if (negative) { if (!rank || !moods.has(target)) excluded.add(id); return; }
            if (wanted && (!rank || !moods.has(target))) desired.add(id);
            const value = weight * (wanted ? 4 : 1) / (1 + rank * 0.65 + pos * 0.35);
            scores.set(id, (scores.get(id) || 0) + value);
          });
        });
      }
    }
    return [...scores].filter(([id]) => catalog.has(id) && !excluded.has(id) && (!desired.size || desired.has(id)))
      .sort((a,b) => b[1] - a[1]).slice(0,3).map(([id]) => id);
  }
  const words = document.getElementById('mood-words');
  const status = document.getElementById('mood-status');
  const hint = document.getElementById('mood-hint');
  const picks = document.getElementById('mood-picks');
  const initial = [status.textContent, hint.textContent];
  function add(parent, tag, text) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    parent.append(el);
    return el;
  }
  document.getElementById('mood-find').addEventListener('click', () => {
    picks.replaceChildren();
    const matches = recommend(words.value);
    hint.hidden = matches.length > 0;
    if (!matches.length) {
      status.textContent = 'Tell me a little more';
      hint.textContent = 'Try a feeling like “homesick,” a memory like “fishing with Grandpa,” or a goal like “I want to dance.”';
      words.focus();
      return;
    }
    status.textContent = matches.length === 1 ? 'My pick for you' : 'My picks for you';
    for (const id of matches) {
      const song = catalog.get(id);
      const card = add(picks, 'article');
      card.dataset.songTitle = song.title;
      if (song.image) {
        const cover = add(card, 'img');
        cover.alt = '';
        cover.src = song.image;
      }
      const copy = add(card, 'div');
      add(copy, 'h4', song.title);
      add(copy, 'p', explanations.get(id));
      const link = add(copy, 'a', 'Listen on Apple Music ↗');
      link.href = song.href;
      link.setAttribute('aria-label', 'Listen to ' + song.title + ' on Apple Music');
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    document.getElementById('mood-results').focus();
  });
  document.getElementById('mood-reset').addEventListener('click', () => {
    words.value = '';
    picks.replaceChildren();
    [status.textContent, hint.textContent] = initial;
    hint.hidden = false;
    words.focus();
  });
  picker.hidden = false;
})();
