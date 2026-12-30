/* app.py ची जागा: पोर्टल वाचणे व Excel बनवणे, सर्व फोनमध्येच */
const START="https://mnregaweb2.dord.gov.in/netnrega/homestciti.aspx?state_code=18&state_name=MAHARASHTRA&lflag=eng&labels=labels";
const KEYS={"1a":"Reg 1-A","1b":"Reg 1-B","1c":"Reg 1-C","1d":"Reg 1-D","3":"Register - III","4a":"Reg IV-A","4b":"Reg IV-B","asset":"मत्तेचा","7":"Register - VII"};
const REPORT={"1a":"/employment_register_report.aspx","3":"state_html/empprov.aspx","4a":"/work_register.aspx","7":"/material_register.aspx"};
const CODE=/\d{7,}\/[A-Za-z]+\/(?:[A-Za-z0-9]+\/)*\d+/;
const MUSTER=START.split('homestciti')[0]+"state_html/emuster_wagelist_rpt.aspx?payload=-ptOuPJZXeQo1RtccdiPB_n9SznleX7Jg-rd1O963jcdoEgQtEM3E_ZD9XrTNEjq8_DxI9s6Ih3p-SB5-PJjJTw3QMPhBilkQ4MKe4v7EqOn7UaFtveXfCnCUW0iTic3_1jjfDuSDTGhhiTBS0y9970w5PkTsmJi57sAvpxVVnxlRdQGL8mmN7caoj6dr2X50zXJC3mxwwmf_A6sTxShhdO6uu8wJGPPUV9KgGZJHOh47A7MiAhvUvzg5WZw50qaPt83LaCYm046BLp5FiBxOw";
const waiting={};let seq=0,refs={};
window._done=(id,html,url,err)=>{const w=waiting[id];if(!w)return;delete waiting[id];if(!err)window.lastPage={url,html};err?w.no(new Error(err)):w.ok({doc:html_(html),url})};
const html_=h=>new DOMParser().parseFromString(h,'text/html');
const page=(url,pick)=>new Promise((ok,no)=>{const id=++seq;waiting[id]={ok,no};Android.fetch(id,url,refs[url]||'',pick||'')});
const join=(h,base)=>{const u=new URL(h,base).href;refs[u]=base;return u};
const text=el=>{const w=el.ownerDocument.createTreeWalker(el,4),a=[];while(w.nextNode())a.push(w.currentNode.data);return a.join(' ').replace(/\s+/g,' ').trim()};
const anchors=d=>[...d.querySelectorAll('a[href]')];
const n_=t=>t.toLowerCase().replace(/[\s\u200c\u200d.\-]|\((unskilled|semi-?skilled|skilled|mate)\)/g,'');
const cellsOf=tr=>[...tr.cells].map(text);
const leaf=d=>[...d.querySelectorAll('table')].filter(t=>!t.querySelector('table'));
function grid(table){const used={},out=[];[...table.rows].forEach((tr,r)=>{const row=[];let c=0;const fill=()=>{while(used[r+','+c]!==undefined){row.push(used[r+','+c]);c++}};
 for(const td of tr.cells){fill();const v=text(td);for(let i=0;i<td.colSpan;i++){for(let k=1;k<td.rowSpan;k++)used[(r+k)+','+c]=v;row.push(v);c++}}fill();out.push([tr,row])});return out}
async function links(level,url){const{doc,url:base}=await page(url||START);
 const test={district:h=>h.includes('Homedist'),taluka:h=>h.includes('PoIndexFrame'),gp:h=>h.includes('IndexFrame.aspx')&&!h.includes('PoIndexFrame')}[level];
 const out=anchors(doc).filter(a=>test(a.getAttribute('href'))&&text(a)).map(a=>({name:text(a),url:join(a.getAttribute('href'),base)}));
 if(!out.length)throw new Error('पोर्टलवर यादी सापडली नाही. पुन्हा प्रयत्न करा.');return out}
function parse(doc){let head=null;const rows=[],seen=new Set(),push=d=>{const k=d.join('\u0001');if(!seen.has(k)){seen.add(k);rows.push(d)}};
 for(const t of leaf(doc)){const trs=[...t.rows].map(cellsOf);const i=trs.findIndex(r=>r.length>3&&r[0]=='1'&&r[1]=='2'&&r[2]=='3');
  if(i>=0){head=head||trs[i?i-1:i];trs.slice(i+1).filter(d=>d.length==trs[i].length).forEach(push)}
  else if(head&&trs.length&&trs[0].join()==head.join())trs.slice(1).filter(d=>d.length==head.length).forEach(push)}
 if(!head){const big=leaf(doc).sort((a,b)=>b.rows.length-a.rows.length)[0];if(big){const trs=[...big.rows].map(cellsOf).filter(r=>r.length);if(trs.length>1){head=trs[0];rows.push(...trs.slice(1).filter(r=>r.length==head.length))}}}
 if(!rows.length)throw new Error('या पेजवर माहिती सापडली नाही');return{head,rows}}
function payParse(doc){let head=null,card='',village='';const rows=[],opt=doc.querySelector('select option[selected]');
 const code=((opt&&CODE.exec(opt.textContent))||CODE.exec(text(doc.body))||[''])[0];
 for(const tr of doc.querySelectorAll('tr')){const r=cellsOf(tr),low=r.map(x=>x.toLowerCase().replace(/ /g,''));
  if(low.includes('jobcardno.')&&low.includes('musterrollno.')){head=r;continue}if(!head)continue;
  const v=/Villages?\s*:\s*(.+)/.exec(r.join(' '));if(v){village=v[1].trim();continue}
  if(low.some(x=>x.includes('subtotal'))){card='';continue}
  if(r.length==head.length&&/^\d+$/.test(r[0])){card=r[1]||card;rows.push([r[0],card,...r.slice(2),code,village])}}
 const options=[...doc.querySelectorAll('select option')].map(o=>({value:o.getAttribute('value')||o.textContent,name:o.textContent.trim(),code:(CODE.exec(o.textContent)||[''])[0]})).filter(o=>o.code);
 return{head,rows,code,options}}
async function reportUrl(gp,key){const{doc,url}=await page(gp);const a=anchors(doc).find(a=>('/'+a.getAttribute('href')).includes(REPORT[key]));
 if(!a)throw new Error('या ग्रामपंचायतीच्या पेजवर रिपोर्टची लिंक सापडली नाही');return join(a.getAttribute('href'),url)}
async function portalWorks(gp){const{doc,url}=await page(await reportUrl(gp,'3')),out=new Map();
 for(const a of anchors(doc)){const t=text(a),m=CODE.exec(t),h=a.getAttribute('href');if(m&&!h.startsWith('javascript')&&!out.has(m[0]))out.set(m[0],{url:join(h,url),name:t})}
 if(!out.size)throw new Error('Work code च्या लिंक सापडल्या नाहीत');return[...out.values()]}
function parseMuster(doc){const out={};for(const t of doc.querySelectorAll('table')){let col=-1;
 for(const[,row]of grid(t)){if(col<0){for(const p of[/credit(ed)?date/,/dateofpayment|paymentdate|जमा/]){col=row.findIndex(x=>x.length<60&&p.test(n_(x)));if(col>=0)break}continue}
  const card=/[A-Z]{2}-\d{2}-\d{3}-\d{3}-\d{3}\/[\w-]+/.exec(row.join(' ')),date=/\d{2}[\/-]\d{2}[\/-]\d{4}/.exec(row[col]||'');if(!card||!date)continue;
  for(const x of row.slice(0,4)){const name=x.split(card[0])[0].replace(/\(.*?\)/g,'').trim();if(name&&!/^\d+$/.test(name))out[card[0]+'|'+n_(name)]=date[0]}}}return out}
function keyed(prefix,found){const out={},cards={};for(const[k,v]of Object.entries(found)){out[prefix+k]=v;(cards[k.split('|')[0]]=cards[k.split('|')[0]]||new Set()).add(v)}
 for(const[c,s]of Object.entries(cards))if(s.size==1)out[prefix+c]=[...s][0];return out}
function musterFile(doc){const t=text(doc.body),no=/(?:Muster\s*Roll\s*No|MSR\s*No|हजेरी\s*(?:पट|पत्रक)\s*क्रमांक)\.?\s*[:\-]?\s*(\d+)/i.exec(t),code=CODE.exec(t),f=parseMuster(doc);
 if(!no||!code||!Object.keys(f).length)throw new Error('या पेजवर मस्टर क्रमांक, Work Code किंवा A/c Credited Date सापडली नाही');return{dates:keyed(no[1]+'|'+code[0]+'|',f)}}
async function muster(d){let url=MUSTER;for(const name of[d.district,d.taluka]){const p=await page(url),a=anchors(p.doc).find(a=>n_(text(a))==n_(name));if(!a)throw new Error(`e-Muster: '${name}' सापडले नाही`);url=join(a.getAttribute('href'),p.url)}
 let p=await page(url),link=null;for(const t of p.doc.querySelectorAll('table')){let col=-1;for(const[tr,row]of grid(t)){const i=row.findIndex(x=>n_(x).includes('musterrollcovered'));if(i>=0)col=i;
   if(col>=0&&row.map(n_).includes(n_(d.gp))){const a=tr.cells[col]&&tr.cells[col].querySelector('a[href]');if(a)link=join(a.getAttribute('href'),p.url)}}}
 if(!link)throw new Error('e-Muster: ग्रामपंचायतीचा Muster Roll आकडा सापडला नाही');
 p=await page(link);const want=new Set(d.wanted.map(x=>x.join('|'))),nos=new Set(d.wanted.map(x=>x[1])),dates={},done=new Set();let opened=0;
 for(const a of anchors(p.doc)){const no=text(a),h=a.getAttribute('href');if(!nos.has(no)||h.startsWith('javascript'))continue;const u=join(h,p.url);if(done.has(u))continue;done.add(u);
  const m=(await page(u)).doc,c=CODE.exec(text(m.body));if(c&&want.has(c[0]+'|'+no)){opened++;Object.assign(dates,keyed(no+'|'+c[0]+'|',parseMuster(m)))}}
 return{dates,opened,wanted:want.size}}
/* मत्तेचा तपशील: Work Expenditure + List of work + No.Registration */
const note=t=>{if(typeof say=='function')say(t)},sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function gpReport(gp,part,label){for(let i=1;i<=3;i++){const{doc,url}=await page(gp);const list=anchors(doc);
  const a=list.find(a=>a.getAttribute('href').toLowerCase().includes(part))||list.find(a=>n_(text(a)).includes(n_(label)));
  if(a)return join(a.getAttribute('href'),url);note(`'${label}' लिंक पुन्हा शोधत आहे… (${i}/3)`);await sleep(2000)}
 throw new Error(`ग्रामपंचायतीच्या पेजवर '${label}' लिंक सापडली नाही. पुन्हा प्रयत्न करा.`)}
/* शीर्षकांच्या नावावरून कॉलम ओळखणे (पोर्टलनुसार कॉलम संख्या बदलू शकते) */
function workTable(doc){const out=[];for(const t of doc.querySelectorAll('table')){const g=grid(t),first=g.findIndex(([tr,r])=>/^\d+\.?$/.test(r[0]||'')&&r.some(v=>CODE.test(v)));if(first<0)continue;
  const label=g[first][1].map((_,c)=>n_([...new Set(g.slice(0,first).map(x=>x[1][c]).filter(v=>v&&!/^\d+$/.test(v)))].join(' ')));
  for(const[tr,r]of g.slice(first))if(/^\d+\.?$/.test(r[0])&&r.some(v=>CODE.test(v)))out.push({tr,r,text:r.find(v=>CODE.test(v)),col:(...w)=>label.findIndex(l=>w.every(x=>x.test(l)))})}return out}
async function asset(d){note('Work Expenditure पेज उघडत आहे…');const eu=await gpReport(d.gp,'expwork','Work Expenditure');let e,all=[];
 for(let i=0;i<3&&!all.length;i++){note(`कामांची यादी येत आहे… (${i+1}/3)`);e=await page(eu,i?'@View Report':'');all=workTable(e.doc)}
 if(!all.length)throw new Error('Work Expenditure पेजवर कामे सापडली नाहीत. पुन्हा प्रयत्न करा.');
 note('List of work येत आहे…');const l=await page(await gpReport(d.gp,'list_of_work','List of work'));
 const info=new Map(workTable(l.doc).map(x=>[CODE.exec(x.text)[0],{category:x.r[x.col(/category/)]||'',id:x.r[x.col(/asset/)]||''}]));
 const out=[];let miss=0,n=0;
 for(const{tr,r,col,text:cell}of all){n++;const status=r[col(/status/)]||'';if(!/^(on\s*going|completed|physically\s*completed)$/i.test(status))continue;
  note(`काम ${n}/${all.length} …`);
  const code=CODE.exec(cell)[0],x=info.get(code)||{},exp=w=>col(/expenditure/,w),rs=(...ws)=>String(Math.round(ws.reduce((s,w)=>s+(+r[exp(w)]||0),0)*100000));
  const a={code,name:cell.replace(/\(?\s*\d{7,}\/[^)\s]+\s*\)?/,'').trim(),status,fy:r[col(/financialyear/)]||'',category:x.category||r[col(/workcategory/)]||'',id:x.id||'',
   days:r[col(/mandays|persondays/)]||'',wage:rs(/(?<!semi)(?<!semi-)unskilled/),material:rs(/semiskilled/,/(?<!un)(?<!semi)skilled/,/material/),card:'',person:''};
  const reg=col(/registration/),link=reg>=0&&tr.cells[reg]&&tr.cells[reg].querySelector('a[href]');
  if(link){try{const h=link.getAttribute('href');if(h.startsWith('javascript'))throw 0;const p=await page(join(h,e.url)),cards=[],names=[];
     for(const t of leaf(p.doc)){let col=-1;for(const[,row]of grid(t)){const m=/[A-Z]{2}-\d{2}-\d{3}-\d{3}-\d{3}\/[\w-]+/.exec(row.join(' '));
       if(m){if(!cards.includes(m[0]))cards.push(m[0]);const nm=(row[col]||'').replace(m[0],'').trim();if(nm&&!names.includes(nm))names.push(nm)}
       else{const i=row.findIndex(c=>/applicant|name|नाव|नांव/i.test(c)&&!/work|village|father/i.test(c));if(i>=0)col=i}}}
     if(!cards.length)throw 0;a.card=cards.join(', ');a.person=names.join(', ')}catch(err){miss++}}
  out.push(a)}
 const serial=a=>+a.code.split('/').pop()||0;out.sort((a,b)=>a.fy.localeCompare(b.fy)||serial(a)-serial(b));
 return{assets:out,miss}}
function assetBlocks(ws,list,d){const base=[];for(let r=1;r<=12;r++){const row=ws.getRow(r);base.push({h:row.height,c:Array.from({length:13},(_,i)=>({v:row.getCell(i+1).value,s:row.getCell(i+1).style}))})}
 list.forEach((a,n)=>{const o=n*13;if(n){base.forEach((b,r)=>{const row=ws.getRow(o+r+1);if(b.h)row.height=b.h;b.c.forEach((x,i)=>{const c=row.getCell(i+1);c.style=x.s;c.value=x.v})});
   ws.mergeCells(`A${o+1}:C${o+1}`);ws.mergeCells(`E${o+1}:M${o+1}`);ws.getRow(o).addPageBreak()}
  const set=(ref,v)=>{const m=/([A-M])(\d+)/.exec(ref),c=ws.getCell(m[1]+(o+ +m[2]));c.value=v||null};
  set('A2',`गावाचे नांव - ${d.gp}`);set('A3',`पत्ता - ता. ${d.taluka}, जि. ${d.district}`);
  [[5,a.id],[6,a.name],[7,a.category],[8,[a.person&&'लाभधारक: '+a.person,a.name&&'कामाचे नांव: '+a.name,'Work ID: '+a.code].filter(Boolean).join(', ')],[10,a.person],[11,a.card]].forEach(([r,v])=>set('C'+r,v));
  ws.getCell('C'+(o+8)).alignment={...ws.getCell('C'+(o+8)).alignment,wrapText:true};
  ['E','F','H','I','J','K'].forEach((col,i)=>set(col+'3',[String(n+1),a.code,a.name,a.days,a.wage,a.material][i]))})}
function splitParts(wb,ws,count){const b=wb.addWorksheet('मत्तेचा तपशील भाग ब'),last=(count-1)*13+12;
 for(let c=5;c<=13;c++)b.getColumn(c).width=ws.getColumn(c).width;
 for(let r=1;r<=last;r++){const from=ws.getRow(r),to=b.getRow(r);if(from.height)to.height=from.height;
  for(let c=5;c<=13;c++){const x=from.getCell(c),y=to.getCell(c);y.style=x.style;if(!x.isMerged||x.master===x)y.value=x.value}}
 for(let n=0;n<count;n++){const o=n*13;b.mergeCells(`E${o+1}:M${o+1}`);ws.unMergeCells(`E${o+1}:M${o+1}`);if(n)b.getRow(o).addPageBreak()}
 for(let r=1;r<=last;r++)for(let c=4;c<=13;c++){const x=ws.getRow(r).getCell(c);x.value=null;x.style={}}
 const set=(s,area,side)=>Object.assign(s.pageSetup,{paperSize:9,orientation:side,fitToPage:true,fitToWidth:1,fitToHeight:0,printArea:area});
 set(ws,`A1:C${last}`,'portrait');set(b,`E1:M${last}`,'portrait');b.headerFooter=ws.headerFooter}
async function book(){const wb=new ExcelJS.Workbook();await wb.xlsx.load(Uint8Array.from(atob(TEMPLATE),c=>c.charCodeAt(0)).buffer);return wb}
const numberRow=ws=>{for(let r=1;r<=ws.rowCount;r++)if(['123','१२३'].includes([1,2,3].map(c=>String(ws.getCell(r,c).value).trim()).join('')))return r;return 0};
const sheet=(wb,k)=>wb.worksheets.find(s=>s.name.includes(KEYS[k]));
async function formats(){const wb=await book(),out={};for(const k in KEYS){const ws=sheet(wb,k),n=numberRow(ws),h=[];if(n)ws.getRow(n-1).eachCell(c=>h.push(c.text));out[k]=h}return out}
async function excel(d){const wb=await book(),ws=sheet(wb,d.key);for(const s of[...wb.worksheets])if(s!==ws)wb.removeWorksheet(s.id);const n=numberRow(ws);
 if(d.key=='asset'&&d.assets?.length)assetBlocks(ws,d.assets,d);
 if(n&&d.rows.length){ws.eachRow((row,r)=>{if(r<n)row.eachCell(c=>{if(String(c.value).includes('MAHARASHTRA'))c.value=d.place})});
  const styles=d.rows[0].map((_,c)=>ws.getCell(n+1,c+1).style);
  d.rows.forEach((r,i)=>r.forEach((v,c)=>{const cell=ws.getCell(n+1+i,c+1);cell.value=v||null;cell.style=styles[c]}))}
 ws.headerFooter={oddHeader:'&R&8विकसक: GRS- परशुराम नामदेव पवार, धावडशी, सातारा, 9049254300',evenHeader:'&R&8विकसक: GRS- परशुराम नामदेव पवार, धावडशी, सातारा, 9049254300',firstHeader:'&R&8विकसक: GRS- परशुराम नामदेव पवार, धावडशी, सातारा, 9049254300'};
 if(d.key=='asset'&&d.assets?.length)splitParts(wb,ws,d.assets.length);
 printLayout(wb,d);
 return wb.xlsx.writeBuffer()}
/* Excel प्रिंट: आडवे/उभे, शीर्षक व पान क्रमांक, पानावर जास्त ओळी */
function printLayout(wb,d){for(const ws of wb.worksheets){const n=numberRow(ws),asset=d.key=='asset';
  if(!asset){Object.assign(ws.pageSetup,{paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,margins:{left:.2,right:.2,top:.4,bottom:.4,header:.15,footer:.15}});
   if(n){ws.pageSetup.printTitlesRow=`1:${n}`;if(d.rows.length)ws.eachRow((row,r)=>{if(r>n){row.height=undefined;row.eachCell(c=>{c.font={...c.font,size:9};c.alignment={...c.alignment,wrapText:true,vertical:'top'}})}})}}
  ws.headerFooter={...ws.headerFooter,oddFooter:'&Cपान क्र. &P',evenFooter:'&Cपान क्र. &P',firstFooter:'&Cपान क्र. &P'}}}
async function titles(key){const wb=await book(),ws=sheet(wb,key),n=numberRow(ws),out=[];
 for(let r=1;r<(n?n-1:2);r++){const t=[...new Set([1,2,3,4,5,6,7,8,9,10,11,12,13,14,15].map(c=>ws.getCell(r,c).text.trim()).filter(Boolean))].join('   ');if(t&&key!='asset')out.push(t)}return out}
async function api(p,b){
 if(p=='/titles')return titles(b.key);if(p=='/asset')return asset(b);if(p=='/links')return links(b.level,b.url);if(p=='/formats')return formats();if(p=='/works')return portalWorks(b.gp);if(p=='/muster')return muster(b);
 if(p=='/musterfile')return musterFile(html_(b.html));if(p=='/excel')return excel(b);
 if(p=='/parse')return b.key=='3'?payParse(html_(b.html)):parse(html_(b.html));
 if(p=='/data')return b.key=='3'?payParse((await page(b.url,b.pick)).doc):parse((await page(await reportUrl(b.gp,b.key))).doc)}
