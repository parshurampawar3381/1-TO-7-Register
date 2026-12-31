/* PDF: नोंदवहीच्या पानासारखी रचना */
function buildPrint(){
 const pages=pagesOf(out),land=pages[0].land,W=land?1050:720,H=land?742:1062;
 let pp=document.getElementById('pp'),st=document.getElementById('ps');
 if(!pp){pp=document.createElement('div');pp.id='pp';document.body.append(pp);st=document.createElement('style');st.id='ps';document.head.append(st)}
 st.textContent=`@page{size:A4 ${land?'landscape':'portrait'};margin:6mm 6mm 2mm}#pp{position:absolute;left:-9999px;top:0;width:${W}px}
 .sheet{color:#000;background:#fff;font-size:10px}.sheet div{white-space:pre-line;text-align:center}.sheet .l{text-align:left;font-size:12px;margin:4px 0}.sheet .t{font-weight:700;font-size:13px}.sheet .t:first-line{font-size:18px}
 .sheet table{width:100%;border-collapse:collapse;table-layout:fixed;margin:3px 0}.sheet td{border:1px solid #000;padding:1px 2px;white-space:pre-line;overflow-wrap:anywhere;text-align:center;vertical-align:middle;font-size:${land?8.5:11}px;height:${land?16:34}px}
 .sheet .form td{text-align:left;padding:8px;font-size:13px;height:56px}
 @media print{body{margin:0;background:#fff}body>*:not(#pp){display:none!important}#pp{position:static;width:100%}.sheet{break-after:page}.sheet:last-child{break-after:auto}}`;
 pp.replaceChildren();let no=0;
 const el=(tag,parent,text,cls)=>{const x=document.createElement(tag);if(text!=null)x.textContent=text;if(cls)x.className=cls;parent.append(x);return x};
 const cells=(tb,row,cls)=>{const tr=el('tr',tb);for(const x of row){const td=el('td',tr,x.t??x);td.colSpan=x.cs||1;td.rowSpan=x.rs||1}return tr};
 const sheet=p=>{const s=el('div',pp,null,'sheet');if(p.logo){const i=el('img',s);i.src=LOGO;i.style.cssText='position:absolute;left:0;top:0;width:90px';s.style.position='relative'}el('div',s,`${CREDIT}\nपान क्र. ${++no}`).style.textAlign='right';let body;
  for(const part of p.parts){if(part.title!=null)el('div',s,part.title,'t');else if(part.line!=null)el('div',s,part.line,part.center?'':'l');
   else{const t=part.table,tb=el('table',s,null,t.form?'form':''),g=el('colgroup',tb),sum=t.widths.reduce((a,b)=>a+b,0);for(const w of t.widths)el('col',g).style.width=100*w/sum+'%';
    body=el('tbody',tb);t.head.forEach(r=>cells(body,r));(t.form||[]).forEach(r=>cells(body,r));if(!p.flow)t.rows.forEach(r=>cells(body,r.concat(Array(t.widths.length-r.length).fill(''))))}}
  return{s,body}};
 let prev;for(const p of pages){if(p.name!==prev){no=0;prev=p.name}if(!p.flow){sheet(p);continue}
  const t=p.parts.find(x=>x.table).table;let pg=sheet(p),count=0;
  for(const r of t.rows){let tr=cells(pg.body,r);count++;if(pg.s.offsetHeight>H&&count>1){tr.remove();pg=sheet(p);cells(pg.body,r);count=1}}
  if(pg.s.offsetHeight)for(let i=0;i<60;i++){const tr=cells(pg.body,Array(t.widths.length).fill(''));if(pg.s.offsetHeight>H){tr.remove();break}}}
 return land}
