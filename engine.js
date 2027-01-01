/* app.py ची जागा: पोर्टल वाचणे व Excel बनवणे, सर्व फोनमध्येच */
const START="https://mnregaweb2.dord.gov.in/netnrega/homestciti.aspx?state_code=18&state_name=MAHARASHTRA&lflag=eng&labels=labels";
const KEYS={"1a":"Reg 1-A","1b":"Reg 1-B","1c":"Reg 1-C","1d":"Reg 1-D","3":"Register - III","4a":"Reg IV-A","4b":"Reg IV-B","asset":"मत्तेचा","7":"Register - VII"};
const REPORT={"1a":"/employment_register_report.aspx","3":"state_html/empprov.aspx","4a":"/work_register.aspx","7":"/material_register.aspx"};
const CODE=/\d{7,}\/[A-Za-z]+\/(?:[A-Za-z0-9]+\/)*\d+/;
const MUSTER=START.split('homestciti')[0]+"state_html/emuster_wagelist_rpt.aspx?payload=-ptOuPJZXeQo1RtccdiPB_n9SznleX7Jg-rd1O963jcdoEgQtEM3E_ZD9XrTNEjq8_DxI9s6Ih3p-SB5-PJjJTw3QMPhBilkQ4MKe4v7EqOn7UaFtveXfCnCUW0iTic3_1jjfDuSDTGhhiTBS0y9970w5PkTsmJi57sAvpxVVnxlRdQGL8mmN7caoj6dr2X50zXJC3mxwwmf_A6sTxShhdO6uu8wJGPPUV9KgGZJHOh47A7MiAhvUvzg5WZw50qaPt83LaCYm046BLp5FiBxOw";
const waiting={};let seq=0,refs={};
window._done=(id,html,url,err)=>{const w=waiting[id];if(!w)return;delete waiting[id];if(!err)window.lastPage={url,html};err?w.no(new Error(err)):w.ok({doc:html_(html),url})};
const html_=h=>new DOMParser().parseFromString(h,'text/html');
const page=(url,pick)=>/^login:/.test(url)?gpPages[url]||(gpPages[url]=loginPage(url).catch(e=>{delete gpPages[url];throw e})):new Promise((ok,no)=>{const id=++seq;waiting[id]={ok,no};Android.fetch(id,url,refs[url]||'',pick||'')});
const gpPages={};
const retry=async(f,n=3)=>{for(let i=1;;i++)try{return await f()}catch(e){if(i>=n)throw e;await new Promise(r=>setTimeout(r,2000*i))}};
const join=(h,base)=>{const u=new URL(h,base).href;refs[u]=base;return u};
const text=el=>{const w=el.ownerDocument.createTreeWalker(el,4),a=[];while(w.nextNode())a.push(w.currentNode.data);return a.join(' ').replace(/\s+/g,' ').trim()};
const anchors=d=>[...d.querySelectorAll('a[href]')];
const n_=t=>t.toLowerCase().replace(/[\s\u200c\u200d.\-]|\((unskilled|semi-?skilled|skilled|mate)\)/g,'');
const cellsOf=tr=>[...tr.cells].map(text);
const leaf=d=>[...d.querySelectorAll('table')].filter(t=>!t.querySelector('table'));
function grid(table){const used={},out=[];[...table.rows].forEach((tr,r)=>{const row=[];let c=0;const fill=()=>{while(used[r+','+c]!==undefined){row.push(used[r+','+c]);c++}};
 for(const td of tr.cells){fill();const v=text(td);for(let i=0;i<td.colSpan;i++){for(let k=1;k<td.rowSpan;k++)used[(r+k)+','+c]=v;row.push(v);c++}}fill();out.push([tr,row])});return out}
/* homestciti वरून यादी न मिळाल्यास loginframegp च्या dropdown मधून */
async function links(level,url){
 if(/^login:/.test(url||''))return loginLinks(level,url);
 try{return await portalLinks(level,url)}catch(e){if(url)throw e;
  try{return await loginLinks(level)}catch(x){throw new Error(`जिल्हा यादी आली नाही. कारण: ${e.message} | ${x.message}`)}}}
async function loginLinks(level,url){
 const q=k=>(new RegExp('[?&]'+k+'_code=(\\d+)').exec(url||'')||[])[1],codes=[q('district'),q('block')].filter(Boolean),n=['district','taluka','gp'].indexOf(level);
 if(codes.length!==n)throw new Error('यादी मिळाली नाही. जिल्हा पुन्हा निवडा.');
 const{doc}=await page(LOGIN,'@@LIST:'+['2026-2027',...codes].join('|')),want=['district','block','panch'][n];
 const sel=[...doc.querySelectorAll('select')].find(s=>s.options.length&&s.options[0].textContent.toLowerCase().includes(want));
 const key=['district','block','panchayat'],out=[...(sel?sel.options:[])].filter(o=>/^\d+$/.test(o.getAttribute('value')||'')&&+o.getAttribute('value')>0)
  .map(o=>({name:o.textContent.trim(),url:'login:?'+[...codes,o.getAttribute('value')].map((c,i)=>key[i]+'_code='+c).join('&')}));
 if(!out.length)throw new Error('पोर्टलवर यादी सापडली नाही. इंटरनेट / पोर्टल तपासून पुन्हा प्रयत्न करा.');return out}
async function portalLinks(level,url){const{doc,url:base}=await page(url||START);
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
/* R5.IPPE → List of work (सर्व पर्याय All): Completed, Physically Completed, Ongoing कामे */
const STATUS=/^\s*(on[\s-]*going|completed?|physically[\s-]*completed?)\s*$/i;
/* Asset ID रकाना: 'Asset Category' सारखा दुसरा रकाना चुकून घेऊ नये */
const assetId=x=>{for(const k of[/asset(.*)?(id(?![a-z])|idno|identification|number|no\.?$)/,/assetid|uniqueid/,/asset(?!.*(categ|name|type|status|date))/]){const i=x.col(k);if(i>=0){const v=(x.r[i]||'').trim();if(/\d/.test(v))return v}}return''};
const workList=gp=>retry(()=>workListOnce(gp));
async function workListOnce(gp){note('List of work (All) येत आहे…');const u=await gpReport(gp,'list_of_work','List of work'),out=new Map();
 for(let i=0;i<3&&!out.size;i++){const{doc}=await page(u,'@@ALL');
  for(const x of workTable(doc)){const code=CODE.exec(x.text)[0],key=code.toUpperCase();let status=x.r[x.col(/status/)]||'';if(!STATUS.test(status))status=x.r.find(v=>STATUS.test(v))||'';
   if(!status||out.has(key))continue;const name=x.text.replace(/\(?\s*\d{7,}\/[^)\s]+\s*\)?/,'').trim()||x.r[x.col(/workname/)]||'';
   out.set(key,{code,name,status:status.trim(),category:x.r[x.col(/category/)]||'',id:assetId(x),priority:x.r[x.col(/priority/)]||'',fy:x.r[x.col(/financialyear/)]||x.r[x.col(/year/)]||''})}}
 if(!out.size)throw new Error('List of work मध्ये कामे वाचता आली नाहीत. पुन्हा प्रयत्न करा.');return[...out.values()]}
const tally=list=>[['Completed',/^completed?$/i],['Physically Completed',/physically/i],['Ongoing',/going/i]].map(([n,k])=>`${n} ${list.filter(x=>k.test(x.status)).length}`).join(', ');
async function asset(d){let list;
 try{list=await dynWorks();try{const ids=new Map((await workList(d.gp)).map(x=>[x.code.toUpperCase(),x]));for(const x of list){const y=ids.get(x.code.toUpperCase());if(y){x.id=y.id;x.category=x.category||y.category;x.name=y.name||x.name}}}catch(e){}}
 catch(e){list=await workList(d.gp)}
 /* Work Expenditure: मूळ पद्धत (साधे पान, नंतर View Report); उरलेली कामे असतील तरच All */
 const spent=new Map();let spentError='';
 const add=e=>{for(const x of workTable(e.doc)){const c=CODE.exec(x.text)[0].toUpperCase();if(!spent.has(c))spent.set(c,{...x,url:e.url})}};
 try{note('Work Expenditure पेज उघडत आहे…');const eu=await gpReport(d.gp,'expwork','Work Expenditure');
  for(let i=0;i<3&&!spent.size;i++)add(await page(eu,i?'@View Report':''));
  if(list.some(w=>!spent.has(w.code.toUpperCase())))add(await page(eu,'@@ALL'))}catch(err){spentError=err.message}
 const out=[];let miss=0,n=0,links=0,cardsRead=0;
 for(const w of list){n++;note(`काम ${n}/${list.length} …`);
  const{tr,r,col,url}=spent.get(w.code.toUpperCase())||{tr:null,r:[],col:()=>-1},exp=k=>col(/expenditure/,k),rs=(...ws)=>r.length?String(Math.round(ws.reduce((s,k)=>s+(+r[exp(k)]||0),0)*100000)):'';
  const a={code:w.code,name:w.name,status:w.status,fy:r[col(/financialyear/)]||w.fy,category:w.category||r[col(/workcategory/)]||'',id:w.id,
   days:r[col(/mandays|persondays/)]||'',wage:rs(/(?<!semi)(?<!semi-)unskilled/),material:rs(/semiskilled/,/(?<!un)(?<!semi)skilled/,/material/),card:'',person:''};
  if(w.days!==undefined){a.days=a.days||w.days;a.wage=a.wage||w.paidW;a.material=a.material||w.paidM;a.card=w.jcn;a.done=w.completed}
  const reg=col(/registration/),link=reg>=0&&tr.cells[reg]&&tr.cells[reg].querySelector('a[href]');
  if(link){links++;try{const h=link.getAttribute('href');if(h.startsWith('javascript'))throw 0;const p=await page(join(h,url)),cards=[],names=[];
     for(const t of leaf(p.doc)){let col=-1;for(const[,row]of grid(t)){const m=/[A-Z]{2}-\d{2}-\d{3}-\d{3}-\d{3}\/[\w-]+/.exec(row.join(' '));
       if(m){if(!cards.includes(m[0]))cards.push(m[0]);const nm=(row[col]||'').replace(m[0],'').trim();if(nm&&!names.includes(nm))names.push(nm)}
       else{const i=row.findIndex(c=>/applicant|name|नाव|नांव/i.test(c)&&!/work|village|father/i.test(c));if(i>=0)col=i}}}
     if(!cards.length)throw 0;a.card=cards.join(', ');a.person=names.join(', ');cardsRead++}catch(err){miss++}}
  out.push(a)}
 const serial=a=>+a.code.split('/').pop()||0;out.sort((a,b)=>a.fy.localeCompare(b.fy)||serial(a)-serial(b));
 return{assets:out,miss,counts:tally(list),info:spentError?`. Work Expenditure आले नाही: ${spentError}`:`. Work Expenditure: ${out.filter(a=>spent.has(a.code.toUpperCase())).length}/${out.length} कामे, No.Registration लिंक ${links}, नाव व जॉब कार्ड वाचले ${cardsRead}`}}
const formats=async()=>Object.fromEntries(Object.entries(FORMS).map(([k,f])=>[k,f.cols.map(x=>x.h.replace(/\n/g,' '))]));
/* Excel: PDF सारखीच पाने */
async function excel(d){const wb=new ExcelJS.Workbook(),sheets={},thin={style:'thin'};
 for(const p of pagesOf(d)){const t0=p.parts.find(x=>x.table).table,n=t0.widths.length;let ws=sheets[p.name],fresh=!ws;
  if(fresh){ws=sheets[p.name]=wb.addWorksheet(p.name,{pageSetup:{paperSize:9,firstPageNumber:1,orientation:p.land?'landscape':'portrait',fitToPage:true,fitToWidth:1,fitToHeight:0,margins:{left:.2,right:.2,top:.5,bottom:.1,header:.15,footer:0}}});
   t0.widths.forEach((w,i)=>ws.getColumn(i+1).width=p.land?w:w*.9);ws.headerFooter.oddHeader=`&R&8${CREDIT}\nपान क्र. &P`;ws.r=0}
  else ws.getRow(ws.r).addPageBreak();
  if(fresh&&p.logo)ws.addImage(wb.addImage({base64:LOGO,extension:'jpeg'}),{tl:{col:0.1,row:0.1},ext:{width:80,height:Math.round(80*LOGO_RATIO)},editAs:'oneCell'});
  const cell=(r,col,cs,rs,v,o={})=>{const x=ws.getCell(r,col);x.value=v||null;x.font={size:o.size||9,bold:o.bold};x.alignment={wrapText:true,vertical:'middle',horizontal:o.align||'center'};
   if(o.box)for(let i=0;i<rs;i++)for(let j=0;j<cs;j++)ws.getCell(r+i,col+j).border={top:thin,left:thin,bottom:thin,right:thin};if(cs>1||rs>1)ws.mergeCells(r,col,r+rs-1,col+cs-1)};
  const full=(text,o)=>{const r=++ws.r;cell(r,1,n,1,text,o);ws.getRow(r).height=15*String(text).split('\n').length};
  for(const part of p.parts){
   if(part.title!=null)part.title.split('\n').forEach((t,i)=>full(t,{bold:true,size:i?11:15}));
   else if(part.line!=null)full(part.line,{align:part.center?'center':'left',size:10});
   else{const t=part.table,taken=new Set(),first=ws.r+1;
    t.head.forEach((row,i)=>{const r=first+i;let col=1,lines=1;for(const x of row){while(taken.has(r+','+col))col++;const cs=x.cs||1,rs=x.rs||1;
       for(let a=0;a<rs;a++)for(let b=0;b<cs;b++)taken.add((r+a)+','+(col+b));cell(r,col,cs,rs,x.t,{box:true});if(rs==1)lines=Math.max(lines,x.t.split('\n').length);col+=cs}ws.getRow(r).height=13*lines});
    ws.r+=t.head.length;if(p.flow&&t.head.length)ws.pageSetup.printTitlesRow=`1:${ws.r}`;
    for(const row of t.form||[]){const r=++ws.r;let col=1;for(const x of row){cell(r,col,x.cs||1,1,x.t,{box:true,align:'left',size:11});col+=x.cs||1}ws.getRow(r).height=48}
    for(const row of t.rows){const r=++ws.r;row.concat(Array(n-row.length).fill('')).forEach((v,i)=>cell(r,i+1,1,1,v,{box:true}));if(!p.flow)ws.getRow(r).height=p.land?15:60}}}}
 return wb.xlsx.writeBuffer()}
/* loginframegp: आर्थिक वर्ष → जिल्हा → तालुका → पंचायत → Proceed */
const LOGIN=START.split('homestciti')[0]+'loginframegp.aspx?salogin=Y&state_code=18';
function loginPage(gp){const c=['district','block','panchayat'].map(k=>(new RegExp('[?&]'+k+'_code=(\\d+)').exec(gp)||[])[1]);return page(LOGIN,'@@FY:2026-2027|'+c.join('|'))}
async function api(p,b){
 if(p=='/asset')return asset(b);if(p=='/links')return links(b.level,b.url);if(p=='/formats')return formats();if(p=='/works')return portalWorks(b.gp);if(p=='/muster')return muster(b);
 if(p=='/musterfile')return musterFile(html_(b.html));if(p=='/excel')return excel(b);
 if(p=='/parse')return b.key=='3'?payParse(html_(b.html)):parse(html_(b.html));
 if(p=='/data')return b.key=='3'?payParse((await page(b.url,b.pick)).doc):parse((await page(await reportUrl(b.gp,b.key))).doc)}
