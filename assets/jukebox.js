(() => {
  const box = document.getElementById('jukebox');
  if (!box) return;
  const get = key => document.getElementById('jb-' + key);
  const strips = [...box.querySelectorAll('[data-code]')];
  const banks = [...box.querySelectorAll('[data-bank]')];
  const coin = get('coin'), code = get('code'), cover = get('cover');
  const listen = get('listen'), message = get('message');
  const songs = new Map();
  const ready = 'Pick a title below or enter its number.';
  const unpaid = 'One virtual quarter per song. Always free.';
  let credit = false;
  function page(letter) {
    for (const bank of banks) bank.setAttribute('aria-pressed', String(bank.dataset.bank === letter));
    for (const strip of strips) strip.hidden = strip.dataset.code[0] !== letter;
  }
  function select(key) {
    if (!credit) {
      message.textContent = 'Tap Insert quarter first. It’s free!';
      coin.focus();
      return;
    }
    const song = songs.get(key);
    if (!song) {
      message.textContent = 'Try A01–A12, B01–B12 or C01–C08. Your quarter is still good.';
      code.select();
      return;
    }
    credit = false;
    coin.disabled = false;
    box.classList.remove('jb-paid');
    coin.querySelector('b').textContent = 'Insert quarter';
    code.value = key;
    page(key[0]);
    for (const strip of strips) strip.removeAttribute('aria-current');
    song.strip.setAttribute('aria-current','true');
    get('light').textContent = '★  Selection ' + key + '  ★';
    get('title').textContent = song.title;
    get('tip').textContent = 'Blake Pierce · BTP Records';
    cover.hidden = false;
    cover.alt = song.title + ' album cover';
    cover.src = song.cover;
    listen.href = song.url;
    listen.dataset.songTitle = song.title;
    listen.hidden = false;
    message.textContent = 'Want another song? Drop in another free quarter.';
    listen.focus({preventScroll:true});
    get('stage').scrollIntoView({block:'nearest'});
  }
  for (const strip of strips) {
    const {code:key,cover} = strip.dataset;
    songs.set(key, {strip, title:strip.querySelector('span').textContent, cover, url:strip.href});
    // Without JS, strips remain direct listening links.
    strip.removeAttribute('href');
    strip.setAttribute('role','button');
    strip.tabIndex = 0;
    strip.addEventListener('click', () => select(key));
    strip.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        select(key);
      }
    });
  }
  for (const bank of banks) bank.addEventListener('click', () => page(bank.dataset.bank));
  coin.addEventListener('click', () => {
    if (credit) return;
    credit = true;
    coin.disabled = true;
    box.classList.add('jb-paid');
    coin.querySelector('b').textContent = '1 credit';
    code.value = '';
    message.textContent = ready;
    get('light').textContent = '★  1 CREDIT  ★';
    get('title').textContent = 'Make a selection';
    get('tip').textContent = 'Tap a title or type its code, like A11.';
    cover.hidden = true;
    listen.hidden = true;
    listen.removeAttribute('href');
    for (const strip of strips) strip.removeAttribute('aria-current');
    if (window.matchMedia('(pointer:fine)').matches) code.focus({preventScroll:true});
  });
  get('form').addEventListener('submit', event => {
    event.preventDefault();
    const key = code.value.toUpperCase().replace(/\s+/g,'').replace(/^([ABC])(\d)$/, '$10$2');
    select(key);
  });
  cover.addEventListener('error', () => { cover.hidden = true; });
  page(strips.find(strip => '#' + strip.id === location.hash)?.dataset.code[0] || 'A');
  message.textContent = unpaid;
  box.querySelector('.jb-controls').hidden = false;
  box.querySelector('.jb-banks').hidden = false;
})();
