/* गावनिहाय वापर व ॲडमिन पॅनेल (लोगोवर ७ क्लिक) */
(()=>{
const FAIL='सर्व्हर त्रुटी. इंटरनेट तपासा.';
const main=document.querySelector('main'),box=document.createElement('div');box.style.padding='14px';main.before(box);
const el=(tag,text,parent)=>{const x=document.createElement(tag);if(text!=null)x.textContent=text;parent.append(x);return x};
const card=title=>{box.replaceChildren();const c=el('div',null,box);c.className='card';el('h3',title,c);return c};
const input=(c,hint,type)=>{const i=el('input',null,c);i.placeholder=hint;i.type=type||'text';i.style.cssText='display:block;width:100%;box-sizing:border-box;margin:8px 0';return i};
const button=(c,label,fn)=>{const b=el('button',label,c);b.onclick=fn;b.style.margin='4px';return b};
const call=async body=>{const r=await fetch(ADMIN_URL,{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(body)});return r.json()};
const profile=()=>{try{return JSON.parse(localStorage.getItem('village'))}catch(e){return null}};
const ids=['district','taluka','gp'],sel=id=>document.getElementById(id),msg=t=>sel('msg').textContent=t;
let isAdmin=false;
/* स्वतःचे गाव निवडून ठेवणे (लिंक दर वेळी बदलू शकतात म्हणून नावावरून) */
async function pin(p){for(let i=0;i<3;i++){await load(i,i?sel(ids[i-1]).value:undefined);const o=[...sel(ids[i]).options].find(o=>o.text==p[ids[i]]);if(!o)throw new Error(sel('msg').textContent||FAIL);sel(ids[i]).value=o.value;sel(ids[i]).disabled=true}msg('')}
function free(){ids.forEach(id=>sel(id).disabled=false);box.replaceChildren();main.style.display='';sync()}
/* लॉगिननंतरच टॅब; Excel फक्त ॲडमिनसाठी */
function sync(){sel('tabs').style.display=main.style.display=='none'?'none':'';sel('xl').style.display=isAdmin?'':'none'}
new MutationObserver(sync).observe(main,{attributes:true,attributeFilter:['style']});
function retry(text){main.style.display='none';const c=card(text||FAIL);button(c,'पुन्हा प्रयत्न करा',gate)}
const save=r=>localStorage.setItem('village',JSON.stringify({mobile:r.mobile,token:r.token}));
const check=()=>{const p=profile();return call({action:'check',mobile:p.mobile,token:p.token})};
const out=document.createElement('button');out.textContent='बाहेर पडा';out.className='ctl';out.hidden=true;out.onclick=()=>{localStorage.removeItem('village');location.reload()};main.append(out);
async function gate(){
 if(!ADMIN_URL||isAdmin){free();out.hidden=!ADMIN_URL;if(sel('district').options.length<2)load(0);return}
 main.style.display='none';const p=profile();if(!p||!p.token)return login();
 card('थांबा…');
 try{const r=await check();if(r.reset){localStorage.removeItem('village');return login()}if(!r.ok)return retry();
  box.replaceChildren();main.style.display='';out.hidden=false;document.querySelectorAll('details').forEach(d=>d.hidden=true);try{await pin(r)}catch(e){retry(e.message)}}catch(e){retry()}}
function login(){main.style.display='none';const c=card('लॉगिन'),m=input(c,'मोबाईल क्रमांक','tel'),w=input(c,'पासवर्ड','password'),note=el('p','',c);
 button(c,'लॉगिन करा',async()=>{note.textContent='थांबा…';try{const r=await call({action:'login',mobile:m.value,password:w.value});
   if(r.wrong){note.textContent='मोबाईल किंवा पासवर्ड चुकीचा';return}if(!r.ok)throw 0;save(r);gate()}catch(e){note.textContent=FAIL}});
 button(c,'नवीन नोंदणी',register);button(c,'पासवर्ड विसरलात?',forgot)}
/* जिल्हा → तालुका → ग्रामपंचायत निवड */
function places(c){const picks=['जिल्हा','तालुका','ग्रामपंचायत'].map(t=>{el('div',t,c);const s=el('select',null,c);s.style.cssText='width:100%;margin-bottom:8px';return s}),note=el('p','',c);
 const fill=async(i,url)=>{picks.slice(i).forEach(s=>s.replaceChildren());note.textContent='यादी येत आहे…';
  try{const a=await api('/links',{level:ids[i],url});picks[i].replaceChildren(new Option('निवडा',''),...a.map(x=>new Option(x.name,x.url)));note.textContent=''}catch(e){note.textContent=e.message}};
 picks.forEach((s,i)=>s.onchange=()=>{picks.slice(i+1).forEach(x=>x.replaceChildren());if(i<2&&s.value)fill(i+1,s.value)});fill(0);return{picks,note}}
function forgot(){const c=card('पासवर्ड बदला'),n=input(c,'नोंदणीतील पूर्ण नाव'),m=input(c,'नोंदणीतील मोबाईल','tel'),{picks,note}=places(c),q=input(c,'गुप्त शब्द','password'),show=el('div','',c);
 show.style.cssText='text-align:center;font-size:30px;font-weight:700;border-radius:10px;letter-spacing:6px';
 button(c,'OTP मागवा',async()=>{if(!n.value.trim()||!m.value||!picks[2].value){note.textContent='सर्व माहिती भरा';return}
  show.textContent='';show.className='';const p={action:'otp',secret:q.value,name:n.value,mobile:m.value};ids.forEach((id,i)=>p[id]=picks[i].selectedOptions[0].text);note.textContent='थांबा…';
  try{const r=await call(p);if(r.nomatch){note.textContent='माहिती जुळत नाही';return}if(!r.ok)throw 0;note.textContent='तुमचा OTP (३० मिनिटे चालेल)';show.textContent=r.otp;show.className='otp'}catch(e){note.textContent=FAIL}});
 const o=input(c,'OTP','tel'),w=input(c,'नवीन पासवर्ड (किमान ६ अक्षरे)','password'),res=el('p','',c);
 button(c,'पासवर्ड बदला',async()=>{if(w.value.length<6){res.textContent='पासवर्ड किमान ६ अक्षरांचा ठेवा';return}res.textContent='थांबा…';
  try{const r=await call({action:'reset',mobile:m.value,otp:o.value.trim(),password:w.value});if(r.wrong){res.textContent='OTP चुकीचा किंवा मुदत संपलेली';return}if(!r.ok)throw 0;save(r);gate()}catch(e){res.textContent=FAIL}});
 button(c,'लॉगिनकडे परत',login)}
function register(){main.style.display='none';const c=card('नोंदणी');
 const n=input(c,'पूर्ण नाव'),m=input(c,'मोबाईल क्रमांक','tel'),w=input(c,'पासवर्ड (किमान ६ अक्षरे)','password'),{picks,note}=places(c),q=input(c,'गुप्त शब्द (पासवर्ड विसरल्यास लागेल; कोणाला सांगू नका)','password');
 button(c,'नोंदणी करा',async()=>{if(!n.value.trim()||!/^\d{10}$/.test(m.value)||w.value.length<6||q.value.trim().length<4||!picks[2].value){note.textContent='नाव, १० अंकी मोबाईल, ६ अक्षरी पासवर्ड, ४ अक्षरी गुप्त शब्द व गाव भरा';return}
  const p={action:'register',name:n.value.trim(),mobile:m.value,password:w.value,secret:q.value};ids.forEach((id,i)=>p[id]=picks[i].selectedOptions[0].text);note.textContent='थांबा…';
  try{const r=await call(p);if(r.taken){note.textContent=`या गावासाठी वापरकर्ता आधीच आहे: ${r.taken.name}, मोबाईल: ${r.taken.mobile}`;return}
   if(r.other){note.textContent='हा मोबाईल दुसऱ्या गावासाठी नोंदलेला आहे';return}if(!r.ok)throw 0;save(r);gate()}catch(e){note.textContent=FAIL}});
 button(c,'लॉगिनकडे परत',login)}
/* माहिती आणण्यापूर्वी प्रत्येक वेळी तपासणी */
const get=sel('get'),run=get.onclick;
/* ॲडमिन: अडचणीचे पोर्टल पेज सेव्ह करणे */
const diag=document.createElement('button');diag.textContent='तपासणी फाईल सेव्ह करा';diag.className='ctl';diag.hidden=true;sel('msg').after(diag);
diag.onclick=()=>{const p=window.lastPage,b=new TextEncoder().encode(`<!-- ${p.url} -->\n${p.html}`);let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));
 const d=new DOMParser().parseFromString(p.html,'text/html');msg(`${new URL(p.url).pathname} | टेबल ${d.querySelectorAll('table').length}, ओळी ${d.querySelectorAll('tr').length}, iframe ${d.querySelectorAll('iframe').length}. ${Android.save('portal-page.html',btoa(s))}`)};
get.onclick=async e=>{diag.hidden=true;if(ADMIN_URL&&!isAdmin){try{const r=await check();if(r.reset)return gate();if(!r.ok)throw 0}catch(x){sel('t').replaceChildren();sel('xl').disabled=sel('pdf').disabled=true;return msg(FAIL)}}await run.call(get,e);if(isAdmin&&window.lastPage)diag.hidden=false};
function admin(){main.style.display='none';const c=card('ॲडमिन');
 if(!ADMIN_URL){el('p','config.js मध्ये ADMIN_URL भरलेली नाही.',c);button(c,'बंद करा',gate);return}
 const pw=input(c,'ॲडमिन पासवर्ड','password');
 const list=async extra=>{try{const r=await call({action:'list',password:pw.value,...extra});if(r.error)return alert(r.error);const c=card(`गावे (${r.villages.length})`);
   button(c,'सर्व गावांची माहिती (ॲडमिन)',()=>{isAdmin=true;document.querySelectorAll('details').forEach(d=>d.hidden=false);gate()});button(c,'बंद करा',gate);
   for(const v of r.villages){const d=el('div',null,c);d.style.cssText='border-top:1px solid #ccc;padding:8px 0';
    el('b',`${v.gp} (${v.taluka}, ${v.district}) - ${v.status}`,d);el('div',v.name?`${v.name} | ${v.mobile} | ${new Date(v.last).toLocaleString('en-IN')}`:'वापरकर्ता नाही',d);
    if(v.otp)el('div',`OTP: ${v.otp}`,d);
    const act=action=>()=>list({action,row:v.row,gp:v.gp});
    button(d,v.status=='लॉक'?'अनलॉक':'लॉक',act(v.status=='लॉक'?'unlock':'lock'));if(v.name)button(d,'वापरकर्ता काढा',act('remove'));
    button(d,'या गावात लॉगिन',async()=>{isAdmin=true;gate();try{await pin(v);free()}catch(e){free();msg(e.message)}})}}
  catch(e){alert(FAIL)}};
 button(c,'प्रवेश करा',()=>list());button(c,'रद्द',gate)}
let taps=0,last=0;document.querySelector('.br img').onclick=()=>{const now=Date.now();taps=now-last<1500?taps+1:1;last=now;if(taps==7){taps=0;admin()}};
sync();gate();
})();
