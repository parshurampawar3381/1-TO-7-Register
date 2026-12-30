/* नवीन आवृत्तीची सूचना व अपडेट बटण */
(()=>{
if(!ADMIN_URL)return;
const current=()=>Android.version?Android.version():0;
async function check(){try{
  const r=await(await fetch(ADMIN_URL,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify({action:'version'})})).json();
  document.getElementById('upd')?.remove();
  if(!(r.version>current())||!/^https:\/\//.test(r.apk||''))return;
  const bar=document.createElement('div');bar.id='upd';bar.className='card otp';bar.style.margin='10px';bar.textContent='नवीन अपडेट आले आहे. ॲप अपडेट करा. ';
  if(Android.update){const b=document.createElement('button');b.textContent='अपडेट करा';b.onclick=()=>{b.disabled=true;b.textContent='डाउनलोड होत आहे…';Android.update(r.apk)};bar.append(b)}
  else{const i=document.createElement('input');i.readOnly=true;i.value=r.apk;i.style.width='100%';i.onclick=()=>i.select();bar.append('ही लिंक कॉपी करून Chrome मध्ये उघडा:',i)}
  document.querySelector('header').after(bar)}catch(e){}}
check();document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
})();
