/* नवीन आवृत्तीची सूचना व अपडेट बटण */
(()=>{
if(!ADMIN_URL)return;
const current=()=>Android.version?Android.version():0;
async function check(){try{
  const r=await(await fetch(ADMIN_URL,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({action:'version'})})).json();
  document.getElementById('upd')?.remove();
  if(!(r.version>current())||!/^https:\/\//.test(r.apk||''))return;
  const bar=document.createElement('div');bar.id='upd';bar.className='card otp';bar.style.margin='10px';bar.textContent='नवीन अपडेट आले आहे. ';
  if(Android.update){const b=document.createElement('button');b.textContent='अपडेट करा';
   const url=r.apk.replace(/^https:\/\/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+).*$/,'https://drive.google.com/uc?export=download&id=$1');
   b.onclick=()=>{b.disabled=true;b.textContent='डाउनलोड होत आहे…';Android.update(url);setTimeout(()=>{b.disabled=false;b.textContent='अपडेट करा'},60000)};bar.append(b);
   /* आपोआप डाउनलोड (प्रत्येक आवृत्तीसाठी एकदा); माहिती आणणे चालू असेल तर नंतर */
   const auto=()=>{if(typeof loading!='undefined'&&loading)return setTimeout(auto,15000);
    try{if(sessionStorage.getItem('upd')==r.version)return;sessionStorage.setItem('upd',r.version)}catch(e){}b.onclick()};setTimeout(auto,500)}
  document.querySelector('header').after(bar)}catch(e){}}
check();setInterval(check,30*60*1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
})();
