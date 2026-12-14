(()=>{
 const $=x=>document.getElementById('btp-'+x),key='btp-member-v1';
 async function rpc(fn,data){
 const r=await fetch('https://bncqcdlzmawlmfworalq.supabase.co/rest/v1/rpc/'+fn,{method:'POST',headers:{apikey:'sb_publishable_yz-vrCD_has1enE2Zh5qyQ_IAz7gk80','Content-Type':'application/json'},body:JSON.stringify(data),cache:'no-store'});
 if(!r.ok)throw Error();return r.json()}
 async function board(){
 $('month').textContent=new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric',timeZone:'America/Chicago'}).format(new Date());
 try{const rows=await rpc('btp_board',{});$('list').replaceChildren();
 if(!rows.length)$('list').textContent='The first spot is open. Check in to claim it!';
 for(const r of rows){const li=document.createElement('li');li.textContent=r.nickname+' · '+r.points+(r.points===1?' point':' points');$('list').append(li)}
 }catch{$('list').textContent='Board unavailable. Please reload.'}}
 function member(yes){$('join').hidden=yes;$('member').hidden=!yes}
 async function check(action){
 const btns=document.querySelectorAll('#fans>div:first-child button');btns.forEach(b=>b.disabled=true);
 try{let ticket=localStorage.getItem(key);
 if(!ticket&&action!=='join'){member(false);return}
 if(!ticket){ticket=crypto.randomUUID();localStorage.setItem(key,ticket)}
 const r=await rpc('btp_checkin',{ticket,nickname_input:$('join').elements.alias.value,action_name:action});
 $('result').textContent=({approved:'Check-in counted!',pending:'Check-in counted. Your nickname is awaiting review.',already:'You’re already checked in today.',hidden:'This name was not approved.',taken:'Nickname taken. Try another.',busy:'Please try later.',left:'You left the board. Your score was deleted.',invalid:'Please join with a valid nickname.'})[r]||'Please try again.';
 if(['left','invalid','taken','busy'].includes(r)){localStorage.removeItem(key);member(false);if(r==='left')$('join').reset()}else member(true);
 board()
 }catch{$('result').textContent='Couldn’t save. Allow browser storage and try again.'}finally{btns.forEach(b=>b.disabled=false)}}
 $('join').onsubmit=e=>{e.preventDefault();check('join')};
 $('today').onclick=()=>check('check');$('leave').onclick=()=>{if(confirm('Delete your check-ins and leave the board?'))check('leave')};
 let last,id;
 $('book').onsubmit=async e=>{e.preventDefault();const form=e.target,f=form.elements,b=form.querySelector('button'),sender=f.sender.value.trim();
 if(!sender){$('sent').textContent='Please enter a name.';return}
 const message=[f.town.value.trim()&&'Hometown: '+f.town.value.trim(),f.song.value.trim()&&'Favorite: '+f.song.value.trim(),f.words.value.trim()].filter(Boolean).join('\n')||'Signed the guestbook';
 b.disabled=true;
 try{let draft=JSON.stringify([sender,message]);if(last!==draft){id=crypto.randomUUID();last=draft}
 const r=await rpc('btp_submit_fan_note',{note_id:id,note_topic:'guestbook',sender,message,company:f.company.value});
 if(r==='received'){form.reset();$('sent').textContent='Thanks for signing! Your note went to Blake.'}else $('sent').textContent='Please try again later.'
 }catch{$('sent').textContent='Couldn’t send. Please try again.'}finally{b.disabled=false}};
 try{member(!!localStorage.getItem(key))}catch{}board()
})();