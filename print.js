/* PDF: प्रत्येक पानावर शीर्षक व पान क्रमांक; रजिस्टर आडवे, मत्ता उभी */
function buildPrint(){
 const land=out.key!='asset',W=land?1050:720,H=land?680:990;
 let pp=document.getElementById('pp'),st=document.getElementById('ps');
 if(!pp){pp=document.createElement('div');pp.id='pp';document.body.append(pp);st=document.createElement('style');st.id='ps';document.head.append(st)}
 st.textContent=`@page{size:A4 ${land?'landscape':'portrait'};margin:7mm}
 #pp{position:absolute;left:-9999px;top:0;width:${W}px}.sheet{color:#000;font-size:9px}.sheet table{width:100%;border-collapse:collapse;font-size:${land?9:12}px}
 .sheet td,.sheet th{border:1px solid #000;padding:${land?'1px 3px':'6px 8px'}}.sheet th{background:#eee}
 @media print{body{margin:0;background:#fff}body>*:not(#pp){display:none!important}#pp{position:static;width:100%}.sheet{break-after:page}.sheet:last-child{break-after:auto}}`;
 pp.replaceChildren();let no=0;
 const el=(tag,text,parent,style)=>{const x=document.createElement(tag);if(text!=null)x.textContent=text;if(style)x.style.cssText=style;parent.append(x);return x};
 const sheet=()=>{const s=el('div',null,pp);s.className='sheet';el('div',CREDIT,s,'text-align:right');
  for(const t of out.titles)el('div',t,s,'text-align:center;font-weight:700;font-size:12px');if(out.printPlace)el('div',out.printPlace,s,'text-align:center');
  const table=el('table',null,s);el('div',`पान क्र. ${++no}`,s,'text-align:center;margin-top:3px');return{s,table}};
 if(out.key=='asset'){for(const part of document.querySelectorAll('#t .pg')){const p=sheet();for(const r of[...part.rows].slice(1))p.table.append(r.cloneNode(true))}return land}
 const src=document.getElementById('t'),head=[...src.tHead.rows].filter(r=>r.className!='po');
 const start=()=>{const p=sheet();head.forEach(r=>p.table.append(r.cloneNode(true)));const n=p.table.insertRow();[...head[0].cells].forEach((_,i)=>n.insertCell().textContent=i+1);return p};
 let p=start(),count=0;
 for(const r of src.tBodies[0].rows){const c=r.cloneNode(true);p.table.append(c);count++;
  if(p.s.offsetHeight>H&&count>1){c.remove();p=start();p.table.append(c);count=1}}
 return land}
