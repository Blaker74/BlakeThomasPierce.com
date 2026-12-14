(() => {
  'use strict';
  const base = 'https://bncqcdlzmawlmfworalq.supabase.co';
  const apikey = 'sb_publishable_yz-vrCD_has1enE2Zh5qyQ_IAz7gk80';
  const el = id => document.getElementById(id);
  const login = el('owner-login'), email = el('owner-email'), password = el('owner-password');
  const loginButton = el('login-button'), status = el('inbox-status'), list = el('fan-messages');
  const loginPanel = el('login-panel'), inboxPanel = el('inbox-panel');
  const refresh = el('refresh'), logout = el('logout'), more = el('load-more');
  const pageSize = 40;
  let session = null, page = 0, generation = 0;
  const displayed = new Set();
  function announce(message) { status.textContent = message; }
  function privateCall(path, { method = 'GET', token, body } = {}) {
    const headers = { apikey, Accept:'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    return fetch(base + path, {
      method, headers, body, credentials:'omit', cache:'no-store',
      redirect:'error', referrerPolicy:'no-referrer', signal:AbortSignal.timeout(12000)
    });
  }
  function lock(message = '') {
    generation++;el('fan-summary').replaceChildren();el('fan-review').replaceChildren();
    session = null;
    page = 0;
    displayed.clear();
    list.replaceChildren();
    more.hidden = true;
    refresh.disabled = false;
    more.disabled = false;
    inboxPanel.hidden = true;
    loginPanel.hidden = false;
    password.value = '';
    loginButton.disabled = false;
    announce(message);
  }
  function signOut(token) {
    if (token) void privateCall('/auth/v1/logout?scope=local', { method:'POST', token }).catch(() => {});
  }
  function render(note) {
    const card = document.createElement('li');
    card.className = 'note';
    const sender = document.createElement('h3');
    sender.textContent = note.visitor_name;
    const meta = document.createElement('p');
    meta.className = 'meta';
    const date = new Date(note.received_at);
    const when = Number.isNaN(date.getTime()) ? '' :
      new Intl.DateTimeFormat(undefined, { dateStyle:'medium', timeStyle:'short' }).format(date);
    meta.textContent = note.topic + (when ? ' · ' + when : '');
    const message = document.createElement('p');
    message.className = 'message';
    message.textContent = note.comment_text;
    card.append(sender, meta, message);
    list.append(card);
  }
  async function review(fan=null,decision=null){
    const token=session, active=generation;
    if(!token)return;
    try{
      const response=await privateCall('/rest/v1/rpc/btp_review_fans',{method:'POST',token,body:JSON.stringify({fan,decision})});
      if(!response.ok)throw Error();
      const data=await response.json();
      if(active!==generation)return;
      const panel=el('fan-review');panel.replaceChildren();
      panel.textContent=data.length?'':'No fan check-ins yet.';
      for(const r of data){
        const item=document.createElement('p');item.textContent=r.alias_name+' · '+r.points+' this month · '+r.status+' ';
        for(const d of r.status==='pending'?['approved','hidden']:['hidden']){
          const btn=document.createElement('button');btn.textContent=d==='approved'?'Approve':'Hide';
          btn.onclick=()=>{if(d==='approved'||confirm('Hide this fan from the board?'))review(r.entry,d)};
          item.append(btn)
        }panel.append(item)
      }
      const v=await privateCall('/rest/v1/rpc/btp_home_visits',{method:'POST',body:'{"record_visit":false}'});
      const count=v.ok?await v.json():'—';
      if(active===generation)el('fan-summary').textContent=count+' site visits · '+data.filter(x=>x.points>0).length+' fans checked in this month · '+data.filter(x=>x.status==='pending').length+' awaiting approval';
    }catch{if(active===generation)el('fan-summary').textContent='Could not refresh visitor dashboard.'}
  }
  async function loadNotes(reset = false) {
    if (!session || refresh.disabled) return;
    if(reset)void review();
    const active = generation, token = session;
    refresh.disabled = true;
    more.disabled = true;
    announce('Loading notes…');
    try {
      const offset = reset ? 0 : page * pageSize;
      const q = new URLSearchParams({select:'id,received_at,topic,visitor_name,comment_text',
        order:'received_at.desc,id.desc',limit:String(pageSize + 1),offset:String(offset)});
      const r = await privateCall('/rest/v1/btp_fan_notes?' + q.toString(), {token});
      if (active !== generation) return;
      if (r.status === 401 || r.status === 403) { lock('Your session ended. Sign in again to read your notes.'); return; }
      if (!r.ok) throw new Error();
      const rows = await r.json();
      if (active !== generation) return;
      if (!Array.isArray(rows)) throw new Error();
      if (reset) {
        displayed.clear();
        list.replaceChildren();
        page = 0;
      }
      for (const row of rows.slice(0, pageSize)) {
        if (!displayed.has(row.id)) { render(row); displayed.add(row.id); }
      }
      page++;
      more.hidden = rows.length <= pageSize;
      announce(displayed.size ? '' : 'No notes yet. New notes will show up here.');
    } catch {
      if (active === generation) announce('Couldn’t load your notes. Tap Refresh to try again.');
    } finally {
      if (active === generation) refresh.disabled = more.disabled = false;
    }
  }
  login.addEventListener('submit', async event => {
    event.preventDefault();
    if (loginButton.disabled) return;
    const active = generation;
    loginButton.disabled = true;
    announce('Signing in…');
    let token = null;
    try {
      const body = JSON.stringify({ email:email.value.trim(), password:password.value });
      password.value = '';
      const r = await privateCall('/auth/v1/token?grant_type=password', {method:'POST', body});
      if (active !== generation) return;
      if (r.status === 429) { announce('Too many sign-in attempts. Wait a little, then try again.'); return; }
      if ([400,401,422].includes(r.status)) { announce('That sign-in didn’t work. Check your email and password.'); return; }
      if (!r.ok) throw new Error();
      token = (await r.json()).access_token;
      if (active !== generation) { signOut(token); return; }
      if (typeof token !== 'string' || !token) throw new Error();
      const check = await privateCall('/rest/v1/rpc/btp_fan_notes_is_owner', {method:'POST', token, body:'{}'});
      if (active !== generation) { signOut(token); return; }
      if (!check.ok) throw new Error();
      const allowed = await check.json();
      if (active !== generation) { signOut(token); return; }
      if (allowed !== true) {
        signOut(token);
        announce('That account doesn’t have access to this inbox.');
        return;
      }
      session = token;
      loginPanel.hidden = true;
      inboxPanel.hidden = false;
      await loadNotes(true);
    } catch {
      if (token && !session) signOut(token);
      if (active === generation) announce('Couldn’t connect to sign-in. Please try again.');
    } finally {
      if (active === generation) loginButton.disabled = false;
    }
  });
  refresh.addEventListener('click', () => void loadNotes(true));
  more.addEventListener('click', () => void loadNotes());
  logout.addEventListener('click', () => {
    const token = session;
    lock('You’re signed out.');
    signOut(token);
    email.focus();
  });
  // Keep credentials and notes out of browser storage and the back-forward cache.
  window.addEventListener('pagehide', () => lock());
  loginButton.disabled = false;
})();
